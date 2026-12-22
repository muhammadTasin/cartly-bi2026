"""Every number the policy and the reasons use, in one place. Money is in Tk per order."""
from collections.abc import Mapping
from dataclasses import dataclass, field

MODES = ("off", "watch", "auto")
DEFAULT_MODE = "watch"

# From the case's unit economics (delivered +63, failed -200).
VALUE_RESCUED_TK = 263  # a failure turned into a delivery
VALUE_STOPPED_TK = 200  # a doomed order held back before dispatch

# The case's share of failures where the customer was unreachable.
UNREACHABLE_SHARE = 0.30

PREPAY_MIN_RISK = 0.60  # our assumption: only the riskiest orders are asked to prepay


@dataclass(frozen=True)
class Action:
    cost_tk: float  # reference cost from the case, unless cost_kind says otherwise
    effect: float  # share of failures prevented: always our assumption
    value_saved_tk: float  # from the case
    min_risk: float = 0.0  # our assumption
    on_unreachable_share: bool = False  # acts only on "customer unreachable" failures
    cost_kind: str = "case"


ACTIONS = {
    "message": Action(cost_tk=0.5, effect=0.08, value_saved_tk=VALUE_RESCUED_TK),
    "address": Action(cost_tk=4, effect=0.35, value_saved_tk=VALUE_RESCUED_TK, on_unreachable_share=True),
    # 4 points off an 18% failure rate: the September trial at face value, so an upper bound.
    "call": Action(cost_tk=15, effect=4 / 18, value_saved_tk=VALUE_RESCUED_TK),
    "prepay": Action(cost_tk=0, effect=0.45, value_saved_tk=VALUE_STOPPED_TK, min_risk=PREPAY_MIN_RISK,
                     cost_kind="assumption"),
}


@dataclass(frozen=True)
class Config:
    """The mode of each action: off (ignored), watch (suggested only) or auto (done)."""

    modes: Mapping[str, str]
    actions: Mapping[str, Action] = field(default_factory=lambda: dict(ACTIONS))

    def __post_init__(self):
        for name in self.actions:
            if self.modes.get(name) not in MODES:
                raise ValueError(f"action {name!r} needs a mode from {MODES}, got {self.modes.get(name)!r}")


OFF, WATCH, AUTO = (Config({name: mode for name in ACTIONS}) for mode in MODES)

# When an order gets a warning reason.
WEAK_ADDRESS_BELOW = 0.5  # address_quality, 0 to 1; about where an address check starts to pay
SELLER_FAULTS_FROM = 0.12  # share of the seller's parcels with a wrong or damaged item
HIGH_AMOUNT_TK = 3000  # twice the average order
LATE_NIGHT_FROM, LATE_NIGHT_UNTIL = 23, 5  # hours of the day
