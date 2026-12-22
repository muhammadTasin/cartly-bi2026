"""Write the JSON files the web demo reads: python3 -m engine.export

engine/out/
  orders.json        400 synthetic test-month orders: scores, value per action, reasons
  metrics.json       how the model did against the baseline, on synthetic data
  config.json        the policy values, each marked "case" or "assumption"
  marketing.json     20 made-up campaigns: spend, orders, delivered, predicted returns
  policy_cases.json  40 inputs with expected results, to test a copy of the policy
"""
import json
import random
from pathlib import Path

import pandas as pd

from engine.config import ACTIONS, DEFAULT_MODE, MODES, PREPAY_MIN_RISK, WATCH, Config
from engine.policy import choose
from engine.reasons import codes_for, render
from engine.synth import campaign_table, make_orders
from engine.train import Scores, fit

OUT = Path(__file__).parent / "out"
NOTICE = "Synthetic data. Made up for the demo: no real customer, order or campaign."
SAMPLE_SIZE = 400
SEED = 2026
CASE_COUNT = 40


def write_all(orders: pd.DataFrame, scores: Scores, out_dir: Path = OUT) -> None:
    out_dir.mkdir(parents=True, exist_ok=True)
    files = {
        "orders": build_orders(orders, scores),
        "metrics": build_metrics(scores),
        "config": build_config(),
        "marketing": build_marketing(orders, scores),
        "policy_cases": build_policy_cases(),
    }
    for name, payload in files.items():
        (out_dir / f"{name}.json").write_text(_to_json(payload), encoding="utf-8")


def build_orders(orders: pd.DataFrame, scores: Scores) -> dict:
    sample = orders.loc[scores.p_fail.index].sample(SAMPLE_SIZE, random_state=SEED).sort_index()
    rows = []
    for index, order in sample.iterrows():
        # Decide on the rounded scores, so anyone can redo the sums from the file.
        p_fail, p_unreachable = _round(scores.p_fail[index]), _round(scores.p_unreachable[index])
        decision = choose(p_fail, p_unreachable, bool(order.is_cod), WATCH)
        rows.append(
            {
                "order_id": order.order_id,
                "synthetic": True,
                "placed_at": order.placed_at.strftime("%Y-%m-%dT%H:%M"),
                "is_cod": bool(order.is_cod),
                "region": order.region,
                "is_first": bool(order.is_first),
                "amount_tk": int(order.amount_tk),
                "category": order.category,
                "channel": order.channel,
                "address_quality": _round(order.address_quality),
                "past_orders": int(order.past_orders),
                "past_refusals": int(order.past_refusals),
                "seller_fault_rate": _round(order.seller_fault_rate),
                "is_eid": bool(order.is_eid),
                "p_fail": p_fail,
                "p_unreachable": p_unreachable,
                "p_return": _round(scores.p_return[index]),
                "recommended": decision.recommended,
                "executed": decision.executed,
                "value_tk": _round(decision.value_tk),
                "values": {name: _round(amount) for name, amount in decision.values.items()},
                "reasons": render(codes_for(order)),
            }
        )
    fields = {
        "p_fail": "chance the order fails",
        "p_unreachable": "if it fails, the chance the reason is that the customer cannot be reached",
        "p_return": "chance the customer orders again within 90 days",
        "values": "expected value in Tk of each action weighed for this order",
        "recommended": "the best action with every action in watch mode (the default)",
        "executed": "what would happen: ship, unless the recommended action is in auto mode",
    }
    return {"synthetic": True, "notice": NOTICE, "fields": fields, "orders": rows}


def build_metrics(scores: Scores) -> dict:
    split = {
        "train_end": scores.train_end.date().isoformat(),
        "calibration_start": scores.calibration_start.date().isoformat(),
        "test_start": scores.test_start.date().isoformat(),
        **scores.metrics["split"],
    }
    return _rounded(
        {
            "synthetic": True,
            "notice": NOTICE + " These scores say nothing about how a model would do on Cartly's orders.",
            **scores.metrics,
            "split": split,
            "max_decile_gap": scores.max_decile_gap,
        }
    )


def build_config() -> dict:
    def entry(value: float, kind: str) -> dict:
        return {"value": value, "kind": kind}

    actions = [
        {
            "id": name,
            "risk": "p_fail * p_unreachable" if rule.on_unreachable_share else "p_fail",
            "cost_tk": entry(rule.cost_tk, rule.cost_kind),
            "effect": entry(rule.effect, "assumption"),
            "value_saved_tk": entry(rule.value_saved_tk, "case"),
            "min_risk": entry(rule.min_risk, "assumption"),
        }
        for name, rule in ACTIONS.items()
    ]
    return {
        "synthetic": True,
        "notice": NOTICE,
        "rule": "value = risk x effect x value_saved_tk - cost_tk. An action is weighed only if its mode is not off "
                "and p_fail is at least min_risk. The highest value above 0 wins, a tie goes to the cheaper action, "
                "otherwise ship. Prepaid orders always ship. Only an action in auto mode is executed.",
        "modes": list(MODES),
        "default_mode": DEFAULT_MODE,
        "actions": actions,
    }


