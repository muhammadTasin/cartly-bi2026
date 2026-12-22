"""Cartly finance model: one set of inputs, one JSON file that every document reads.

Money is in Tk crore unless the name ends in _tk. Losses are positive.
Run `python3 -m finance.model` to write finance/out/model.json and print the cases.
"""
import json
from dataclasses import asdict, dataclass, field, fields, replace
from pathlib import Path

CRORE = 10_000_000
OUT = Path(__file__).parent / "out" / "model.json"

LOSS_TARGET, VOLUME_TARGET, BUDGET_CEILING = 26.0, 1_900_000, 6.0

# Case figures that are only used for facts and comparisons, not for the plan.
PUBLISHED_LOSS = 33.98
CUSTOMERS = 1_100_000
CASH_IN_BANK = 48
ORDER_VALUE_TK, DELIVERY_FEE_TK = 1_500, 50
SUPPORT_TK = 12                                   # customer support per delivered order
PAYMENT_TK, CASH_PAYMENT_TK = 20, 19              # payment handling: average in the Tk 63, and a cash order's own
TRIAL_CALLED_FAILURE, TRIAL_OTHER_FAILURE = 0.14, 0.18
REGIONS = [("dhaka", "Dhaka", 0.46, 0.16), ("chattogram", "Chattogram", 0.14, 0.21), ("other", "Other districts", 0.40, 0.26)]

# 12-month budget by gate (our assumption).
GATE_MONTHS = ("0-2", "2-4", "4-6", "6-9", "9-12")
GATE_RUNNING = (0.20, 0.25, 0.25, 0.40, 0.40)
ONE_OFF = [("data", "Data clean-up and integration", (0.40, 0.20, 0, 0, 0)),
           ("labels", "Labelled Bangla address and listing data", (0.10, 0.10, 0, 0, 0)),
           ("seller_tool", "Seller tool", (0, 0, 0, 0.10, 0.15)),
           ("app", "App, WhatsApp and fee display", (0.05, 0.15, 0, 0, 0)),
           ("trials", "Trials", (0, 0.20, 0, 0, 0)),
           ("training", "Training", (0, 0, 0.05, 0.05, 0)),
           ("privacy", "Privacy and security review", (0.05, 0.05, 0, 0, 0)),
           ("contingency", "Contingency", (0, 0, 0.10, 0.10, 0.15))]


def _case(value, label, unit):
    return field(default=value, metadata={"label": label, "unit": unit, "kind": "case"})


def _assumed(value, label, unit):
    return field(default=value, metadata={"label": label, "unit": unit, "kind": "assumption"})


