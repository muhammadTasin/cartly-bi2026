import json, pytest
from dataclasses import asdict
from decimal import Decimal
from finance.model import Inputs, run, CASES, build, targets_met

PINS = {"base": (25.687, 1_904_143, True, True), "effects_75": (26.457, 1_883_497, False, False), "effects_50": (27.227, 1_862_851, False, False),
        "reorder_average": (25.916, 1_858_701, True, False), "fee_loses_4": (25.797, 1_873_475, True, False), "cut_loses_10": (25.806, 1_868_649, True, False),
        "no_seller_charge": (26.041, 1_904_143, False, True), "no_fee": (28.619, 1_934_812, False, True), "no_ad_cut": (29.008, 1_957_385, False, True)}

@pytest.mark.parametrize("cid,label,inputs", CASES)
def test_cases_match_reference(cid, label, inputs):
    r = run(inputs); loss, delivered, ok_loss, ok_volume = PINS[cid]
    assert r.loss == pytest.approx(loss, abs=0.002) and r.delivered == pytest.approx(delivered, abs=1)
    assert targets_met(r.loss, r.delivered) == (ok_loss, ok_volume)

def test_case_order_and_every_stress_case_misses_something():
    cases = build()["cases"]
    assert [c["id"] for c in cases] == list(PINS)
    assert all(not (c["meets_loss"] and c["meets_volume"]) for c in cases[1:])

def test_base_detail():
    r = run()
    assert r.running == pytest.approx(1.642, abs=0.001) and r.fee_income == pytest.approx(2.995, abs=0.001)
    assert r.contribution == pytest.approx(5.106, abs=0.001) and r.seller_recovery == pytest.approx(0.354, abs=0.001)
    assert r.ship_failure == pytest.approx(0.1532, abs=0.0001)
    assert [round(x) for x in (r.rescued, r.stopped, r.first_lost, r.repeat_lost, r.fee_leavers)] == [82_584, 44_831, 50_400, 17_892, 38_240]

def test_reasons_split_the_base_case_and_add_up():
    m = build(); rows, total = m["reasons"]["rows"], m["reasons"]["total"]
    assert [(x["id"], x["failed"], x["rescued"], x["stopped"]) for x in rows] == [
        ("unreachable", 141_573, 42_472, 0), ("refused", 165_168, 16_517, 16_517), ("wrong", 94_382, 23_595, 0),
        ("fake", 70_786, 0, 28_315)]
    assert (total["rescued"], total["stopped"]) == (m["base"]["rescued"], m["base"]["stopped"])
    for key in ("failed", "rescued", "stopped"):      # each row is rounded on its own
        assert total[key] == pytest.approx(sum(x[key] for x in rows), abs=2), key

@pytest.mark.parametrize("cid,label,inputs", CASES)
def test_reasons_are_what_run_adds_up(cid, label, inputs):
    r = run(inputs); before, rescued, stopped = (sum(x) for x in zip(*r.reasons.values()))
    assert (rescued, stopped) == (r.rescued, r.stopped)
    assert before == pytest.approx(r.failed + r.rescued + r.stopped)     # the four reasons are all the failures

def test_cash_left_if_the_loss_falls_evenly_through_the_first_year():
    # 48 - (33.984 + 25.687) / 2 - 2.00 one-off, then 12 months plus what is left at the month-12 loss.
    even = build()["cash"]["even"]
    assert even["left"] == pytest.approx(16.16, abs=0.01) and even["months"] == pytest.approx(19.55, abs=0.01)

def test_cash_left_if_the_savings_arrive_only_at_month_12():
    # 48 - (33.984 + 1.50 running costs during the ramp) - 2.00 one-off.
    late = build()["cash"]["late"]
    assert late["left"] == pytest.approx(10.52, abs=0.01) and late["months"] == pytest.approx(16.91, abs=0.01)

def test_a_miss_that_rounds_to_the_target_is_still_a_miss():
    assert targets_met(26.004, 1_899_999.6) == (False, False) and targets_met(26.0, 1_900_000) == (True, True)

def test_doing_nothing_reproduces_last_year():
    r = run(Inputs(marketing_cut=0, first_time_lost=0, cod_fee_tk=0, fee_leave=0, effect_multiplier=0, seller_charge_share=0, messages_per_order=0,
                   call_orders=0, address_checks=0, ml_engineers=0, data_scientists=0, cloud=0))
    assert r.loss == pytest.approx(33.984, abs=0.001) and r.delivered == 1_901_760

