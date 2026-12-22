import json
from collections import Counter

import pytest

from engine import export
from engine.config import VALUE_RESCUED_TK, Config
from engine.policy import choose
from engine.reasons import codes_for, render

FILES = ("orders", "metrics", "config", "marketing", "policy_cases")


def load(folder, name):
    return json.loads((folder / f"{name}.json").read_text(encoding="utf-8"))


@pytest.fixture(scope="module")
def out(orders, scores, tmp_path_factory):
    folder = tmp_path_factory.mktemp("out")
    export.write_all(orders, scores, folder)
    return {name: load(folder, name) for name in FILES}


def test_every_file_says_it_is_synthetic(out):
    for payload in out.values():
        assert payload["synthetic"] is True
        assert payload["notice"].startswith("Synthetic data")


def test_400_test_month_orders_without_personal_fields(out, orders, scores):
    rows = out["orders"]["orders"]
    assert len({row["order_id"] for row in rows}) == 400
    assert {row["order_id"] for row in rows} <= set(orders.order_id.loc[scores.p_fail.index])
    for row in rows:
        assert row["synthetic"] is True
        assert not {"name", "gender", "religion", "phone", "failed", "reason", "returned_90d"} & set(row)


def test_every_exported_order_has_an_action_and_a_reason(out):
    for row in out["orders"]["orders"]:
        assert row["recommended"] in row["values"]
        assert row["executed"] == "ship"  # everything starts in watch
        assert row["reasons"] and all(r["code"] and r["bn"] and r["en"] for r in row["reasons"])


def test_the_demo_shows_every_action(out):
    seen = Counter(row["recommended"] for row in out["orders"]["orders"])
    assert set(seen) == {"ship", "message", "address", "call", "prepay"}


def test_address_checks_go_to_weak_addresses(out):
    checked = [row for row in out["orders"]["orders"] if row["recommended"] == "address"]
    weak = [row for row in checked if "weak_address" in [r["code"] for r in row["reasons"]]]
    assert len(weak) >= 0.9 * len(checked)


def test_config_holds_the_agreed_policy_values(out):
    actions = {a["id"]: a for a in out["config"]["actions"]}
    table = {
        "message": (0.5, 0.08, VALUE_RESCUED_TK, 0),
        "address": (4, 0.35, VALUE_RESCUED_TK, 0),
        "call": (15, 4 / 18, VALUE_RESCUED_TK, 0),
        "prepay": (0, 0.45, 200, 0.60),
    }
    keys = ("cost_tk", "effect", "value_saved_tk", "min_risk")
    assert {name: tuple(a[k]["value"] for k in keys) for name, a in actions.items()} == table
    assert all(a[k]["kind"] in ("case", "assumption") for a in actions.values() for k in keys)
    assert {a["effect"]["kind"] for a in actions.values()} == {"assumption"}
    assert [actions[n]["risk"] for n in ("message", "address")] == ["p_fail", "p_fail * p_unreachable"]
    assert out["config"]["default_mode"] == "watch"


def replay(config, case):
    """The policy as the web demo would build it, from config.json alone."""
    values = {"ship": 0.0}
    actions = sorted(config["actions"], key=lambda a: a["cost_tk"]["value"])
    for a in actions:
        if not case["is_cod"] or case["modes"][a["id"]] == "off" or case["p_fail"] < a["min_risk"]["value"]:
            continue
        risk = case["p_fail"] * (case["p_unreachable"] if a["risk"] == "p_fail * p_unreachable" else 1)
        values[a["id"]] = risk * a["effect"]["value"] * a["value_saved_tk"]["value"] - a["cost_tk"]["value"]
    best = "ship"
    for name in values:
        if values[name] > values[best] + 1e-6:
            best = name
    executed = best if best != "ship" and case["modes"][best] == "auto" else "ship"
    return best, executed, values


def test_policy_cases_can_be_reproduced_from_config_alone(out):
    cases = out["policy_cases"]["cases"]
    assert len(cases) == 40
    for case in cases:
        best, executed, values = replay(out["config"], case["input"])
        want = case["expected"]
        assert (best, executed) == (want["recommended"], want["executed"]), case["id"]
        assert want["value_tk"] == pytest.approx(values[best], abs=1e-3)
        assert want["values"] == pytest.approx(values, abs=1e-3)


def test_policy_cases_reach_every_branch(out):
    cases = out["policy_cases"]["cases"]
    assert {c["expected"]["recommended"] for c in cases} == {"ship", "message", "address", "call", "prepay"}
    assert any(c["expected"]["executed"] != c["expected"]["recommended"] for c in cases)
    assert any(c["expected"]["executed"] == c["expected"]["recommended"] != "ship" for c in cases)
    assert any(not c["input"]["is_cod"] for c in cases)
    assert any(set(c["input"]["modes"].values()) == {"off"} for c in cases)


def test_five_campaigns_for_each_of_the_four_kinds(out):
    campaigns = out["marketing"]["campaigns"]
    assert Counter(c["channel"] for c in campaigns) == {"facebook": 5, "google": 5, "influencer": 5, "voucher": 5}
    for c in campaigns:
        assert c["spend_tk"] > 0
        assert 0 < c["delivered"] <= c["orders"]
        assert 0 < c["predicted_returning_customers"] < c["orders"]
    per_returning = [c["spend_tk"] / c["predicted_returning_customers"] for c in campaigns]
    assert max(per_returning) > 1.5 * min(per_returning)  # there is waste to find


def test_metrics_compare_the_model_with_the_baseline(out, scores):
    metrics = out["metrics"]
    assert set(metrics["p_fail"]) == {"model", "baseline"}
    assert metrics["max_decile_gap"] == pytest.approx(scores.max_decile_gap, abs=1e-4)
    assert len(metrics["deciles"]) == 10
    assert {row["region"] for row in metrics["by_region"]} == {"dhaka", "chattogram", "other"}


def test_the_committed_files_match_the_current_code():
    """Fails when config, policy or reasons changed and engine.export was not run again."""
    assert load(export.OUT, "config") == json.loads(json.dumps(export.build_config()))
    assert load(export.OUT, "policy_cases") == json.loads(json.dumps(export.build_policy_cases()))
    cfg = Config({a["id"]: "watch" for a in load(export.OUT, "config")["actions"]})
    for row in load(export.OUT, "orders")["orders"]:
        decision = choose(row["p_fail"], row["p_unreachable"], row["is_cod"], cfg)
        assert (row["recommended"], row["value_tk"]) == (decision.recommended, pytest.approx(decision.value_tk, abs=1e-3))
        assert row["reasons"] == render(codes_for({**row, "hour": int(row["placed_at"][11:13])}))