@dataclass(frozen=True)
class Inputs:
    orders: int = _case(2_400_000, "Orders placed last year", "orders")
    failed: int = _case(498_240, "Failed or returned orders last year", "orders")
    cod_orders: int = _case(1_968_000, "Cash on delivery (COD) orders", "orders")
    cod_failure: float = _case(0.24, "Share of COD orders that fail", "share")
    prepaid_orders: int = _case(432_000, "Prepaid orders", "orders")
    prepaid_failure: float = _case(0.06, "Share of prepaid orders that fail", "share")
    first_time_orders: int = _case(840_000, "Orders from first-time customers", "orders")
    first_time_failure: float = _case(0.28, "Share of first-time orders that fail", "share")
    repeat_failure: float = _case(0.17, "Share of repeat orders that fail", "share")
    delivered_tk: float = _case(63, "Result of a delivered order", "Tk")
    failed_cost_tk: float = _case(200, "Cost of a failed order", "Tk")
    marketing: float = _case(14.0, "Marketing spend a year", "Tk crore")
    overheads: float = _case(22.0, "Salaries and other overheads a year", "Tk crore")
    refused_share: float = _case(0.35, "Failures: refused at the door or changed mind", "share")
    unreachable_share: float = _case(0.30, "Failures: customer unreachable or not at home", "share")
    wrong_share: float = _case(0.20, "Failures: wrong or damaged item", "share")
    fake_share: float = _case(0.15, "Failures: suspected fake or prank order", "share")
    ml_engineer_tk_month: float = _case(200_000, "Machine-learning engineer salary a month", "Tk")
    data_scientist_tk_month: float = _case(150_000, "Data scientist salary a month", "Tk")
    message_tk: float = _case(0.5, "SMS or WhatsApp message", "Tk")
    call_tk: float = _case(15, "Agent confirmation call, per attempt", "Tk")
    address_tk: float = _case(4, "Address check, per order", "Tk")

    marketing_cut: float = _assumed(0.25, "Share of marketing spend cut", "share")
    first_time_lost: float = _assumed(0.06, "First-time orders lost through the ad cut", "share")
    repeats_per_lost: float = _assumed(0.355, "Repeat orders each lost customer would have placed", "orders")
    cod_fee_tk: float = _assumed(20, "Cash fee per delivered COD order", "Tk")
    fee_leave: float = _assumed(0.02, "COD orders the cash fee drives off", "share")
    unreachable_rescued: float = _assumed(0.30, "Unreachable failures turned into deliveries", "share")
    refusals_prevented: float = _assumed(0.20, "Refusals prevented", "share")
    refusals_delivered_share: float = _assumed(0.5, "Prevented refusals that are delivered, not cancelled", "share")
    wrong_prevented: float = _assumed(0.25, "Wrong or damaged items prevented", "share")
    fakes_stopped: float = _assumed(0.40, "Fake orders stopped before dispatch", "share")
    seller_charge_share: float = _assumed(0.5, "Remaining seller-fault failures charged to the seller", "share")
    seller_charge_tk: float = _assumed(100, "Charge to the seller per proven fault", "Tk")
    messages_per_order: float = _assumed(2, "Messages per order", "messages")
    call_orders: int = _assumed(150_000, "Orders that get an agent call", "orders")
    call_attempts: float = _assumed(1.3, "Call attempts per called order", "attempts")
    address_checks: int = _assumed(400_000, "Orders that get an address check", "orders")
    ml_engineers: int = _assumed(2, "Machine-learning engineers hired", "people")
    data_scientists: int = _assumed(1, "Data scientists hired", "people")
    cloud: float = _assumed(0.30, "Cloud, model API and monitoring a year", "Tk crore")

    # Neutral in the plan; moved only to test it.
    effect_multiplier: float = _assumed(1.0, "Strength of failure effects against the plan", "multiple")
    good_orders_lost: float = _assumed(0, "Good orders put off by our checks", "orders")
    switch_to_prepaid: float = _assumed(0.0, "Paying COD deliveries that switch to prepaid", "share")
    effects_on_prepaid: bool = _assumed(True, "Actions before dispatch also work on prepaid orders", "yes/no")


@dataclass(frozen=True)
class Result:
    loss: float
    delivered: float
    failed: float
    rescued: float          # failures turned into deliveries, wrong items included
    rescued_wrong: float    # the wrong or damaged items among them
    stopped: float          # doomed orders cancelled before dispatch
    contribution: float
    fee_income: float
    seller_recovery: float
    running: float
    first_lost: float
    repeat_lost: float
    fee_leavers: float
    orders: float
    ship_failure: float     # share of shipped orders that fail
    reasons: dict           # failure reason -> (before our actions, delivered instead, stopped before dispatch)


def _running_parts(i: Inputs, orders: float) -> dict[str, float]:
    """Yearly running costs from month 12, Tk crore."""
    salaries_tk_month = i.ml_engineers * i.ml_engineer_tk_month + i.data_scientists * i.data_scientist_tk_month
    return {"team": salaries_tk_month * 12 / CRORE,
            "messages": orders * i.messages_per_order * i.message_tk / CRORE,
            "calls": i.call_orders * i.call_attempts * i.call_tk / CRORE,
            "address": i.address_checks * i.address_tk / CRORE,
            "cloud": i.cloud}


