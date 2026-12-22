"""Synthetic orders calibrated to the case's figures. None of this is real data.

Shares and failure rates by payment, region, customer type and reason come from
the case. Everything else (how strongly each field moves the risk, sellers,
campaigns, repeat behaviour) is made up so the demo has something to learn.

returned_90d means the customer ordered again within 90 days. It does not mean
the parcel came back; that is `failed`.
"""
import numpy as np
import pandas as pd

from engine.config import HIGH_AMOUNT_TK, LATE_NIGHT_FROM, LATE_NIGHT_UNTIL

FIRST_DAY, LAST_DAY = "2024-07-01", "2026-06-30"  # 24 months, ending with the case's FY2025-26

# Eid dates in the window. Volume roughly doubles before Eid and Pohela Boishakh (the case).
EID_DAYS = ["2025-03-31", "2025-06-07", "2026-03-21", "2026-05-28"]
BOISHAKH_DAYS = ["2025-04-14", "2026-04-14"]

# Shares and failure rates from the case.
COD_SHARE, FIRST_ORDER_SHARE = 0.82, 0.35
REGION_SHARE = {"dhaka": 0.46, "chattogram": 0.14, "other": 0.40}
FAILURE_RATE = {
    "is_cod": {True: 0.24, False: 0.06},
    "region": {"dhaka": 0.16, "chattogram": 0.21, "other": 0.26},
    "is_first": {True: 0.28, False: 0.17},
}
REASON_SHARE = {"refused": 0.35, "unreachable": 0.30, "wrong_item": 0.20, "fake": 0.15}
MEAN_AMOUNT_TK = 1500

CATEGORY_SHARE = {"fashion": 0.40, "electronics": 0.22, "home": 0.20, "beauty": 0.18}
ADDRESS_QUALITY = {"dhaka": (4.0, 1.8), "chattogram": (3.0, 2.0), "other": (2.4, 2.2)}  # Beta(a, b)
PAID_CHANNELS = ("facebook", "google", "influencer", "voucher")  # the case's four kinds of marketing
CHANNEL_SHARE = {  # facebook, google, influencer, voucher, direct
    True: (0.36, 0.20, 0.14, 0.18, 0.12),  # first orders
    False: (0.26, 0.18, 0.07, 0.11, 0.38),
}
CAMPAIGNS_PER_CHANNEL = 5
SELLERS = 4000

# Made up: how much each channel's customers come back (added on the log-odds scale).
CHANNEL_RETURN = {"facebook": 0.0, "google": 0.2, "influencer": -0.4, "voucher": -0.5, "direct": 0.3}


def campaign_table(seed: int = 2026) -> pd.DataFrame:
    """The 20 made-up campaigns: how well their customers return and what each new order costs."""
    rng = np.random.default_rng([seed, 1])
    ids = [f"{channel}-{number}" for channel in PAID_CHANNELS for number in range(1, CAMPAIGNS_PER_CHANNEL + 1)]
    return pd.DataFrame(
        {
            "channel": [campaign.rsplit("-", 1)[0] for campaign in ids],
            "return_effect": rng.uniform(-0.8, 0.8, len(ids)),
            # Around the case's Tk 167 of marketing for each first order.
            "spend_per_new_order_tk": rng.uniform(110, 230, len(ids)).round(),
        },
        index=pd.Index(ids, name="campaign"),
    )


def make_orders(n: int = 120_000, seed: int = 2026) -> pd.DataFrame:
    rng = np.random.default_rng(seed)
    placed_at, is_eid = _order_times(rng, n)
    hour = placed_at.hour.to_numpy()

    region = rng.choice(list(REGION_SHARE), n, p=list(REGION_SHARE.values()))
    is_cod = rng.random(n) < COD_SHARE
    is_first = rng.random(n) < FIRST_ORDER_SHARE
    category = rng.choice(list(CATEGORY_SHARE), n, p=list(CATEGORY_SHARE.values()))
    spread = 0.55
    amount = rng.lognormal(np.log(MEAN_AMOUNT_TK) - spread**2 / 2, spread, n)
    amount_tk = np.clip(amount.round(-1), 200, 15_000).astype(int)

    shape = np.array([ADDRESS_QUALITY[r] for r in region])
    address_quality = rng.beta(shape[:, 0], shape[:, 1]).round(2)

    past_orders = np.where(is_first, 0, rng.geometric(0.3, n))
    past_refusals = rng.binomial(past_orders, rng.beta(0.7, 7, n))
    seller_fault_rate = rng.beta(2, 28, SELLERS)[rng.integers(SELLERS, size=n)].round(3)

    channel = np.where(
        is_first,
        rng.choice([*PAID_CHANNELS, "direct"], n, p=CHANNEL_SHARE[True]),
        rng.choice([*PAID_CHANNELS, "direct"], n, p=CHANNEL_SHARE[False]),
    )
    number = rng.integers(1, CAMPAIGNS_PER_CHANNEL + 1, n).astype(str)
    campaign = np.where(channel == "direct", None, np.char.add(np.char.add(channel, "-"), number))

    orders = pd.DataFrame(
        {
            "order_id": [f"SYN-{i:05d}" for i in range(1, n + 1)],
            "placed_at": placed_at,
            "is_cod": is_cod,
            "region": region,
            "is_first": is_first,
            "amount_tk": amount_tk,
            "category": category,
            "address_quality": address_quality,
            "past_orders": past_orders,
            "past_refusals": past_refusals,
            "hour": hour,
            "seller_fault_rate": seller_fault_rate,
            "is_eid": is_eid,
            "channel": channel,
            "campaign": campaign,
        }
    )
    orders["failed"] = rng.random(n) < _failure_probability(rng, orders)
    orders["reason"] = _failure_reasons(rng, orders)
    orders["returned_90d"] = rng.random(n) < _return_probability(orders, seed)
    return orders


