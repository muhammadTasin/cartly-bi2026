import pandas as pd
import pytest

from engine.synth import make_orders

COLUMNS = [
    "order_id", "placed_at", "is_cod", "region", "is_first", "amount_tk", "category", "address_quality",
    "past_orders", "past_refusals", "hour", "seller_fault_rate", "is_eid", "channel", "failed", "reason",
    "returned_90d",
]


def test_has_the_agreed_columns(orders):
    assert set(COLUMNS) <= set(orders.columns)
    assert len(orders) == 120_000 and orders.order_id.is_unique
    assert orders.order_id.str.fullmatch(r"SYN-\d{5,6}").all()


def test_marginals_match_the_case(orders):
    f = lambda q: orders.query(q).failed.mean()
    for q, want in {"is_cod": .24, "not is_cod": .06, "region == 'dhaka'": .16, "region == 'chattogram'": .21,
                    "region == 'other'": .26, "is_first": .28, "not is_first": .17}.items():
        assert abs(f(q) - want) < 0.01
    share = orders[orders.failed].reason.value_counts(normalize=True)
    assert all(abs(share[r] - w) < 0.02 for r, w in {"refused": .35, "unreachable": .30, "wrong_item": .20, "fake": .15}.items())


def test_group_sizes_match_the_case(orders):
    assert orders.is_cod.mean() == pytest.approx(0.82, abs=0.01)
    assert orders.is_first.mean() == pytest.approx(0.35, abs=0.01)
    share = orders.region.value_counts(normalize=True)
    for region, want in {"dhaka": .46, "chattogram": .14, "other": .40}.items():
        assert share[region] == pytest.approx(want, abs=0.01)


def test_order_value_matches_the_case(orders):
    assert orders.amount_tk.mean() == pytest.approx(1500, abs=30)
    by_outcome = orders.groupby("failed").amount_tk.mean()
    assert by_outcome[True] == pytest.approx(by_outcome[False], rel=0.05)  # the case: Tk 1,500 for both


def test_24_months_with_busier_eid_weeks(orders):
    assert orders.placed_at.dt.to_period("M").nunique() == 24
    assert (orders.hour == orders.placed_at.dt.hour).all()
    per_day = orders.groupby([orders.placed_at.dt.date, "is_eid"]).size()
    assert per_day.xs(True, level="is_eid").mean() / per_day.xs(False, level="is_eid").mean() > 1.7


def test_history_is_consistent(orders):
    assert (orders.is_first == (orders.past_orders == 0)).all()
    assert (orders.past_refusals <= orders.past_orders).all()
    assert orders.address_quality.between(0, 1).all()


def test_only_failed_orders_have_a_reason(orders):
    assert (orders.reason.notna() == orders.failed).all()


def test_five_campaigns_for_each_paid_channel(orders):
    campaigns = orders.groupby("channel").campaign.nunique()
    assert dict(campaigns) == {"direct": 0, "facebook": 5, "google": 5, "influencer": 5, "voucher": 5}
    assert orders[orders.channel != "direct"].campaign.notna().all()


def test_same_seed_same_orders():
    pd.testing.assert_frame_equal(make_orders(3000, seed=7), make_orders(3000, seed=7))
    assert not make_orders(3000, seed=7).failed.equals(make_orders(3000, seed=8).failed)


def test_no_personal_fields(orders):
    assert not {"name", "gender", "religion", "phone"} & set(orders.columns)
