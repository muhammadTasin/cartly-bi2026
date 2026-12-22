"""The estimate of fewer failures per 100 cash orders, and the figures docs/finale-prep.md takes from it."""
import json

import pytest

from engine import estimate

# Share of failures held by the riskiest 20% of orders: (low, high) fewer failures per 100.
SPREAD = {0.35: (2.6, 3.9), 0.40: (3.1, 4.4), 0.45: (3.9, 5.2), 0.50: (4.8, 6.1), 0.55: (5.8, 7.1)}


def to_one_place(numbers):
    return tuple(round(float(n), 1) for n in numbers)


def test_the_message_is_added_to_another_action_but_never_twice_and_never_to_a_shipped_order():
    # At 0.5 a call pays best, at 0.1 the message, at 0.02 nothing.
    call = 0.5 * 4 / 18
    alone = call + 0.1 * 0.08
    added = alone + (0.5 - call) * 0.08
    result = estimate.fewer_per_100([0.5, 0.1, 0.02], [0.3, 0.3, 0.3])
    assert result == pytest.approx((100 * alone / 3, 100 * added / 3))


def test_an_address_check_prevents_only_the_unreachable_failures():
    alone, _ = estimate.fewer_per_100([0.3], [0.9])
    assert alone == pytest.approx(100 * 0.3 * 0.9 * 0.35)


def test_a_limit_on_calls_keeps_the_most_useful_ones_and_the_rest_get_the_next_best_action():
    # Both orders want a call. Only the riskier one gets it, and the other gets its best action without one.
    alone, _ = estimate.fewer_per_100([0.40, 0.50], [0.0, 0.0], calls=0.5)
    assert alone == pytest.approx(100 * (0.50 * 4 / 18 + 0.40 * 0.08) / 2)


def test_the_estimate_calls_no_more_than_the_plan_pays_for():
    assert estimate.CALL_SHARE == pytest.approx(0.08, abs=0.005)


@pytest.mark.parametrize("share", [0.35, 0.55])
def test_spread_risks_average_the_cash_failure_rate_and_concentrate_as_asked(share):
    risks = estimate.risks(share)
    assert risks.mean() == pytest.approx(0.24, abs=0.001)
    assert estimate.top_fifth_share(risks) == pytest.approx(share, abs=0.001)


@pytest.mark.parametrize("share, expected", SPREAD.items())
def test_the_spread_estimate(share, expected):
    assert to_one_place(estimate.spread_estimate(share)) == expected


def test_the_seed_is_fixed():
    assert estimate.spread_estimate.__wrapped__(0.40) == estimate.spread_estimate(0.40)


def test_the_made_up_cash_orders():
    count, result = estimate.made_up_orders()
    assert count == 330
    assert to_one_place(result) == (5.1, 5.8)


def test_the_committed_file_slide_9_reads_is_current():
    assert json.loads(estimate.ESTIMATE_FILE.read_text(encoding="utf-8")) == estimate.summary()
    assert estimate.summary() == {"top_fifth_share": 0.40, "low": 3.1, "high": 4.4}


def test_the_command_prints_every_row_and_says_it_is_not_evidence(capsys, tmp_path, monkeypatch):
    monkeypatch.setattr(estimate, "ESTIMATE_FILE", tmp_path / "estimate.json")
    estimate.main()
    lines = capsys.readouterr().out.splitlines()
    assert "not evidence" in lines[0]
    for share, (low, high) in SPREAD.items():
        assert any(line.split() == [f"{share:.0%}", str(low), str(high)] for line in lines), share
    assert any(line.split()[-1:] == ["5.1"] for line in lines) and any(line.split()[-1:] == ["5.8"] for line in lines)