def test_plan_holds_if_nothing_works_on_prepaid_orders():
    r = run(Inputs(effects_on_prepaid=False))
    assert r.loss == pytest.approx(25.822, abs=0.002) and r.delivered == pytest.approx(1_900_995, abs=1)

def test_break_points():
    want = {("effect_shortfall", "volume"): (.0502, .0005), ("effect_shortfall", "loss"): (.1017, .0005), ("fee_leave", "volume"): (.0227, .0002),
            ("fee_leave", "loss"): (.0767, .0005), ("first_time_lost", "volume"): (.0647, .0003), ("first_time_lost", "loss"): (.1653, .001),
            ("repeats_per_lost", "volume"): (.452, .002), ("repeats_per_lost", "loss"): (1.812, .01), ("good_orders_lost", "volume"): (4143, 1),
            ("good_orders_lost", "loss"): (39_811, 5), ("switch_to_prepaid", "loss"): (.1046, .001)}
    b = build()["breaks"]
    for (k, t), (value, tol) in want.items(): assert b[k][t] == pytest.approx(value, abs=tol), (k, t)

def test_result_per_order():
    f = build()["facts"]; g = {x["id"]: x["result_tk"] for x in f["groups"]}
    assert g.pop("cod") == pytest.approx(-0.12, abs=0.001) and f["cod_with_fee_tk"] == pytest.approx(15.08, abs=0.01)
    assert f["break_even_with_fee"] == pytest.approx(83 / 283, abs=0.0001)
    assert {k: round(v, 1) for k, v in g.items()} == {"prepaid": 47.2, "repeat": 18.3, "first": -10.6, "dhaka": 20.9, "chattogram": 7.8, "other": -5.4, "all": 8.4}

def test_bridge_adds_up_and_every_lever_is_needed():
    steps = {x["id"]: x for x in build()["bridge"]}
    want = {"dispatch": (-2.448, 28.227), "ads": (-3.521, 29.008), "fee": (-2.996, 28.619), "sellers": (-0.974, 26.698)}
    for k, (value, without) in want.items():
        assert steps[k]["value"] == pytest.approx(value, abs=0.002) and steps[k]["loss_without"] == pytest.approx(without, abs=0.002)
    total = sum(x["value"] for x in steps.values() if x["kind"] == "step")
    assert steps["today"]["value"] + total == pytest.approx(steps["month12"]["value"], abs=0.001)
    assert steps["fee"]["lever"] == "pricing"

def test_cash_order_at_the_cash_payment_cost():
    # The Tk 63 uses the average payment cost of Tk 20. Case section 3 gives Tk 19 for cash: 64 x 0.76 - 200 x 0.24.
    assert build()["facts"]["cod_result_at_cash_cost_tk"] == pytest.approx(0.64, abs=0.001)

def test_budget_adds_up():
    b = build()["budget"]
    assert sum(x["value"] for x in b["one_off"]) == pytest.approx(2.0) and sum(g["total"] for g in b["gates"]) == pytest.approx(3.5)

def test_alternatives():
    a = build()["alternatives"]
    assert a["prepaid_only_max_leavers"] == pytest.approx(0.192, abs=0.001) and a["chatbot_max_saving"] == pytest.approx(2.28, abs=0.01)
    assert (a["block_top20"]["good_orders_lost"], a["block_top20"]["delivered"]) == (204_672, 1_697_088)
    # The same ad cut and fee with no engine, losing no more buyers than the plan itself assumes.
    assert a["fee_without_engine"]["loss"] == pytest.approx(27.60, abs=0.005) and a["fee_without_engine"]["delivered"] == pytest.approx(1_821_559, abs=1)
    assert a["bigger_cut_no_fee"]["loss"] == pytest.approx(26.616, abs=0.002) and a["bigger_cut_no_fee"]["delivered"] == pytest.approx(1_880_672, abs=1)

def test_committed_json_is_current():
    assert json.load(open("finance/out/model.json")) == json.loads(json.dumps(build()))