def _effects(i: Inputs, failed: float, reachable: float) -> dict[str, tuple[float, float, float]]:
    """For each failure reason: (failures before our actions, turned into deliveries, stopped before dispatch).

    `reachable` are the failures our actions before dispatch can touch. Wrong items are a seller check, so they use
    every failure.
    """
    unreachable = reachable * i.unreachable_share * i.unreachable_rescued * i.effect_multiplier
    refusals = reachable * i.refused_share * i.refusals_prevented * i.effect_multiplier
    fakes = reachable * i.fake_share * i.fakes_stopped * i.effect_multiplier
    wrong = failed * i.wrong_share * i.wrong_prevented * i.effect_multiplier
    return {"unreachable": (failed * i.unreachable_share, unreachable, 0.0),
            "refused": (failed * i.refused_share, refusals * i.refusals_delivered_share,
                        refusals * (1 - i.refusals_delivered_share)),
            "wrong": (failed * i.wrong_share, wrong, 0.0),
            "fake": (failed * i.fake_share, 0.0, fakes)}


def run(i: Inputs = Inputs()) -> Result:
    # 1. Ad cut: lost first-time orders, and the repeat orders those customers would have placed.
    first_lost = i.first_time_orders * i.first_time_lost
    repeat_lost = first_lost * i.repeats_per_lost
    lost = first_lost + repeat_lost
    orders = i.orders - lost
    failed = i.failed - first_lost * i.first_time_failure - repeat_lost * i.repeat_failure
    cod = i.cod_orders - lost * i.cod_orders / i.orders
    # 2. Cash fee: some COD orders are never placed.
    fee_leavers = cod * i.fee_leave
    orders -= fee_leavers
    failed -= fee_leavers * i.cod_failure
    delivered = orders - failed
    # 3. Failure effects on what remains. Wrong items are a seller check, so they count prepaid orders either way.
    reachable = failed
    if not i.effects_on_prepaid:
        reachable -= (i.prepaid_orders - lost * i.prepaid_orders / i.orders) * i.prepaid_failure
    reasons = _effects(i, failed, reachable)
    rescued = sum(delivered_instead for _, delivered_instead, _ in reasons.values())
    stopped = sum(cancelled for _, _, cancelled in reasons.values())
    wrong_before, wrong, _ = reasons["wrong"]
    wrong_left = wrong_before - wrong
    # 4. Deliveries and income. Good orders put off by checks leave deliveries only.
    delivered += rescued - i.good_orders_lost
    failed -= rescued + stopped
    contribution = (delivered * i.delivered_tk - failed * i.failed_cost_tk) / CRORE
    cod_share_of_deliveries = i.cod_orders * (1 - i.cod_failure) / (i.orders - i.failed)
    fee_income = delivered * cod_share_of_deliveries * i.cod_fee_tk * (1 - i.switch_to_prepaid) / CRORE
    seller_recovery = wrong_left * i.seller_charge_share * i.seller_charge_tk / CRORE
    # 5. Running costs, then the loss.
    running = sum(_running_parts(i, orders).values())
    loss = i.marketing * (1 - i.marketing_cut) + i.overheads + running - contribution - fee_income - seller_recovery
    return Result(loss=loss, delivered=delivered, failed=failed, rescued=rescued, rescued_wrong=wrong, stopped=stopped,
                  contribution=contribution, fee_income=fee_income, seller_recovery=seller_recovery, running=running,
                  first_lost=first_lost, repeat_lost=repeat_lost, fee_leavers=fee_leavers, orders=orders,
                  ship_failure=failed / (delivered + failed), reasons=reasons)


def targets_met(loss: float, delivered: float) -> tuple[bool, bool]:
    """(loss target met, volume target met). Pass unrounded values."""
    return loss <= LOSS_TARGET, delivered >= VOLUME_TARGET


# The inputs that switch one lever off; running costs stay.
WITHOUT = {"dispatch": {"unreachable_rescued": 0, "refusals_prevented": 0, "fakes_stopped": 0},
           "ads": {"marketing_cut": 0, "first_time_lost": 0},
           "fee": {"cod_fee_tk": 0, "fee_leave": 0},
           "sellers": {"wrong_prevented": 0, "seller_charge_share": 0}}

