import pytest

from engine.config import ACTIONS, PREPAY_MIN_RISK, VALUE_RESCUED_TK, Action, Config
from engine.policy import AUTO, OFF, WATCH, choose, value


def modes(**changed):
    return Config({**AUTO.modes, **changed})


def test_call_pays_only_above_break_even():
    call = AUTO.actions["call"]
    break_even = call.cost_tk / (call.effect * VALUE_RESCUED_TK)  # 25.7% while a rescue is worth Tk 263
    assert value("call", p=break_even - 0.001) < 0 < value("call", p=break_even + 0.001)


def test_address_check_counts_only_the_unreachable_share():
    assert value("address", p=0.5, u=0.6) == pytest.approx(0.5 * 0.6 * 0.35 * VALUE_RESCUED_TK - 4)


def test_prepayment_is_worth_the_loss_it_avoids():
    assert value("prepay", p=0.8) == pytest.approx(0.8 * 0.45 * 200)


def test_prepaid_ships():
    assert choose(0.9, 0.9, False, AUTO).executed == "ship"


def test_prepaid_has_nothing_to_weigh():
    d = choose(0.9, 0.9, False, AUTO)
    assert (d.recommended, d.value_tk, d.values) == ("ship", 0, {"ship": 0})


def test_everything_off_ships():
    d = choose(0.7, 0.3, True, OFF)
    assert (d.recommended, d.value_tk) == ("ship", 0)


def test_prepayment_never_below_its_floor():
    assert choose(0.59, 0.1, True, AUTO).recommended != "prepay"
    assert choose(PREPAY_MIN_RISK, 0.1, True, AUTO).recommended == "prepay"


def test_watch_never_acts():
    d = choose(0.7, 0.3, True, WATCH)
    assert d.recommended != "ship" and d.executed == "ship"


def test_auto_does_what_it_recommends():
    d = choose(0.7, 0.3, True, AUTO)
    assert d.recommended == d.executed == "prepay"


@pytest.mark.parametrize(
    "p_fail, p_unreachable, expected",
    [(0.02, 0.1, "ship"), (0.2, 0.1, "message"), (0.35, 0.7, "address"), (0.5, 0.1, "call")],
)
def test_cheapest_useful_action(p_fail, p_unreachable, expected):
    d = choose(p_fail, p_unreachable, True, AUTO)
    assert d.recommended == expected
    assert d.value_tk == d.values[expected] == max(d.values.values())


def test_a_tie_goes_to_the_cheaper_action():
    dear = Action(cost_tk=2, effect=0.03, value_saved_tk=100)
    cheap = Action(cost_tk=1, effect=0.02, value_saved_tk=100)
    cfg = Config({"dear": "auto", "cheap": "auto"}, actions={"dear": dear, "cheap": cheap})
    assert choose(1.0, 0.0, True, cfg).recommended == "cheap"


def test_an_off_action_is_not_considered():
    d = choose(0.5, 0.1, True, modes(call="off"))
    assert d.recommended == "message" and "call" not in d.values


def test_watched_best_action_does_not_fall_back_to_another():
    d = choose(0.5, 0.1, True, modes(call="watch"))
    assert (d.recommended, d.executed) == ("call", "ship")


def test_values_list_every_option_weighed():
    assert set(choose(0.7, 0.3, True, AUTO).values) == {"ship", *ACTIONS}
    assert set(choose(0.3, 0.3, True, AUTO).values) == {"ship", "message", "address", "call"}


@pytest.mark.parametrize("p_fail, p_unreachable", [(float("nan"), 0.3), (1.2, 0.3), (0.3, -0.1)])
def test_a_broken_score_is_refused(p_fail, p_unreachable):
    with pytest.raises(ValueError):
        choose(p_fail, p_unreachable, True, AUTO)


@pytest.mark.parametrize("bad", [{"call": "on"}, {"call": None}])
def test_an_unknown_mode_is_refused(bad):
    with pytest.raises(ValueError):
        modes(**bad)
