"""Fit the three scores and test them on the most recent months.

Months 1-20 train, 21-22 calibrate (isotonic), 23-24 test. The gradient boosted
trees are compared with a logistic regression on the same columns and the same
calibration. Everything measured here is on synthetic data.
"""
from dataclasses import dataclass

import numpy as np
import pandas as pd
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.isotonic import IsotonicRegression
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import brier_score_loss, log_loss, roc_auc_score
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

# Only what is known when the order is placed.
FEATURES = [
    "is_cod", "region", "is_first", "amount_tk", "category", "address_quality", "past_orders",
    "past_refusals", "hour", "seller_fault_rate", "is_eid", "channel",
]
CATEGORICAL = ["region", "category", "channel", "campaign"]
LAST_TRAIN_MONTH, LAST_CALIBRATION_MONTH = 20, 22
# No score is ever certain, even when a calibration bin happens to be all one outcome.
LOWEST, HIGHEST = 0.01, 0.95


@dataclass(frozen=True)
class Scores:
    """Scores for the test-month orders, indexed like the orders table."""

    p_fail: pd.Series
    p_unreachable: pd.Series  # if the order fails, the chance it is "unreachable"
    p_return: pd.Series  # chance the customer orders again within 90 days
    train_end: pd.Timestamp
    calibration_start: pd.Timestamp
    test_start: pd.Timestamp
    max_decile_gap: float  # p_fail: predicted against actual, worst tenth
    metrics: dict


def fit(df: pd.DataFrame) -> Scores:
    month = (df.placed_at.dt.year - df.placed_at.min().year) * 12 + df.placed_at.dt.month
    month = month - month.min() + 1
    train = month <= LAST_TRAIN_MONTH
    test = month > LAST_CALIBRATION_MONTH
    calibration = ~train & ~test

    x = _matrix(df, FEATURES)
    p_fail, model = _score(_trees(), x, df.failed, train, calibration, test)
    baseline, _ = _score(_logistic(), x, df.failed, train, calibration, test)

    failed = df.failed  # why an order failed is only known for failed orders
    unreachable = df.reason == "unreachable"
    p_unreachable, _ = _score(_trees(), x, unreachable, train & failed, calibration & failed, test)

    with_campaign = _matrix(df, [*FEATURES, "campaign"])
    p_return, _ = _score(_trees(), with_campaign, df.returned_90d, train, calibration, test)

    tested = df[test]
    deciles = _deciles(p_fail, tested.failed)
    metrics = {
        "split": {
            "train_orders": int(train.sum()),
            "calibration_orders": int(calibration.sum()),
            "test_orders": int(test.sum()),
        },
        "p_fail": {
            "model": {"name": type(model).__name__, **_quality(p_fail, tested)},
            "baseline": {"name": "LogisticRegression", **_quality(baseline, tested)},
        },
        "deciles": deciles.reset_index().to_dict("records"),
        "by_region": _by_region(p_fail, tested),
        "p_unreachable": {
            "auc": roc_auc_score(tested[tested.failed].reason == "unreachable", p_unreachable[tested.failed]),
            "note": "Less well calibrated than p_fail: it is fitted and calibrated on failed orders only.",
        },
        "p_return": {"auc": roc_auc_score(tested.returned_90d, p_return)},
    }
    return Scores(
        p_fail=p_fail,
        p_unreachable=p_unreachable,
        p_return=p_return,
        train_end=df.placed_at[train].max(),
        calibration_start=df.placed_at[calibration].min(),
        test_start=df.placed_at[test].min(),
        max_decile_gap=float((deciles.predicted - deciles.actual).abs().max()),
        metrics=metrics,
    )


def _matrix(df: pd.DataFrame, columns: list[str]) -> pd.DataFrame:
    return pd.get_dummies(df[columns], columns=[c for c in CATEGORICAL if c in columns], dtype=float)


def _trees() -> HistGradientBoostingClassifier:
    return HistGradientBoostingClassifier(
        learning_rate=0.05, max_iter=200, max_leaf_nodes=15, min_samples_leaf=100,
        early_stopping=False, random_state=0,
    )


def _logistic():
    return make_pipeline(StandardScaler(), LogisticRegression(max_iter=1000))


def _score(model, x, y, train, calibration, test) -> tuple[pd.Series, object]:
    """Fit on the training rows, calibrate, and score the test rows."""
    model.fit(x[train], y[train])
    calibrator = IsotonicRegression(out_of_bounds="clip")
    calibrator.fit(model.predict_proba(x[calibration])[:, 1], y[calibration])
    scores = calibrator.predict(model.predict_proba(x[test])[:, 1])
    return pd.Series(scores.clip(LOWEST, HIGHEST), index=x.index[test]), model


def _deciles(p: pd.Series, actual: pd.Series) -> pd.DataFrame:
    decile = np.ceil(p.rank(method="first") * 10 / len(p)).astype(int).rename("decile")
    table = pd.DataFrame({"predicted": p, "actual": actual}).groupby(decile)
    return table.mean().assign(orders=table.size())


def _quality(p: pd.Series, tested: pd.DataFrame) -> dict:
    cod = tested.is_cod
    riskiest = p[cod].rank(method="first", ascending=False) <= 0.2 * cod.sum()
    return {
        "auc": roc_auc_score(tested.failed, p),
        "brier": brier_score_loss(tested.failed, p),
        "log_loss": log_loss(tested.failed, p),
        # The spec's third assumption asks for at least 40% on Cartly's real data.
        "cod_failures_in_riskiest_fifth": tested.failed[cod][riskiest].sum() / tested.failed[cod].sum(),
    }


def _by_region(p: pd.Series, tested: pd.DataFrame) -> list[dict]:
    """A check for unfair impact: is any region scored higher or lower than it behaves?"""
    table = pd.DataFrame({"predicted": p, "actual": tested.failed}).groupby(tested.region)
    return table.mean().assign(orders=table.size()).reset_index().to_dict("records")