CASES: list[tuple[str, str, Inputs]] = [
    ("base", "Base", Inputs()),
    ("effects_75", "Failure effects 25% weaker", Inputs(effect_multiplier=0.75)),
    ("effects_50", "Failure effects half", Inputs(effect_multiplier=0.5)),
    ("reorder_average", "Lost customers would have reordered like the average", Inputs(repeats_per_lost=1.42)),
    ("fee_loses_4", "Fee drives off 4% of COD orders", Inputs(fee_leave=0.04)),
    ("cut_loses_10", "Ad cut loses 10% of first-time orders", Inputs(first_time_lost=0.10)),
    ("no_seller_charge", "No seller charge", Inputs(seller_charge_share=0)),
    ("no_fee", "No cash fee", Inputs(**WITHOUT["fee"])),
    ("no_ad_cut", "No ad cut", Inputs(**WITHOUT["ads"])),
]


def _result_tk(i: Inputs, failure: float) -> float:
    """What one order placed earns, at a given share failed."""
    return i.delivered_tk * (1 - failure) - i.failed_cost_tk * failure


def _last_year_loss(i: Inputs) -> float:
    contribution = ((i.orders - i.failed) * i.delivered_tk - i.failed * i.failed_cost_tk) / CRORE
    return i.marketing + i.overheads - contribution


def _outcome(i: Inputs) -> dict:
    r = run(i)
    return {"loss": r.loss, "delivered": round(r.delivered)}


def _facts(i: Inputs) -> dict:
    delivered = i.orders - i.failed
    rescued_tk = i.delivered_tk + i.failed_cost_tk
    gap = PUBLISHED_LOSS - LOSS_TARGET
    rescues_needed = gap * CRORE / rescued_tk
    marketing_per_first_order = i.marketing * CRORE / i.first_time_orders
    first_share = i.first_time_orders / i.orders
    groups = [("cod", "Cash on delivery", "payment", i.cod_orders / i.orders, i.cod_failure),
              ("prepaid", "Prepaid", "payment", i.prepaid_orders / i.orders, i.prepaid_failure),
              *((gid, label, "region", share, failure) for gid, label, share, failure in REGIONS),
              ("first", "First-time customers", "customer", first_share, i.first_time_failure),
              ("repeat", "Repeat customers", "customer", 1 - first_share, i.repeat_failure),
              ("all", "All orders", "all", 1.0, i.failed / i.orders)]
    return {
        "loss": PUBLISHED_LOSS, "loss_exact": _last_year_loss(i), "delivered": delivered, "failed": i.failed,
        "orders": i.orders, "cod_orders": i.cod_orders,
        "break_even_failure": i.delivered_tk / rescued_tk, "rescued_tk": rescued_tk, "stopped_tk": i.failed_cost_tk,
        "gap": gap, "rescues_needed": round(rescues_needed), "rescues_needed_share": rescues_needed / i.failed,
        "volume_headroom_today": delivered - VOLUME_TARGET,
        "marketing_per_order_tk": i.marketing * CRORE / i.orders,
        "contribution_per_order_tk": (delivered * i.delivered_tk - i.failed * i.failed_cost_tk) / i.orders,
        "fixed_per_order_tk": i.overheads * CRORE / i.orders,
        "marketing_per_first_order_tk": marketing_per_first_order,
        "repeats_to_pay_back": (marketing_per_first_order - _result_tk(i, i.first_time_failure)) / _result_tk(i, i.repeat_failure),
        "repeats_per_customer": (i.orders - i.first_time_orders) / CUSTOMERS,
        "cod_with_fee_tk": _result_tk(i, i.cod_failure) + i.cod_fee_tk * (1 - i.cod_failure),
        "break_even_with_fee": (i.delivered_tk + i.cod_fee_tk) / (rescued_tk + i.cod_fee_tk),
        "fee_share_of_basket": i.cod_fee_tk / (ORDER_VALUE_TK + DELIVERY_FEE_TK),
        "payment_tk": PAYMENT_TK, "cash_payment_tk": CASH_PAYMENT_TK,
        "cod_result_at_cash_cost_tk": _result_tk(replace(i, delivered_tk=i.delivered_tk + PAYMENT_TK - CASH_PAYMENT_TK), i.cod_failure),
        "groups": [{"id": gid, "label": label, "cut": cut, "share": share, "failure": failure, "result_tk": _result_tk(i, failure)}
                   for gid, label, cut, share, failure in groups],
    }


