"""The words of the two-page executive summary. Every model figure is read from finance/out/model.json."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TITLE = "Cartly Order Trust Engine: Executive Summary"
NO_TEAM_NAME = "[TEAM NAME]"
WORDS = {3: "three", 5: "five"}


def load() -> tuple[dict, dict]:
    """(finance model, team)."""
    files = ("finance/out/model.json", "team.json")
    return tuple(json.loads((ROOT / name).read_text(encoding="utf-8")) for name in files)


def tk(amount: str) -> str:
    """Keeps "Tk" and its amount on one line."""
    return f"Tk\u00a0{amount}"


def team_line(team: dict) -> str:
    name = team["team_name"] or NO_TEAM_NAME
    members = [m["name"] + (f" ({m['role']})" if m.get("role") else "") for m in team["members"]]
    if not members:
        return f"Team {name}"
    listed = " and ".join([", ".join(members[:-1]), members[-1]] if len(members) > 1 else members)
    return f"Team {name}: {listed}"


def paragraphs(model: dict, team: dict) -> list[tuple[str, str]]:
    """(kind, text) in reading order; kind is title, team, heading or body."""
    facts, targets, base, budget = model["facts"], model["targets"], model["base"], model["budget"]
    inputs = {x["id"]: x["value"] for x in model["inputs"]}
    cases = {x["id"]: x for x in model["cases"]}
    bridge = {x["id"]: x for x in model["bridge"]}
    groups = {x["id"]: x for x in facts["groups"]}
    alternatives, checks, breaks = model["alternatives"], model["checks"], model["breaks"]

    floor = f"{targets['delivered'] / 1e6:g} million"
    cod_share_of_failures = inputs["cod_orders"] * inputs["cod_failure"] / inputs["failed"]
    hires = round(inputs["ml_engineers"] + inputs["data_scientists"])
    gates = len(budget["gates"])
    gain = facts["loss_exact"] - cases["base"]["loss"]
    no_engine = alternatives["fee_without_engine"]

    problem = (
        f"Cartly lost {tk(f'{facts['loss']:.2f}')} crore last year. One order in five fails, and "
        f"{cod_share_of_failures:.0%} of the failures are cash on delivery. A delivered order earns "
        f"{tk(f'{inputs['delivered_tk']:.0f}')} and a failed one costs {tk(f'{inputs['failed_cost_tk']:.0f}')}, so "
        f"orders pay their way only while under {facts['break_even_failure']:.2%} fail. Cash orders fail at "
        f"{inputs['cod_failure']:.0%}, so together they earn almost nothing. First-time orders fail "
        f"{inputs['first_time_failure']:.0%} and lose {tk(f'{-groups['first']['result_tk']:.1f}')} each "
        f"before marketing. Cartly cannot yet tell which of its {tk(f'{inputs['marketing']:g}')} crore marketing "
        f"brings customers back. Rescue alone would need about {round(facts['rescues_needed'], -3):,.0f} orders, "
        f"{facts['rescues_needed_share']:.0%} of all failures, to reach the {tk(f'{targets['loss']:g}')} crore target. "
        f"Nor can Cartly block risky customers: deliveries are only {facts['volume_headroom_today']:,.0f} above the "
        f"board's {floor} floor."
    )
    engine = (
        "Our one priority is an AI engine that asks of every order: will this customer accept the parcel, and order "
        "again? Before dispatch it picks the action worth most after its cost: ship, send a Bangla "
        f"message, check the address, call, or ask for a prepayment of up to {tk('100')}, never above 10% of the "
        "price, taken off the bill and always a choice. Before "
        "advertising it shows which spending brings customers who accept and return, so we assume "
        f"{inputs['marketing_cut']:.0%} of marketing can be cut. Order data reaches ad "
        "platforms only with consent, under the Personal Data Protection Act 2026. Nobody is permanently "
        "blocked, and staff can override the engine. September's call trial is not proof, "
        f"since agents chose whom to call; even at face value a {tk(f'{inputs['call_tk']:.0f}')} call returned "
        f"only {tk(f'{model['calls']['trial_value_tk']:.1f}')}. Cartly's 14 engineers integrate the engine, "
        f"{WORDS.get(hires, hires)} new hires build models, and from month 9 we check seller listings for wrong items."
    )
    fee = (
        f"Separately, we propose a {tk(f'{inputs['cod_fee_tk']:.0f}')} fee on cash orders, "
        f"shown before checkout, none on prepaid. It is {facts['fee_share_of_basket']:.1%} of an average "
        f"bill; we assume it drives off {inputs['fee_leave']:.0%} of cash orders. The fee is pricing, not AI, and "
        f"the plan needs it: without it the loss would be {tk(f'{bridge['fee']['loss_without']:.2f}')} crore. Nor is "
        "it enough: with the fee and ad cut but no engine, "
        f"the loss would be {tk(f'{no_engine['loss']:.2f}')} crore, with {no_engine['delivered'] / 1e6:.2f} million "
        "deliveries."
    )
    cost = (
        f"We estimate the plan needs about {tk(f'{budget['ask']:g}')} crore of the "
        f"{tk(f'{targets['budget']:g}')} crore budget, released at {WORDS.get(gates, gates)} gates: {tk(f'{budget['one_off_total']:.1f}')} crore one-off "
        f"and at most {tk(f'{budget['ramp_running']:.1f}')} crore of rollout running costs. From month 12 it "
        f"costs {tk(f'{base['running']:.2f}')} crore a year, counted in the loss below. The chief operating "
        "officer would own every gate and Finance would check every saving before money is released."
    )
    result = (
        f"On our assumptions the month-12 loss is {tk(f'{cases['base']['loss']:.2f}')} crore, about "
        f"{tk(f'{gain:.1f}')} crore below last year, with {cases['base']['delivered']:,} deliveries. All three "
        f"targets are met, thinly, with only {tk(f'{model['headroom']['loss']:.2f}')} crore and "
        f"{model['headroom']['delivered']:,} deliveries to spare. Actions "
        f"must stop {inputs['unreachable_rescued']:.0%} of unreachable, {inputs['refusals_prevented']:.0%} "
        f"of refused and {inputs['fakes_stopped']:.0%} of fake orders. One Indian tool seller publishes "
        "cuts of 12.6% to about 56% in returned cash orders, without control groups, in shops that could "
        f"refuse cash to risky buyers. We will not, so our {checks['dispatch_share_of_failures']:.0%} is a stretch. "
        "If effects are a quarter weaker, the loss is "
        f"{tk(f'{cases['effects_75']['loss']:.2f}')} crore and deliveries miss too. We assume sellers pay "
        f"{tk(f'{inputs['seller_charge_tk']:.0f}')} per proven fault; "
        f"without it the loss is {tk(f'{cases['no_seller_charge']['loss']:.2f}')} crore."
    )
    tests = (
        "We release money only as tests pass. First, the 20% of past cash orders scored riskiest must "
        "hold at least 40% of failures. Then a randomised trial of 70,000 cash orders, outside festival peaks, must show at least "
        f"{checks['points_needed'] * 100:.0f} fewer failures per 100, confirmed once live. A one-month fee test must "
        f"show the fee drives off no more than {breaks['fee_leave']['volume']:.1%} of cash orders. Advertising held "
        "back by district until month 9 must show the cut loses no more than "
        f"{breaks['first_time_lost']['volume']:.1%} of first-time orders, mostly people unlikely to return. We ask the board for "
        f"{tk(f'{budget['gates'][0]['total']:.2f}')} crore for data clean-up and the test on past orders."
    )
    return [("title", TITLE), ("team", team_line(team)),
            ("heading", "The problem"), ("body", problem),
            ("heading", "The plan"), ("body", engine), ("body", fee),
            ("heading", "The cost"), ("body", cost),
            ("heading", "The return"), ("body", result), ("body", tests)]
