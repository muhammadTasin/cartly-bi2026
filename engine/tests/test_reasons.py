import pytest

from engine.reasons import REASONS, codes_for, render

PLAIN_ORDER = {
    "is_cod": True, "past_orders": 4, "past_refusals": 0, "address_quality": 0.8, "seller_fault_rate": 0.03,
    "amount_tk": 1500, "hour": 14,
}


def codes(**changed):
    return [code for code, _ in codes_for({**PLAIN_ORDER, **changed})]


def test_every_reason_has_both_languages():
    assert set(REASONS) == {
        "weak_address", "first_order", "past_refusals", "late_night", "high_amount", "seller_faults",
        "good_history", "prepaid",
    }
    assert all(bn.strip() and en.strip() for bn, en in REASONS.values())


def test_the_numbers_are_written_in_each_language():
    [reason] = render([("past_refusals", {"count": 12})])
    assert reason["code"] == "past_refusals"
    assert "১২" in reason["bn"] and "12" not in reason["bn"]
    assert "12" in reason["en"]


def test_only_numbers_can_fill_a_sentence():
    with pytest.raises(TypeError):
        render([("past_refusals", {"count": "a person's name"})])


def test_an_ordinary_repeat_order_shows_its_history():
    assert codes_for(PLAIN_ORDER) == [("good_history", {"count": 4})]


def test_a_prepaid_order_says_only_that_it_is_paid():
    assert codes(is_cod=False, address_quality=0.1, past_orders=0) == ["prepaid"]


def test_first_order():
    assert codes(past_orders=0) == ["first_order"]


def test_earlier_refusals_replace_good_history():
    assert codes_for({**PLAIN_ORDER, "past_refusals": 2}) == [("past_refusals", {"count": 2})]


@pytest.mark.parametrize(
    "changed, code",
    [
        ({"address_quality": 0.49}, "weak_address"),
        ({"seller_fault_rate": 0.12}, "seller_faults"),
        ({"amount_tk": 3000}, "high_amount"),
        ({"hour": 23}, "late_night"),
        ({"hour": 4}, "late_night"),
    ],
)
def test_each_warning_sign_is_named(changed, code):
    assert codes(**changed) == [code, "good_history"]


@pytest.mark.parametrize(
    "changed",
    [{"address_quality": 0.5}, {"seller_fault_rate": 0.11}, {"amount_tk": 2990}, {"hour": 22}, {"hour": 5}],
)
def test_just_inside_the_normal_range_is_not_a_warning(changed):
    assert codes(**changed) == ["good_history"]
