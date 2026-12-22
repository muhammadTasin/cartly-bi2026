"""Pick the action worth most after its cost, for an order.

value = risk x effect x value saved - cost, where risk is the chance the order
fails (for the address check, only the part due to not reaching the customer).
The highest positive value wins, ties go to the cheaper action, else ship.
"""
from dataclasses import dataclass

from engine.config import AUTO, OFF, UNREACHABLE_SHARE, WATCH, Config

__all__ = ["AUTO", "OFF", "WATCH", "SHIP", "Decision", "choose", "value"]

SHIP = "ship"
_DECIMALS = 6  # values are compared at this precision, so float noise never breaks a tie


@dataclass(frozen=True)
class Decision:
    recommended: str
    executed: str  # "ship" unless the recommended action is in auto mode
    value_tk: float  # expected value of the recommended action
    values: dict[str, float]  # every option weighed, ship included


def value(action: str, p: float, u: float = UNREACHABLE_SHARE, cfg: Config = AUTO) -> float:
    """Expected value in Tk of one action. p is the chance of failure, u the unreachable share of it.

    This is the formula only: choose() applies the modes and the minimum risk.
    """
    if action == SHIP:
        return 0.0
    rule = cfg.actions[action]
    risk = p * u if rule.on_unreachable_share else p
    return risk * rule.effect * rule.value_saved_tk - rule.cost_tk


def choose(p_fail: float, p_unreachable: float, is_cod: bool, cfg: Config) -> Decision:
    for score in (p_fail, p_unreachable):
        if not 0 <= score <= 1:
            raise ValueError(f"a score must be between 0 and 1, got {score}")

    values = {SHIP: 0.0}
    if is_cod:  # prepaid orders always ship
        for name, rule in cfg.actions.items():
            if cfg.modes[name] != "off" and p_fail >= rule.min_risk:
                values[name] = value(name, p_fail, p_unreachable, cfg)

    paying = [name for name in values if round(values[name], _DECIMALS) > 0]
    recommended = min(
        paying,
        key=lambda name: (-round(values[name], _DECIMALS), cfg.actions[name].cost_tk),
        default=SHIP,
    )
    executed = recommended if cfg.modes.get(recommended) == "auto" else SHIP
    return Decision(recommended, executed, values[recommended], values)
