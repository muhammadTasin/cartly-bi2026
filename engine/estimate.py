"""A rough estimate: with the engine's own rule, how many fewer failures per 100 cash orders?

    python3 -m engine.estimate

This is not evidence. The effects of the actions are our assumptions and every order risk here is made up.
It only shows how the answer moves with one unknown: how much of the failure sits in the riskiest orders.
Only the trial can answer the question.

Every action is on auto, and engine.policy.choose picks the action for each order. Calls stop at the share of
cash orders the plan pays for (8%); the rest get their best action without a call.

(a) Spread risks: Beta-distributed with mean 0.24, the case's cash failure rate, shaped so that the riskiest
    20% of orders hold 35, 40, 45, 50 and 55% of the failures.
      low:  the same 30% of each order's failures are from not reaching the customer, and only the chosen
            action works.
      high: that share varies as Beta(1.8, 4.2), and an order given any other action also gets the message,
            whose effect applies to the failures left.
(b) The made-up cash orders in engine/out/orders.json: the chosen action only, and with the message added.
"""
import json
from functools import cache
from pathlib import Path

import numpy as np
from scipy.stats import beta

from engine.config import ACTIONS, AUTO, UNREACHABLE_SHARE, Config
from engine.policy import SHIP, choose
from engine.synth import FAILURE_RATE

MEAN_RISK = FAILURE_RATE["is_cod"][True]
TOP_FIFTH_SHARES = (0.35, 0.40, 0.45, 0.50, 0.55)
PASS_LINE = 0.40                  # the first test: the riskiest 20% must hold at least this share
SPREAD_ORDERS = 8000              # points in each spread of risks
UNREACHABLE_SPREAD = (1.8, 4.2)   # Beta, for the high case; its mean is UNREACHABLE_SHARE
SEED, DRAWS = 7, 3
ESTIMATE_FILE = Path(__file__).parent / "out" / "estimate.json"   # slide 9 reads it
ORDERS_FILE = Path(__file__).parent / "out" / "orders.json"
MODEL_FILE = Path(__file__).parent.parent / "finance" / "out" / "model.json"
CALL_SHARE = json.loads(MODEL_FILE.read_text(encoding="utf-8"))["calls"]["share_of_cod_called"]
NO_CALLS = Config({**AUTO.modes, "call": "off"})


def fewer_per_100(p_fail, p_unreachable, calls: float = 1.0) -> tuple[float, float]:
    """Failures prevented per 100 cash orders: (by the chosen action only, with the message added).

    `calls` is the largest share of orders that may be called. The calls go where they add most in Tk over the
    next best action, and every other order gets its best action without a call.
    """
    choices, gains = [], []
    for p, u in zip(p_fail, p_unreachable, strict=True):
        best, other = choose(p, u, True, AUTO), choose(p, u, True, NO_CALLS)
        choices.append((best.recommended, other.recommended))
        gains.append(best.value_tk - other.value_tk)
    wanted = sorted((n for n, (best, _) in enumerate(choices) if best == "call"), key=lambda n: -gains[n])
    called = set(wanted[:round(calls * len(choices))])

    message = ACTIONS["message"].effect
    alone = added = 0.0
    for n, (p, u) in enumerate(zip(p_fail, p_unreachable, strict=True)):
        best, other = choices[n]
        action = best if best != "call" or n in called else other
        if action == SHIP:
            continue
        rule = ACTIONS[action]
        prevented = (p * u if rule.on_unreachable_share else p) * rule.effect
        alone += prevented
        added += prevented if action == "message" else prevented + (p - prevented) * message
    return float(100 * alone / len(choices)), float(100 * added / len(choices))


def top_fifth_share(risks) -> float:
    """Share of all failures that sits in the riskiest 20% of orders."""
    ordered = np.sort(risks)
    return float(ordered[len(ordered) - len(ordered) // 5:].sum() / ordered.sum())


def risks(share: float) -> np.ndarray:
    """Order risks, lowest first: Beta with mean MEAN_RISK whose riskiest 20% hold `share` of failures."""
    quantiles = (np.arange(SPREAD_ORDERS) + 0.5) / SPREAD_ORDERS

    def shaped(k):
        return beta.ppf(quantiles, MEAN_RISK * k, (1 - MEAN_RISK) * k)

    low, high = 0.5, 80.0   # the larger k, the closer the risks are to each other
    for _ in range(50):
        k = (low * high) ** 0.5
        if top_fifth_share(shaped(k)) > share:
            low = k
        else:
            high = k
    return shaped(k)


@cache
def spread_estimate(share: float) -> tuple[float, float]:
    """(low, high) fewer failures per 100 for spread risks whose riskiest 20% hold `share` of failures."""
    p_fail = risks(share)
    low = fewer_per_100(p_fail, np.full(len(p_fail), UNREACHABLE_SHARE), CALL_SHARE)[0]
    rng = np.random.default_rng(SEED)
    draws = [fewer_per_100(p_fail, rng.beta(*UNREACHABLE_SPREAD, len(p_fail)), CALL_SHARE)[1] for _ in range(DRAWS)]
    return low, float(np.mean(draws))


def made_up_orders() -> tuple[int, tuple[float, float]]:
    """(number of cash orders in the demo's file, fewer_per_100 for them)."""
    orders = json.loads(ORDERS_FILE.read_text(encoding="utf-8"))["orders"]
    cash = [order for order in orders if order["is_cod"]]
    return len(cash), fewer_per_100([o["p_fail"] for o in cash], [o["p_unreachable"] for o in cash], CALL_SHARE)


def summary() -> dict:
    """The estimate at the first test's pass line, as slide 9 shows it."""
    low, high = spread_estimate(PASS_LINE)
    return {"top_fifth_share": PASS_LINE, "low": round(low, 1), "high": round(high, 1)}


def main() -> None:
    ESTIMATE_FILE.write_text(json.dumps(summary(), indent=2) + "\n", encoding="utf-8")
    print("A rough estimate, not evidence: the effects are our assumptions and the risks are made up.")
    print(f"Fewer failures per 100 cash orders, calling at most {CALL_SHARE:.0%} of them.")
    print(f"\n(a) Spread risks, {MEAN_RISK:.0%} failing on average")
    print("Riskiest 20% hold    low   high")
    for share in TOP_FIFTH_SHARES:
        low, high = spread_estimate(share)
        print(f"{share:>17.0%}{low:>7.1f}{high:>7.1f}")
    count, (alone, added) = made_up_orders()
    print(f"\n(b) The {count} made-up cash orders in engine/out/orders.json")
    print(f"Chosen action only {alone:>6.1f}")
    print(f"Message added      {added:>6.1f}")


if __name__ == "__main__":
    main()