def _base(i: Inputs, r: Result) -> dict:
    parts = _running_parts(i, r.orders)
    fixed = parts["team"] + parts["cloud"]          # does not grow with orders
    per_order_tk = CRORE / r.orders
    return {
        "rescued": round(r.rescued), "stopped": round(r.stopped), "ship_failure": r.ship_failure,
        "contribution": r.contribution, "fee_income": r.fee_income, "seller_recovery": r.seller_recovery, "running": r.running,
        "first_lost": round(r.first_lost), "repeat_lost": round(r.repeat_lost), "fee_leavers": round(r.fee_leavers),
        "contribution_per_order_tk": r.contribution * per_order_tk,
        "contribution_with_fee_per_order_tk": (r.contribution + r.fee_income) * per_order_tk,
        "running_per_order_tk": r.running * per_order_tk,
        "running_per_order_double_tk": (fixed + 2 * (r.running - fixed)) * per_order_tk / 2,
        "runway_months_now": CASH_IN_BANK / PUBLISHED_LOSS * 12,
        "runway_months_after": CASH_IN_BANK / r.loss * 12,
    }


def _reasons(r: Result) -> dict:
    """Month 12 failures by reason, orders a year. Totals are rounded from the unrounded sums, so they equal base."""
    rows = [{"id": reason, "failed": round(failed), "rescued": round(rescued), "stopped": round(stopped)}
            for reason, (failed, rescued, stopped) in r.reasons.items()]
    return {"rows": rows, "total": {"failed": round(sum(failed for failed, _, _ in r.reasons.values())),
                                    "rescued": round(r.rescued), "stopped": round(r.stopped)}}


def _cash(i: Inputs, r: Result) -> dict:
    """Cash left at month 12, Tk crore, and months the cash lasts from today, after the one-off spend.

    "even": the loss falls evenly through the first year. "late": the savings arrive only at month 12, so the year
    loses what last year lost plus the running costs of the ramp. After month 12 the month-12 loss applies.
    """
    one_off = sum(sum(by_gate) for _, _, by_gate in ONE_OFF)
    before = _last_year_loss(i)
    first_year = {"even": (before + r.loss) / 2, "late": before + sum(GATE_RUNNING)}
    return {case: {"left": CASH_IN_BANK - loss - one_off, "months": 12 + (CASH_IN_BANK - loss - one_off) / r.loss * 12}
            for case, loss in first_year.items()}


def _bridge(i: Inputs, r: Result) -> list[dict]:
    """Last year to month 12. Each step is its lever's exact contribution, so the steps add up to the change."""
    rescued_tk = i.delivered_tk + i.failed_cost_tk
    dispatch = ((r.rescued - r.rescued_wrong) * rescued_tk + r.stopped * i.failed_cost_tk) / CRORE
    ads = i.marketing * i.marketing_cut - (r.first_lost * _result_tk(i, i.first_time_failure)
                                           + r.repeat_lost * _result_tk(i, i.repeat_failure)) / CRORE
    fee = r.fee_income - r.fee_leavers * _result_tk(i, i.cod_failure) / CRORE
    sellers = r.rescued_wrong * rescued_tk / CRORE + r.seller_recovery

    def step(lever_id, label, value, lever):
        without = run(replace(i, **WITHOUT[lever_id])).loss if lever_id in WITHOUT else None
        return {"id": lever_id, "label": label, "value": value, "kind": "step", "lever": lever, "loss_without": without}

    return [{"id": "today", "label": "Last year", "value": _last_year_loss(i), "kind": "level"},
            step("dispatch", "Actions before dispatch", -dispatch, "engine"),
            step("ads", "Ad cut chosen by the engine", -ads, "engine"),
            step("fee", f"Tk {i.cod_fee_tk} cash fee", -fee, "pricing"),
            step("sellers", f"Seller checks and Tk {i.seller_charge_tk} charge", -sellers, "seller"),
            step("running", "Running costs", r.running, "cost"),
            {"id": "month12", "label": "Month 12", "value": r.loss, "kind": "level"}]


