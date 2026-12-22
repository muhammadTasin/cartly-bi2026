import numpy as np
import pandas as pd
from sklearn.metrics import roc_auc_score

from engine.synth import make_orders
from engine.train import fit


def month_number(orders):
    """1 for the first month of the data, 24 for the last."""
    start = orders.placed_at.min().to_period("M")
    return (orders.placed_at.dt.to_period("M") - start).apply(lambda gap: gap.n) + 1


def test_no_future_leak(scores):
    assert scores.train_end < scores.calibration_start < scores.test_start


def test_scores_cover_exactly_months_23_and_24(orders, scores):
    wanted = orders.index[month_number(orders) >= 23]
    for p in (scores.p_fail, scores.p_unreachable, scores.p_return):
        assert p.index.equals(wanted)
        assert p.between(0, 1).all()


def test_probabilities_are_calibrated(orders, scores):
    assert scores.max_decile_gap < 0.03  # predicted against actual, test months
    actual = orders.failed.loc[scores.p_fail.index]
    decile = np.ceil(scores.p_fail.rank(method="first") / len(actual) * 10)
    gaps = (scores.p_fail.groupby(decile).mean() - actual.groupby(decile).mean()).abs()
    assert gaps.max() < 0.03


def fifth_gap(p, actual):
    """Worst gap between the predicted and the observed rate over five equal groups, lowest score first."""
    fifth = np.ceil(p.rank(method="first") * 5 / len(p))
    return (p.groupby(fifth).mean() - actual.groupby(fifth).mean()).abs().max()


def test_the_other_two_scores_are_roughly_calibrated(orders, scores):
    # Each tolerance is three standard errors of one fifth's observed rate, counting the noise of the calibration
    # months as well as the test months. p_unreachable has about 500 failed orders a fifth:
    # 3 x sqrt(2 x 0.25 x 0.75 / 500) = 0.08. p_return has about 2,300 orders a fifth:
    # 3 x sqrt(2 x 0.37 x 0.63 / 2300) = 0.04.
    tested = orders.loc[scores.p_fail.index]
    failed = tested[tested.failed]
    assert fifth_gap(scores.p_unreachable[failed.index], failed.reason == "unreachable") < 0.08
    assert fifth_gap(scores.p_return, tested.returned_90d) < 0.04


def test_each_score_ranks_its_own_outcome(orders, scores):
    test = orders.loc[scores.p_fail.index]
    assert roc_auc_score(test.failed, scores.p_fail) > 0.68
    assert roc_auc_score(test[test.failed].reason == "unreachable", scores.p_unreachable[test.failed]) > 0.65
    assert roc_auc_score(test.returned_90d, scores.p_return) > 0.6


def test_weak_addresses_are_the_hard_to_reach_ones(orders, scores):
    quality = orders.address_quality.loc[scores.p_unreachable.index]
    assert scores.p_unreachable[quality < 0.3].mean() > 0.45
    assert scores.p_unreachable[quality > 0.7].mean() < 0.25


def test_test_month_outcomes_never_reach_their_scores():
    orders = make_orders(24_000, seed=11)
    later = month_number(orders) >= 23
    changed = orders.copy()
    changed.loc[later, "failed"] = ~changed.loc[later, "failed"]
    changed.loc[later, "returned_90d"] = ~changed.loc[later, "returned_90d"]
    other_reason = np.where(np.arange(len(changed)) % 2, "unreachable", "refused")
    changed.loc[later, "reason"] = np.where(changed.failed, other_reason, None)[later]
    before, after = fit(orders), fit(changed)
    for name in ("p_fail", "p_unreachable", "p_return"):
        pd.testing.assert_series_equal(getattr(before, name), getattr(after, name))