def build_marketing(orders: pd.DataFrame, scores: Scores) -> dict:
    tested = orders.loc[scores.p_fail.index]
    first = tested[tested.is_first]
    campaigns = []
    for name, campaign in campaign_table().iterrows():
        brought = first[first.campaign == name]
        campaigns.append(
            {
                "campaign_id": name,
                "channel": campaign.channel,
                "spend_tk": int(round(len(brought) * campaign.spend_per_new_order_tk)),
                "orders": len(brought),
                "delivered": int((~brought.failed).sum()),
                "predicted_returning_customers": round(float(scores.p_return[brought.index].sum()), 1),
            }
        )
    return {
        "synthetic": True,
        "notice": NOTICE,
        "basis": "First orders in the two test months. A returning customer is one who orders again within 90 days.",
        "period": {"from": tested.placed_at.min().date().isoformat(), "to": tested.placed_at.max().date().isoformat()},
        "campaigns": campaigns,
    }


def _modes(default: str = "auto", **changed: str) -> dict:
    return {**{name: default for name in ACTIONS}, **changed}


def _break_even(name: str) -> float:
    """The p_fail at which an action that acts on every failure starts to pay."""
    rule = ACTIONS[name]
    return rule.cost_tk / (rule.effect * rule.value_saved_tk)


def _around(point: float, step: float = 0.001) -> tuple[float, float]:
    return round(point - step, 4), round(point + step, 4)


# (p_fail, p_unreachable, is_cod, modes): the edges of the policy.
EDGES = [
    (0.0, 0.3, True, _modes()),
    *[(p, 0.1, True, _modes()) for p in _around(_break_even("message"))],
    (0.2, 0.1, True, _modes()),
    (0.35, 0.7, True, _modes()),  # address check
    (0.5, 0.1, True, _modes()),  # call
    *[(p, 0.0, True, _modes("off", call="auto")) for p in _around(_break_even("call"))],
    (_around(PREPAY_MIN_RISK, 0.0001)[0], 0.1, True, _modes()),  # just under the prepayment floor
    (PREPAY_MIN_RISK, 0.1, True, _modes()),  # on the floor
    (0.95, 0.5, True, _modes()),
    (0.9, 0.9, False, _modes()),  # prepaid
    (0.7, 0.3, True, _modes("off")),
    (0.7, 0.3, True, _modes("watch")),
    (0.7, 0.3, True, _modes(prepay="off")),
    (0.5, 0.1, True, _modes(call="watch")),  # watched best action, no fall-back
    (0.35, 0.7, True, _modes(address="off")),
    (0.8, 0.2, True, _modes(prepay="watch")),
]


def build_policy_cases() -> dict:
    rng = random.Random(SEED)
    inputs = list(EDGES)
    while len(inputs) < CASE_COUNT:
        modes = _modes() if rng.random() < 0.5 else {name: rng.choice(MODES) for name in ACTIONS}
        inputs.append((round(rng.random(), 4), round(rng.random() * 0.7, 4), rng.random() < 0.85, modes))

    cases = []
    for number, (p_fail, p_unreachable, is_cod, modes) in enumerate(inputs, start=1):
        decision = choose(p_fail, p_unreachable, is_cod, Config(modes))
        cases.append(
            {
                "id": f"case-{number:02d}",
                "input": {"p_fail": p_fail, "p_unreachable": p_unreachable, "is_cod": is_cod, "modes": modes},
                "expected": {
                    "recommended": decision.recommended,
                    "executed": decision.executed,
                    "value_tk": _round(decision.value_tk),
                    "values": {name: _round(amount) for name, amount in decision.values.items()},
                },
            }
        )
    return {"synthetic": True, "notice": NOTICE, "cases": cases}


def _round(number: float) -> float:
    return round(float(number), 4)


def _rounded(item):
    """Plain Python numbers to four decimals, all the way down."""
    if isinstance(item, dict):
        return {key: _rounded(value) for key, value in item.items()}
    if isinstance(item, list):
        return [_rounded(value) for value in item]
    if hasattr(item, "item"):  # numpy number
        item = item.item()
    return round(item, 4) if isinstance(item, float) else item


def _to_json(payload: dict) -> str:
    """Compact, but one list item per line so a change shows as a readable diff."""

    def compact(value) -> str:
        return json.dumps(value, ensure_ascii=False, allow_nan=False, separators=(",", ":"))

    parts = []
    for key, value in payload.items():
        if isinstance(value, list) and value and isinstance(value[0], dict):
            value_text = "[\n" + ",\n".join(compact(item) for item in value) + "\n]"
        else:
            value_text = compact(value)
        parts.append(f"{compact(key)}:{value_text}")
    return "{\n" + ",\n".join(parts) + "\n}\n"


def main() -> None:
    orders = make_orders()
    write_all(orders, fit(orders))
    print(f"wrote 5 files of synthetic data to {OUT}")


if __name__ == "__main__":
    main()