# The plan's Shared contract, copied as written (lists are tested below). Its figures are
# rounded for reading, so a stored value must round to the figure shown.
CONTRACT = """{
 "facts": {"loss": 33.98, "loss_exact": 33.984, "delivered": 1901760, "failed": 498240, "orders": 2400000, "cod_orders": 1968000,
   "break_even_failure": 0.2395, "rescued_tk": 263, "stopped_tk": 200, "gap": 7.98, "rescues_needed": 303422, "rescues_needed_share": 0.609,
   "volume_headroom_today": 1760, "marketing_per_order_tk": 58.3, "contribution_per_order_tk": 8.4, "fixed_per_order_tk": 91.7,
   "marketing_per_first_order_tk": 166.7, "repeats_to_pay_back": 9.7, "repeats_per_customer": 1.42,
   "cod_with_fee_tk": 15.1, "break_even_with_fee": 0.293, "fee_share_of_basket": 0.013, "payment_tk": 20, "cash_payment_tk": 19, "cod_result_at_cash_cost_tk": 0.6},
 "targets": {"loss": 26.0, "delivered": 1900000, "budget": 6.0},
 "base": {"rescued": 82584, "stopped": 44831, "ship_failure": 0.1532, "contribution": 5.11, "fee_income": 3.00, "seller_recovery": 0.35, "running": 1.64,
   "first_lost": 50400, "repeat_lost": 17892, "fee_leavers": 38240, "contribution_per_order_tk": 22.3, "contribution_with_fee_per_order_tk": 35.3,
   "running_per_order_tk": 7.2, "running_per_order_double_tk": 5.1, "runway_months_now": 17.0, "runway_months_after": 22.4},
 "headroom": {"loss": 0.31, "delivered": 4143},
 "breaks": {
   "effect_shortfall": {"volume": 0.050, "loss": 0.102}, "fee_leave": {"volume": 0.0227, "loss": 0.077}, "first_time_lost": {"volume": 0.0647, "loss": 0.165},
   "repeats_per_lost": {"volume": 0.45, "loss": 1.81}, "good_orders_lost": {"volume": 4143, "loss": 39811}, "switch_to_prepaid": {"loss": 0.105}},
 "calls": {"trial_value_tk": 10.5, "break_even_points": 0.057, "break_even_risk_1": 0.257, "break_even_risk_1_3": 0.334, "share_of_cod_called": 0.080},
 "alternatives": {"call_everyone": {"value_tk": 14.0, "cost_tk": 15.0}, "prepaid_only_max_leavers": 0.192,
   "block_top20": {"good_orders_lost": 204672, "delivered": 1697088}, "chatbot_max_saving": 2.28,
   "fee_without_engine": {"loss": 27.60, "delivered": 1821559}, "bigger_cut_no_fee": {"loss": 26.62, "delivered": 1880672}},
 "checks": {"no_effect_on_prepaid": {"loss": 25.82, "delivered": 1900995}, "dispatch_share_of_failures": 0.22, "dispatch_points": 0.053, "points_needed": 0.050,
   "extra_delivery_points": 0.030, "switch_pays_points": 0.063}
}"""

def assert_reads_as(actual, shown, path):
    if isinstance(shown, dict):
        assert set(actual) == set(shown), path
        for k in shown: assert_reads_as(actual[k], shown[k], f"{path}.{k}")
    elif isinstance(shown, Decimal):
        half_unit = Decimal(1).scaleb(shown.as_tuple().exponent) / 2
        assert abs(Decimal(str(actual)) - shown) <= half_unit, (path, actual, shown)
    else:
        assert actual == shown, (path, actual, shown)

def test_contract_keys_and_values():
    m = build(); shown = json.loads(CONTRACT, parse_float=Decimal)
    assert set(m) == set(shown) | {"inputs", "cases", "bridge", "running_costs", "budget", "reasons", "cash"}
    for section, want in shown.items():
        actual = dict(m[section])
        if section == "facts": actual.pop("groups")
        assert_reads_as(actual, want, section)

def test_groups():
    groups = build()["facts"]["groups"]
    assert all(set(g) == {"id", "label", "cut", "share", "failure", "result_tk"} and g["label"] for g in groups)
    assert [(g["id"], g["cut"], g["share"], g["failure"]) for g in groups] == [
        ("cod", "payment", 0.82, 0.24), ("prepaid", "payment", 0.18, 0.06), ("dhaka", "region", 0.46, 0.16),
        ("chattogram", "region", 0.14, 0.21), ("other", "region", 0.40, 0.26), ("first", "customer", 0.35, 0.28),
        ("repeat", "customer", 0.65, 0.17), ("all", "all", 1.0, 0.2076)]