def _running_costs(i: Inputs, r: Result) -> list[dict]:
    labels = {"team": "New hires: machine-learning engineers and data scientist", "messages": "SMS and WhatsApp messages",
              "calls": "Agent calls", "address": "Address checks", "cloud": "Cloud, model API and monitoring"}
    return [{"id": part, "label": labels[part], "value": value} for part, value in _running_parts(i, r.orders).items()]


def _budget() -> dict:
    one_off = [{"id": item, "label": label, "value": sum(by_gate)} for item, label, by_gate in ONE_OFF]
    gate_one_off = [sum(by_gate[n] for _, _, by_gate in ONE_OFF) for n in range(len(GATE_MONTHS))]
    return {"one_off": one_off, "one_off_total": sum(x["value"] for x in one_off), "ramp_running": sum(GATE_RUNNING),
            "ask": sum(gate_one_off) + sum(GATE_RUNNING),
            "gates": [{"id": f"g{n}", "months": months, "one_off": once, "running": running, "total": once + running}
                      for n, (months, once, running) in enumerate(zip(GATE_MONTHS, gate_one_off, GATE_RUNNING))]}


def _break_at(target: int, change, hi: float) -> float:
    """The value of one input, all else at base, where a target (0 loss, 1 volume) is first missed."""
    def met(x):
        r = run(change(x))
        return targets_met(r.loss, r.delivered)[target]

    lo = 0.0
    assert met(lo) and not met(hi), "no break point between zero and the upper bound"
    for _ in range(60):
        mid = (lo + hi) / 2
        lo, hi = (mid, hi) if met(mid) else (lo, mid)
    return lo


def _breaks(i: Inputs) -> dict:
    def both(change, hi):
        return {"volume": _break_at(1, change, hi), "loss": _break_at(0, change, hi)}

    good_orders = both(lambda x: replace(i, good_orders_lost=x), 1_000_000)
    return {
        "effect_shortfall": both(lambda x: replace(i, effect_multiplier=1 - x), 1),
        "fee_leave": both(lambda x: replace(i, fee_leave=x), 1),
        "first_time_lost": both(lambda x: replace(i, first_time_lost=x), 1),
        "repeats_per_lost": both(lambda x: replace(i, repeats_per_lost=x), 10),
        "good_orders_lost": {target: round(value) for target, value in good_orders.items()},
        # Switching does not change deliveries, so only the loss target can break.
        "switch_to_prepaid": {"loss": _break_at(0, lambda x: replace(i, switch_to_prepaid=x), 1)},
    }


def _calls(i: Inputs, r: Result) -> dict:
    rescued_tk = i.delivered_tk + i.failed_cost_tk
    trial_points = TRIAL_OTHER_FAILURE - TRIAL_CALLED_FAILURE
    break_even_risk = i.call_tk / (trial_points / TRIAL_OTHER_FAILURE * rescued_tk)
    cod_left = i.cod_orders - (r.first_lost + r.repeat_lost) * i.cod_orders / i.orders - r.fee_leavers
    return {"trial_value_tk": trial_points * rescued_tk, "break_even_points": i.call_tk / rescued_tk,
            "break_even_risk_1": break_even_risk, "break_even_risk_1_3": break_even_risk * i.call_attempts,
            "share_of_cod_called": i.call_orders / cod_left}