def _order_times(rng: np.random.Generator, n: int) -> tuple[pd.DatetimeIndex, np.ndarray]:
    days = pd.date_range(FIRST_DAY, LAST_DAY, freq="D")

    def before(festivals: list[str], length: int) -> np.ndarray:
        gaps = np.array([(pd.Timestamp(day) - days).days for day in festivals])
        return ((gaps >= 0) & (gaps < length)).any(axis=0)

    eid = before(EID_DAYS, 18)
    weight = np.where(eid | before(BOISHAKH_DAYS, 10), 2.0, 1.0)
    day = rng.choice(len(days), n, p=weight / weight.sum())

    # Orders per hour of the day, midnight first: quiet at night, busiest in the evening.
    per_hour = np.array([3, 2, 1, 1, 1, 1, 2, 3, 4, 5, 6, 6, 6, 6, 5, 5, 5, 5, 6, 7, 8, 8, 7, 5], dtype=float)
    hour = rng.choice(24, n, p=per_hour / per_hour.sum())
    seconds = np.sort(day * 86_400 + hour * 3_600 + rng.integers(0, 3_600, n))  # ids follow time
    placed_at = days[0] + pd.to_timedelta(seconds, unit="s")
    return pd.DatetimeIndex(placed_at), eid[seconds // 86_400]


def _sigmoid(x: np.ndarray) -> np.ndarray:
    return 1 / (1 + np.exp(-x))


def _failure_probability(rng: np.random.Generator, orders: pd.DataFrame) -> np.ndarray:
    weak = 0.6 - orders.address_quality.to_numpy()
    late = ((orders.hour >= LATE_NIGHT_FROM) | (orders.hour < LATE_NIGHT_UNTIL)).to_numpy()
    first = orders.is_first.to_numpy()
    refusals = np.minimum(orders.past_refusals.to_numpy(), 3)
    clean_orders = np.where(refusals == 0, np.minimum(orders.past_orders.to_numpy(), 8), 0)
    score = (
        3.2 * weak
        + 1.3 * refusals
        - 0.14 * clean_orders
        + 0.8 * late
        + 0.9 * (late & first)
        + 9.0 * (orders.seller_fault_rate.to_numpy() - 0.067)
        + 0.1 * np.log(orders.amount_tk.to_numpy() / MEAN_AMOUNT_TK).clip(0)
        + 0.35 * (first & (orders.amount_tk >= HIGH_AMOUNT_TK).to_numpy())
        + 0.15 * orders.is_eid.to_numpy()
        + 0.3 * orders.channel.isin(["influencer", "voucher"]).to_numpy()
        + 0.2 * (orders.category == "fashion").to_numpy()
        + rng.normal(0, 0.5, len(orders))  # what no order field shows
    )
    # Shift each group on the log-odds scale until its failure rate is the case's, one cut at a time.
    for _ in range(25):
        for column, rates in FAILURE_RATE.items():
            for level, rate in rates.items():
                group = (orders[column] == level).to_numpy()
                low, high = -10.0, 10.0
                for _ in range(30):
                    middle = (low + high) / 2
                    low, high = (middle, high) if _sigmoid(score[group] + middle).mean() < rate else (low, middle)
                score[group] += low
    return _sigmoid(score)


def _failure_reasons(rng: np.random.Generator, orders: pd.DataFrame) -> np.ndarray:
    failed = orders[orders.failed]
    weak = 0.6 - failed.address_quality.to_numpy()
    late = ((failed.hour >= LATE_NIGHT_FROM) | (failed.hour < LATE_NIGHT_UNTIL)).to_numpy()
    cod = failed.is_cod.to_numpy()
    weight = np.column_stack(  # same order as REASON_SHARE
        [
            (1 + 1.5 * np.minimum(failed.past_refusals.to_numpy(), 3)) * np.where(cod, 1, 0.4),
            np.exp(3.8 * weak),
            np.exp(9.0 * (failed.seller_fault_rate.to_numpy() - 0.067)) * np.where(cod, 1, 2.5),
            np.where(failed.is_first, 1.8, 0.7) * np.where(late, 2.0, 1.0) * np.where(cod, 1, 0.05),
        ]
    )
    target = np.array(list(REASON_SHARE.values()))
    scale = target.copy()
    for _ in range(100):  # reweight until the average over all failures is the case's split
        share = weight * scale
        share /= share.sum(axis=1, keepdims=True)
        scale *= target / share.mean(axis=0)

    picked = (rng.random(len(failed))[:, None] > share.cumsum(axis=1)).sum(axis=1)
    reason = np.full(len(orders), None, dtype=object)
    reason[orders.failed.to_numpy()] = np.array(list(REASON_SHARE))[picked.clip(max=len(target) - 1)]
    return reason


def _return_probability(orders: pd.DataFrame, seed: int) -> np.ndarray:
    campaigns = campaign_table(seed).return_effect
    score = (
        -0.9
        + orders.channel.map(CHANNEL_RETURN).to_numpy()
        + orders.campaign.map(campaigns).fillna(0).to_numpy()
        + 0.45 * np.log1p(orders.past_orders.to_numpy())
        - 1.4 * orders.failed.to_numpy()
    )
    return _sigmoid(score)