def test_every_input_is_listed_once_and_marked_case_or_assumption():
    listed = build()["inputs"]
    assert {x["id"]: x["value"] for x in listed} == asdict(Inputs()) and len(listed) == len(asdict(Inputs()))
    assert all(set(x) == {"id", "label", "value", "unit", "kind"} and x["label"] and x["unit"] for x in listed)
    by_id = {x["id"]: x for x in listed}
    assert by_id["cod_fee_tk"] == {"id": "cod_fee_tk", "label": "Cash fee per delivered COD order", "value": 20, "unit": "Tk", "kind": "assumption"}
    assert {k for k, x in by_id.items() if x["kind"] == "case"} == {
        "orders", "failed", "cod_orders", "cod_failure", "prepaid_orders", "prepaid_failure", "first_time_orders", "first_time_failure",
        "repeat_failure", "delivered_tk", "failed_cost_tk", "marketing", "overheads", "refused_share", "unreachable_share", "wrong_share",
        "fake_share", "ml_engineer_tk_month", "data_scientist_tk_month", "message_tk", "call_tk", "address_tk"}
    assert all(x["kind"] == "assumption" for x in listed if x["kind"] != "case")

def test_case_rows():
    cases = build()["cases"]
    assert cases[0] == {"id": "base", "label": "Base", "loss": 25.6866, "delivered": 1_904_143, "meets_loss": True, "meets_volume": True}
    assert all(set(c) == set(cases[0]) and c["label"] and isinstance(c["delivered"], int) for c in cases)

def test_bridge_rows():
    rows = build()["bridge"]
    assert [(x["id"], x["kind"], x.get("lever")) for x in rows] == [
        ("today", "level", None), ("dispatch", "step", "engine"), ("ads", "step", "engine"), ("fee", "step", "pricing"),
        ("sellers", "step", "seller"), ("running", "step", "cost"), ("month12", "level", None)]
    assert [round(x["value"], 2) for x in rows] == [33.98, -2.45, -3.52, -3.0, -0.97, 1.64, 25.69]
    assert [set(x) for x in rows] == [{"id", "label", "value", "kind"}] + [{"id", "label", "value", "kind", "lever", "loss_without"}] * 5 + [{"id", "label", "value", "kind"}]
    assert rows[5]["loss_without"] is None
    assert (rows[0]["label"], rows[1]["label"]) == ("Last year", "Actions before dispatch")

def test_running_cost_rows():
    rows = build()["running_costs"]
    assert [(x["id"], round(x["value"], 2)) for x in rows] == [("team", 0.66), ("messages", 0.23), ("calls", 0.29), ("address", 0.16), ("cloud", 0.30)]
    assert all(set(x) == {"id", "label", "value"} and x["label"] for x in rows)

def test_budget_by_item_and_gate():
    b = build()["budget"]
    assert set(b) == {"one_off", "one_off_total", "ramp_running", "ask", "gates"}
    assert (b["one_off_total"], b["ramp_running"], b["ask"]) == (2.0, 1.5, 3.5)
    assert [(x["id"], x["value"]) for x in b["one_off"]] == [("data", 0.6), ("labels", 0.2), ("seller_tool", 0.25), ("app", 0.2),
                                                            ("trials", 0.2), ("training", 0.1), ("privacy", 0.1), ("contingency", 0.35)]
    assert all(set(x) == {"id", "label", "value"} and x["label"] for x in b["one_off"])
    assert b["gates"] == [{"id": f"g{n}", "months": months, "one_off": one_off, "running": running, "total": total}
                          for n, (months, one_off, running, total) in enumerate([("0-2", 0.6, 0.2, 0.8), ("2-4", 0.7, 0.25, 0.95),
                              ("4-6", 0.15, 0.25, 0.4), ("6-9", 0.25, 0.4, 0.65), ("9-12", 0.3, 0.4, 0.7)])]

def test_stored_numbers_have_at_most_four_decimals():
    def walk(v):
        if isinstance(v, dict): v = list(v.values())
        if isinstance(v, list):
            for x in v: walk(x)
        elif isinstance(v, float): assert v == round(v, 4), v
    walk(build())