def _alternatives(i: Inputs) -> dict:
    delivered = i.orders - i.failed
    trial_effect = (TRIAL_OTHER_FAILURE - TRIAL_CALLED_FAILURE) / TRIAL_OTHER_FAILURE
    prepaid_delivered = i.prepaid_orders * (1 - i.prepaid_failure)
    # The riskiest 20% of COD orders are assumed to hold 40% of COD failures.
    good_blocked = i.cod_orders * 0.20 - i.cod_orders * i.cod_failure * 0.40
    # The plan's ad cut and fee without the engine: it loses the same buyers the plan assumes, no more.
    no_engine = replace(i, effect_multiplier=0, seller_charge_share=0, messages_per_order=0, call_orders=0,
                        address_checks=0, ml_engineers=0, data_scientists=0, cloud=0)
    return {
        "call_everyone": {"value_tk": i.cod_failure * trial_effect * (i.delivered_tk + i.failed_cost_tk), "cost_tk": float(i.call_tk)},
        "prepaid_only_max_leavers": 1 - (VOLUME_TARGET - prepaid_delivered) / (i.cod_orders * (1 - i.prepaid_failure)),
        "block_top20": {"good_orders_lost": round(good_blocked), "delivered": round(delivered - good_blocked)},
        "chatbot_max_saving": SUPPORT_TK * delivered / CRORE,
        "fee_without_engine": _outcome(no_engine),
        "bigger_cut_no_fee": _outcome(replace(i, marketing_cut=0.40, first_time_lost=0.12, **WITHOUT["fee"])),
    }


def _checks(i: Inputs, r: Result, breaks: dict) -> dict:
    failures = r.failed + r.rescued + r.stopped          # before any failure effect
    rescued_before_dispatch = r.rescued - r.rescued_wrong
    dispatch_share = (rescued_before_dispatch + r.stopped) / failures
    dispatch_points = dispatch_share * i.cod_failure     # per COD order
    # A switch pays when points gained x Tk 263 covers the fee given up on a COD order,
    # taken at the COD failure rate once the plan is running (17.5%, not today's 24%).
    cod_failure_after = i.cod_failure * r.failed / failures
    return {
        "no_effect_on_prepaid": _outcome(replace(i, effects_on_prepaid=False)),
        "dispatch_share_of_failures": dispatch_share,
        "dispatch_points": dispatch_points,
        "points_needed": dispatch_points * (1 - min(breaks["effect_shortfall"].values())),
        "extra_delivery_points": rescued_before_dispatch / failures * i.cod_failure,
        "switch_pays_points": i.cod_fee_tk * (1 - cod_failure_after) / (i.delivered_tk + i.failed_cost_tk),
    }


def _rounded(value):
    if isinstance(value, float):
        return round(value, 4)
    if isinstance(value, dict):
        return {k: _rounded(v) for k, v in value.items()}
    if isinstance(value, list):
        return [_rounded(v) for v in value]
    return value


def build() -> dict:
    """Everything the workbook, deck, summary and demo read."""
    i = Inputs()
    r = run(i)
    breaks = _breaks(i)
    values = asdict(i)
    cases = []
    for cid, label, inputs in CASES:
        c = run(inputs)
        meets_loss, meets_volume = targets_met(c.loss, c.delivered)
        cases.append({"id": cid, "label": label, "loss": c.loss, "delivered": round(c.delivered),
                      "meets_loss": meets_loss, "meets_volume": meets_volume})
    return _rounded({
        "facts": _facts(i),
        "targets": {"loss": LOSS_TARGET, "delivered": VOLUME_TARGET, "budget": BUDGET_CEILING},
        "inputs": [{"id": f.name, "label": f.metadata["label"], "value": values[f.name], "unit": f.metadata["unit"],
                    "kind": f.metadata["kind"]} for f in fields(Inputs)],
        "cases": cases,
        "base": _base(i, r),
        "reasons": _reasons(r),
        "cash": _cash(i, r),
        "headroom": {"loss": LOSS_TARGET - r.loss, "delivered": round(r.delivered - VOLUME_TARGET)},
        "bridge": _bridge(i, r),
        "running_costs": _running_costs(i, r),
        "budget": _budget(),
        "breaks": breaks,
        "calls": _calls(i, r),
        "alternatives": _alternatives(i),
        "checks": _checks(i, r, breaks),
    })


def main() -> None:
    data = build()
    OUT.parent.mkdir(exist_ok=True)
    OUT.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")
    print(f"{'Case':54}{'Loss, Tk crore':>14}{'Delivered':>12}  {'Loss target':13}Volume target")
    for c in data["cases"]:
        print(f"{c['label']:54}{c['loss']:14.2f}{c['delivered']:12,}  "
              f"{'met' if c['meets_loss'] else 'missed':13}{'met' if c['meets_volume'] else 'missed'}")


if __name__ == "__main__":
    main()
