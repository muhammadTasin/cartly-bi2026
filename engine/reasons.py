"""Fixed reason codes, each with one Bangla and one English sentence.

A sentence describes the order, never judges the person. The only thing filled
into it is a number. The codes come from plain rules on the order's own fields:
they say what stands out about the order, not how the model weighed it.
"""
from engine.config import (
    HIGH_AMOUNT_TK,
    LATE_NIGHT_FROM,
    LATE_NIGHT_UNTIL,
    SELLER_FAULTS_FROM,
    WEAK_ADDRESS_BELOW,
)

REASONS: dict[str, tuple[str, str]] = {
    "past_refusals": (
        "এই অ্যাকাউন্টের আগের অর্ডারগুলোর মধ্যে {count}টি দরজা থেকে ফেরত গেছে",
        "Earlier orders on this account sent back at the door: {count}",
    ),
    "weak_address": (
        "ঠিকানায় বাড়ি বা এলাকার তথ্য অসম্পূর্ণ",
        "The address is missing a house or area",
    ),
    "first_order": (
        "এই অ্যাকাউন্ট থেকে এটি প্রথম অর্ডার",
        "This is the first order from this account",
    ),
    "seller_faults": (
        "এই বিক্রেতার পার্সেলে ভুল বা নষ্ট পণ্য তুলনামূলক বেশি গেছে",
        "This seller has sent more wrong or damaged items than usual",
    ),
    "late_night": (
        "অর্ডারটি গভীর রাতে করা হয়েছে",
        "The order was placed late at night",
    ),
    "high_amount": (
        "অর্ডারের মোট মূল্য সাধারণ অর্ডারের চেয়ে অনেক বেশি",
        "The order value is well above a typical order",
    ),
    "good_history": (
        "এই অ্যাকাউন্টের আগের অর্ডার {count}টি, দরজা থেকে একটিও ফেরত যায়নি",
        "Earlier orders on this account: {count}, none sent back at the door",
    ),
    "prepaid": (
        "অর্ডারের টাকা আগেই পরিশোধ করা হয়েছে",
        "The order is already paid",
    ),
}

_BANGLA_DIGITS = str.maketrans("0123456789", "০১২৩৪৫৬৭৮৯")


def codes_for(order) -> list[tuple[str, dict]]:
    """The reason codes for one order (a row or a dict), strongest first. Never empty."""
    if not order["is_cod"]:
        return [("prepaid", {})]
    past_orders, past_refusals = int(order["past_orders"]), int(order["past_refusals"])
    codes: list[tuple[str, dict]] = []
    if past_refusals:
        codes.append(("past_refusals", {"count": past_refusals}))
    if order["address_quality"] < WEAK_ADDRESS_BELOW:
        codes.append(("weak_address", {}))
    if not past_orders:
        codes.append(("first_order", {}))
    if order["seller_fault_rate"] >= SELLER_FAULTS_FROM:
        codes.append(("seller_faults", {}))
    if order["hour"] >= LATE_NIGHT_FROM or order["hour"] < LATE_NIGHT_UNTIL:
        codes.append(("late_night", {}))
    if order["amount_tk"] >= HIGH_AMOUNT_TK:
        codes.append(("high_amount", {}))
    if past_orders and not past_refusals:
        codes.append(("good_history", {"count": past_orders}))
    return codes


def render(codes: list[tuple[str, dict]]) -> list[dict[str, str]]:
    """[{"code", "bn", "en"}] for each (code, values). KeyError if the code is unknown."""
    rendered = []
    for code, values in codes:
        bn, en = REASONS[code]
        if not all(isinstance(number, int) for number in values.values()):
            raise TypeError(f"reason {code!r} takes whole numbers only")
        in_bangla = {key: str(number).translate(_BANGLA_DIGITS) for key, number in values.items()}
        rendered.append({"code": code, "bn": bn.format(**in_bangla), "en": en.format(**values)})
    return rendered
