# Cartly Order Trust Engine Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan task by task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Produce the two scored files (pitch deck PDF, two-page executive summary), an Excel model and a small demo for BEYOND INTELLIGENCE 2026 by 24 December 2026, 11:59 PM Bangladesh time.

**Architecture:** One Python finance model writes one JSON file. The deck, summary, workbook check and demo all read that file, so a changed assumption is changed once. The deck is HTML printed to PDF by Chromium; the summary is a generated docx; the demo is a static React site over synthetic data from a separate Python engine.

**Tech Stack:** Python 3.13 (openpyxl, python-docx, numpy, pandas, scikit-learn, pypdf, pytest), Node 22 with the globally installed Playwright 1.63, LibreOffice 24.2, React 18 + Vite 5 + Tailwind 3 + Radix.

**Spec:** `docs/superpowers/specs/2026-12-22-cartly-trust-engine-design.md`

**For the coordinator:** each engineer sees only their task and the spec, so paste *Global Constraints*, *Shared contract*, *Shared visual system* and *Spec findings* into every brief.

## Global Constraints

**Content**
- Case facts come from `docs/case/BI2026-Official-Business-Case.pdf` (`pdftotext -layout`). Never change a case figure.
- A number that exists in `finance/out/model.json` is read from it, never typed.
- Every assumed number is marked where it is used: amber "A" tag (deck), "our assumption" (summary), amber cell (workbook).
- Synthetic results are never quoted in the deck or summary. Every demo screen and data file says "Synthetic data".
- Plain words, short sentences. No emojis, no em dashes, no slogans.
- Region and customer type are two cuts of the same orders: never multiply or add them.
- The AI engine is the single priority. The Tk 20 cash fee is pricing, not AI: say so wherever it appears, and never imply the engine alone reaches the target. Without the fee the loss is 28.62.
- Two different volume margins, never mixed up: *today* deliveries are 1,760 above the floor; *the plan* ends 4,143 above it.

**Code and reuse**
- Audit before building: look for an existing piece in SalesBondhu first, and say in your report what you reused or why not.
- Never edit `/home/user/salesbondhu-mobile-web` or `/home/user/salesbondhu-mobile`. Never copy client names (Aqua, Elite), logos, real people, client data, URLs, env files, GPS/SOS/duty features or Git history.
- Test-driven development (superpowers:test-driven-development) for finance, workbook, engine and web logic. Deck and summary use compliance and render checks instead.
- No Flutter, Android or iOS work.

**Git**
- No work on `main`. `feature/cartly-submission` exists and holds the spec and this plan. Each task gets its own worktree and branch from the feature branch: `git worktree add ../cartly-wt/<n> -b task/<n>-<name> feature/cartly-submission`.
- Touch only files your task owns. The root `.gitignore` belongs to the coordinator. Commit locally as the already configured git author, with **no** AI attribution lines (owner's rule). Engineers do not push.
- After review, the coordinator merges the task branch into the feature branch and offers the whole as a **draft** pull request, with no AI attribution in its text. AI use is disclosed on slide 12 and in the README.

**Environment**
- `python3 -m pip install -r requirements.txt` (task 6 may start first: `python3 -m pip install scikit-learn pandas`). Node scripts that need Playwright run with `NODE_PATH=$(npm root -g)`; browsers are in `/opt/pw-browsers`, never download one.
- Temporary renders go in the session scratchpad, not the repo.

## Waves, dependencies and file ownership

Tasks in one wave run in parallel; a wave starts when the tasks it depends on are reviewed and merged.

| Wave | Task | Depends on | Owns |
|---|---|---|---|
| A | 1 Finance model | nothing | `finance/`, `requirements.txt`, `team.json` |
| A | 6 Synthetic data, model, policy | nothing | `engine/` |
| B | 2 Workbook | 1 | `workbook/`, `submission/Cartly-Financial-Model.xlsx` |
| B | 3 Deck system + slides 1, 2, 8 | 1 | `deck/` |
| B | 5 Executive summary | 1 | `summary/`, `submission/Cartly-Executive-Summary.*` |
| C | 4 Other nine slides | 3 | `deck/`, `submission/Cartly-Pitch-Deck.pdf` |
| C | 7 Web demo | 1, 6 | `web/` |
| D | 8 Final check + README | 2, 4, 5 (7 if built) | `scripts/`, `README.md` |

Tasks 1, 3, 4 and 5 produce what is scored, so they get reviewers first. **Cut line:** if tasks 4 and 5 are not reviewed by the end of 23 December, stop 6 and 7; task 8 then runs without them and slide 12 drops its demo row.

**Reviews.** Every task: a code review (superpowers:requesting-code-review) before merge. Tasks 4, 6 and 7: a separate Bangla language review of every Bangla string, in the rendered image. Tasks 6 and 7: a leak check for client names, secrets, URLs and personal data. Task 3: the coordinator looks at the three images before task 4 starts.

## Shared contract

`python3 -m finance.model` writes `finance/out/model.json` (committed). Money is in Tk crore unless the key ends in `_tk`. Losses are positive.

```jsonc
{
  "facts": { "loss": 33.98, "loss_exact": 33.984, "delivered": 1901760, "failed": 498240, "orders": 2400000, "cod_orders": 1968000,
    "break_even_failure": 0.2395, "rescued_tk": 263, "stopped_tk": 200, "gap": 7.98, "rescues_needed": 303422, "rescues_needed_share": 0.609,
    "volume_headroom_today": 1760, "marketing_per_order_tk": 58.3, "contribution_per_order_tk": 8.4, "fixed_per_order_tk": 91.7,
    "marketing_per_first_order_tk": 166.7, "repeats_to_pay_back": 9.7, "repeats_per_customer": 1.42,
    "cod_with_fee_tk": 15.1, "break_even_with_fee": 0.293, "fee_share_of_basket": 0.013, "payment_tk": 20, "cash_payment_tk": 19, "cod_result_at_cash_cost_tk": 0.6,
    "groups": [ {"id": "cod", "label": "Cash on delivery", "cut": "payment", "share": 0.82, "failure": 0.24, "result_tk": -0.12} /* prepaid, dhaka, chattogram, other, first, repeat, all */ ] },
  "targets": { "loss": 26.0, "delivered": 1900000, "budget": 6.0 },
  "inputs": [ {"id": "cod_fee_tk", "label": "Cash fee per delivered COD order", "value": 20, "unit": "Tk", "kind": "assumption"} /* or "case" */ ],
  "cases": [ {"id": "base", "label": "Base", "loss": 25.6866, "delivered": 1904143, "meets_loss": true, "meets_volume": true} ],
  // ids in order: base, effects_75, effects_50, reorder_average, fee_loses_4, cut_loses_10, no_seller_charge, no_fee, no_ad_cut
  "base": { "rescued": 82584, "stopped": 44831, "ship_failure": 0.1532, "contribution": 5.11, "fee_income": 3.00, "seller_recovery": 0.35, "running": 1.64,
    "first_lost": 50400, "repeat_lost": 17892, "fee_leavers": 38240, "contribution_per_order_tk": 22.3, "contribution_with_fee_per_order_tk": 35.3,
    "running_per_order_tk": 7.2, "running_per_order_double_tk": 5.1, "runway_months_now": 17.0, "runway_months_after": 22.4 },
  "headroom": { "loss": 0.31, "delivered": 4143 },
  "bridge": [ {"id": "today", "label": "Last year", "value": 33.98, "kind": "level"},
    {"id": "dispatch", "label": "Actions before dispatch", "value": -2.45, "kind": "step", "lever": "engine", "loss_without": 28.23} ],
  // then ads -3.52 (lever engine, loss_without 29.01), fee -3.00 (pricing, 28.62), sellers -0.97 (seller, 26.70), running +1.64 (cost, null), level month12 25.69
  "running_costs": [ {"id": "team", "label": "...", "value": 0.66} /* messages 0.23, calls 0.29, address 0.16, cloud 0.30 */ ],
  "budget": { "one_off": [ {"id": "data", "label": "...", "value": 0.60} ], "one_off_total": 2.00, "ramp_running": 1.50, "ask": 3.50,
    "gates": [ {"id": "g0", "months": "0-2", "one_off": 0.60, "running": 0.20, "total": 0.80} ] },
  "breaks": { // the value at which each target is first missed, everything else at base
    "effect_shortfall": {"volume": 0.050, "loss": 0.102}, "fee_leave": {"volume": 0.0227, "loss": 0.077}, "first_time_lost": {"volume": 0.0647, "loss": 0.165},
    "repeats_per_lost": {"volume": 0.45, "loss": 1.81}, "good_orders_lost": {"volume": 4143, "loss": 39811}, "switch_to_prepaid": {"loss": 0.105} },
  "calls": { "trial_value_tk": 10.5, "break_even_points": 0.057, "break_even_risk_1": 0.257, "break_even_risk_1_3": 0.334, "share_of_cod_called": 0.080 },
  "alternatives": { "call_everyone": {"value_tk": 14.0, "cost_tk": 15.0}, "prepaid_only_max_leavers": 0.192,
    "block_top20": {"good_orders_lost": 204672, "delivered": 1697088}, "chatbot_max_saving": 2.28,
    "fee_without_engine": {"loss": 27.60, "delivered": 1821559}, "bigger_cut_no_fee": {"loss": 26.62, "delivered": 1880672} },
  "checks": { "no_effect_on_prepaid": {"loss": 25.82, "delivered": 1900995}, "dispatch_share_of_failures": 0.22, "dispatch_points": 0.053, "points_needed": 0.050,
    "extra_delivery_points": 0.030, "switch_pays_points": 0.063 }
}
```

Values above are rounded for reading; the file stores four decimals. `team.json` is `{"team_name": null, "members": []}` until the owner fills it. Deck and summary print a red `[TEAM NAME]` while it is null, and task 8 fails on it.

## Shared visual system

Deck and demo use the same tokens, so parallel engineers match. Settled with frontend-design (deck distinctiveness) and ui-ux-pro-max (accessibility, chart choice, dashboard UX). From ui-ux-pro-max we took the app shell with sidebar, filters, KPI strip, table and detail panel; a blue primary; waterfall and threshold charts with signed values. We did not take Fira (no Bangla letters) or amber as an action colour: here amber means only "our assumption" or "needs a person to look".

**Idea: the consignment note.** Cartly's problem is a parcel that comes back, so the design borrows from the paper that travels with one. Two things carry it, everything else stays quiet: rubber stamps for the two outcomes, and a tracking line whose eight stops are the eight mandate topics. No gradients, shadows, stock photos, icon grids, rows of identical rounded cards, all-caps labels, or coloured single words in headlines.

| Token | Light | Dark (demo only) | Use |
|---|---|---|---|
| ink / fg | `#17223B` | `#E9EDF7` | text; the light value is also the sidebar in both modes |
| muted, subtle | `#46536F`, `#5F6B87` | `#B4BFD8`, `#93A0BE` | secondary text |
| canvas, surface, sunk | `#F5F7FC`, `#FFFFFF`, `#EEF2FA` | `#0E1424`, `#172036`, `#1F2A45` | backgrounds (deck slides are white) |
| line, line-strong | `#D6DEF0`, `#B9C6E3` | `#2E3A5A`, `#465680` | rules and fields |
| carbon (primary), hover, tint | `#2F5BD0`, `#2549AB`, `#E8EEFA` | `#8FAEF5`, `#A9C1F8`, `#22315A` | structure, actions, current stop; text on it `#FFFFFF` / `#0E1424` |
| delivered: mark, text, tint, edge | `#0E8A60`, `#0A6B4A`, `#E2F4EC`, `#7CC7A8` | `#2FA77B`, `#6FD3A8`, `#143A2E`, `#2C7A5C` | delivered, target met |
| returned: mark, text, tint, edge | `#D23B24`, `#A82B17`, `#FCE9E5`, `#EFA497` | `#E4604A`, `#F59A8A`, `#481B14`, `#99402F` | failed, target missed |
| tape: fill, text, tint | `#F2B705`, `#7A5200`, `#FFF3CF` | `#F2B705`, `#F6C95A`, `#3E2F0B` | assumption tag (ink on fill), needs review |
| chart neutral mark | `#2F5BD0` | `#6C8FEF` | single-series and level marks, engine steps of the bridge |
| chart other step | `#5F6B87` | `#93A0BE` | pricing and seller steps of the bridge, always with the word "pricing" or "sellers" |

Every text pair above measures at least 4.5:1. The three marks pass the dataviz validator in light mode including colour-blind separation; in dark mode red and green are close for some readers, so in both modes a sign, word or icon always goes with the colour. Use the "text" values for words, never the "mark" values.

**Type.** Archivo Narrow 700 for headlines and large numbers, Archivo 400 and 600 for everything else, Anek Bangla 500 for Bangla (the face SalesBondhu already uses), sentence case throughout. From `@fontsource/archivo-narrow`, `@fontsource/archivo`, `@fontsource/anek-bangla`: static files only. Give Anek `unicode-range: U+0964-0965, U+0980-09FF, U+200C-200D` and use only the weights loaded, or the browser fakes one. The Latin files have no arrows and no "at least" sign: draw arrows in SVG, write "at least". Numbers use `font-variant-numeric: tabular-nums` in tables.

| | Deck (px on a 1280 x 720 slide) | Demo |
|---|---|---|
| Headline | 42 / 1.12; cover 76 / 1.02 | 30 |
| Large number | 34 | 30 |
| Body | 19 / 1.45, never under 18 | 16 / 1.5 |
| Tables | at least 16 | 14 |
| Source, tag, stop label | 13 | 13 |

Spacing in steps of 4. Corners: 3 px tags, 8 px controls and stamps, square ruled fields in the deck. Motion (demo only) 150 to 250 ms, only to show what a click changed, none under reduced motion.

## Spec findings

The first review led the owner to change the strategy on 22 December. This is where each finding stands now. Items under "Open" are real weaknesses: slides 9 and 10 state the main ones, and nothing in any file may contradict them.

**Settled**
- Scope mismatch: the two messages now go to all orders and are paid for. Even if nothing works on prepaid orders, the plan ends at 25.82 and 1,900,995 deliveries, meeting both targets.
- Lost customers and reorders: the ad cut is smaller and the model now charges 0.355 repeat orders per lost customer.
- Stop rules: now set by what the plan needs (at least 5 fewer failures per 100 orders), not by what a test can detect.
- Call threshold: 25.7% for one attempt, 33.4% at the planned 1.3 attempts. Say both. The engine config uses one attempt.
- Ad holdout: first reading at six weeks, held to month 9.
- Eid: the tests start after the first Eid and the launch follows the second.
- Rounding onto a target: targets are always tested on the unrounded value.

**Open**
- **Effects are ambitious.** The base prevents 22% of all failures before dispatch, equal to the trial's face value for called orders only (22.2%), while we call 8% of cash orders. A rough simulation of the engine's own settings gives 3.0 to 3.8 fewer failures per 100 with one action per order, and 3.7 to 4.6 with the message added to every other action. The plan needs 5. Do not claim the demo or the engine confirms the financial model.
- **Deliveries are the tight target:** 4,143 to spare. Effects 5.0% weaker, 2.3% of cash orders leaving, 6.5% of first-time orders lost, 0.45 repeat orders per lost customer, or 4,143 good orders put off by checks: any one breaks it.
- **The fee test cannot separate 2.0% from 2.3%** in one month; it reads to about half a point. It can rule out a large loss.
- **A trial group of 8,000 reads an effect to about 1.3 points either way,** so a result just above 5 is a reason to go on, not proof. The live stage in months 4 to 6 must confirm it.
- **The fee works against its own nudge.** Income assumes nobody switches to prepaid. Above 10.5% switching with no fall in failures, the loss target is missed. A switch pays when that customer fails about 6 points less.
- **Seller checks carry Tk 0.97 crore and start last** (months 9 to 12). Without them: 26.70 and 1,880,548 deliveries. The Tk 100 charge alone: 26.04 without it. The charge is policy, not AI.
- **Budget:** the split by gate is ours, and no money was added for the fee; it is covered by the app and trial lines.

## Review Focus

1. The owner opens the docx in Word, which fits 25 lines a page where LibreOffice fits 26: the text must still end on page 2 (task 5, page-2 line limit).
2. Someone changes an assumption and rebuilds only one document: the final check names every file still showing the old number (task 8, cross-document check).
3. A result that rounds onto a target, such as 26.004 or 1,899,999.6, must show as a miss (task 1, unrounded-target test).
4. A character missing from the deck fonts (Bangla danda, arrows) must fail the build, not fall back to another typeface (task 3, font allow-list).
5. A demo user turns every action off, or opens a prepaid order: the app shows "Ship" with a reason, never an empty cell or an error (task 6 and 7 policy tests).

---

### Task 1: Finance model and JSON (wave A)

**Files:** Create `finance/__init__.py`, `finance/model.py`, `finance/tests/test_model.py`, `finance/out/model.json`, `requirements.txt`, `team.json`. Do not touch the root `.gitignore`.

**Interfaces (produces):**
- `@dataclass(frozen=True) class Inputs`: every input below as a field, with its base value as the default
- `@dataclass(frozen=True) class Result: loss, delivered, failed, rescued, rescued_wrong, stopped, contribution, fee_income, seller_recovery, running, first_lost, repeat_lost, fee_leavers, orders, ship_failure`
- `run(i: Inputs = Inputs()) -> Result` (loss positive, Tk crore); `CASES: list[tuple[str, str, Inputs]]` (id, label, inputs) in the contract's order
- `targets_met(loss: float, delivered: float) -> tuple[bool, bool]` on unrounded values
- `build() -> dict` (the contract); `python3 -m finance.model` writes it and prints the case table

**Inputs.** Case: orders 2,400,000; failed 498,240; COD orders 1,968,000 failing 0.24; prepaid 432,000 failing 0.06; first-time orders 840,000 failing 0.28; repeat orders failing 0.17; delivered +63, failed -200; marketing 14.0; salaries and overheads 22.0; reasons refused 0.35, unreachable 0.30, wrong 0.20, fake 0.15.
Assumptions: `marketing_cut=0.25, first_time_lost=0.06, repeats_per_lost=0.355, cod_fee_tk=20, fee_leave=0.02, unreachable_rescued=0.30, refusals_prevented=0.20, refusals_delivered_share=0.5, wrong_prevented=0.25, fakes_stopped=0.40, seller_charge_share=0.5, seller_charge_tk=100, messages_per_order=2, message_tk=0.5, call_orders=150000, call_attempts=1.3, call_tk=15, address_checks=400000, address_tk=4, ml_engineers=2, data_scientists=1, cloud=0.30`. Salaries: Tk 2 and 1.5 lakh a month (case).
Neutral extras: `effect_multiplier=1.0, good_orders_lost=0, switch_to_prepaid=0.0, effects_on_prepaid=True`.

**Calculation order** (reference model: `/home/user/cartly-bi2026/.superpowers/sdd/2026-12-22-cartly-trust-engine/fin3.py`, read only):
1. Ad cut: `first = 840000 * first_time_lost`, `again = first * repeats_per_lost`. Orders fall by both; failures by 28% of the first and 17% of the second. COD orders fall by 82% of both.
2. Fee: `leavers = COD orders * fee_leave` go, taking 24% failures with them.
3. Remaining failures `F` split by reason. `effect_multiplier` scales the four prevention rates. Rescued = unreachable part + half of refusals prevented + wrong items prevented. Stopped = other half of refusals + fakes. If `effects_on_prepaid` is False, the unreachable, refused and fake parts use `F - (432000 - (first + again) * 0.18) * 0.06`.
4. `good_orders_lost` leaves deliveries only. Fee income = deliveries x COD share of last year's deliveries (1,495,680 / 1,901,760) x Tk 20 x (1 - `switch_to_prepaid`). Seller recovery = remaining wrong items x 50% x Tk 100.
5. Running = team + messages on all remaining orders + calls + address checks + cloud.

**Bridge steps** (contributions, exact, adding up to the change in loss): `dispatch` = rescued unreachable and refused orders x 263 + stopped x 200; `ads` = Tk 3.5 crore + 10.64 x first - 18.29 x again; `fee` = fee income + 0.12 x leavers; `sellers` = wrong items rescued x 263 + seller recovery; `running`. `loss_without` reruns the model with that lever's own inputs at zero: dispatch (unreachable, refusals, fakes), ads (cut and first-time lost), fee (fee and leavers), sellers (wrong items and charge); running costs stay.

**Budget by gate (assumption), Tk crore:**

| Item | 0-2 | 2-4 | 4-6 | 6-9 | 9-12 |
|---|---|---|---|---|---|
| Data clean-up and integration 0.60 | 0.40 | 0.20 | | | |
| Labelled Bangla address and listing data 0.20 | 0.10 | 0.10 | | | |
| Seller tool 0.25 | | | | 0.10 | 0.15 |
| App, WhatsApp and fee display 0.20 | 0.05 | 0.15 | | | |
| Trials 0.20 | | 0.20 | | | |
| Training 0.10 | | | 0.05 | 0.05 | |
| Privacy and security review 0.10 | 0.05 | 0.05 | | | |
| Contingency 0.35 | | | 0.10 | 0.10 | 0.15 |
| Running costs, at most 1.50 | 0.20 | 0.25 | 0.25 | 0.40 | 0.40 |
| **Gate total 3.50** | **0.80** | **0.95** | **0.40** | **0.65** | **0.70** |

- [ ] **Step 1: Write the failing tests**

```python
import json, pytest
from finance.model import Inputs, run, CASES, build, targets_met

PINS = {"base": (25.687, 1_904_143, True, True), "effects_75": (26.457, 1_883_497, False, False), "effects_50": (27.227, 1_862_851, False, False),
        "reorder_average": (25.916, 1_858_701, True, False), "fee_loses_4": (25.797, 1_873_475, True, False), "cut_loses_10": (25.806, 1_868_649, True, False),
        "no_seller_charge": (26.041, 1_904_143, False, True), "no_fee": (28.619, 1_934_812, False, True), "no_ad_cut": (29.008, 1_957_385, False, True)}

@pytest.mark.parametrize("cid,label,inputs", CASES)
def test_cases_match_reference(cid, label, inputs):
    r = run(inputs); loss, delivered, ok_loss, ok_volume = PINS[cid]
    assert r.loss == pytest.approx(loss, abs=0.002) and r.delivered == pytest.approx(delivered, abs=1)
    assert targets_met(r.loss, r.delivered) == (ok_loss, ok_volume)

def test_case_order_and_every_stress_case_misses_something():
    cases = build()["cases"]
    assert [c["id"] for c in cases] == list(PINS)
    assert all(not (c["meets_loss"] and c["meets_volume"]) for c in cases[1:])

def test_base_detail():
    r = run()
    assert r.running == pytest.approx(1.642, abs=0.001) and r.fee_income == pytest.approx(2.995, abs=0.001)
    assert r.contribution == pytest.approx(5.106, abs=0.001) and r.seller_recovery == pytest.approx(0.354, abs=0.001)
    assert r.ship_failure == pytest.approx(0.1532, abs=0.0001)
    assert [round(x) for x in (r.rescued, r.stopped, r.first_lost, r.repeat_lost, r.fee_leavers)] == [82_584, 44_831, 50_400, 17_892, 38_240]

def test_a_miss_that_rounds_to_the_target_is_still_a_miss():
    assert targets_met(26.004, 1_899_999.6) == (False, False) and targets_met(26.0, 1_900_000) == (True, True)

def test_doing_nothing_reproduces_last_year():
    r = run(Inputs(marketing_cut=0, first_time_lost=0, cod_fee_tk=0, fee_leave=0, effect_multiplier=0, seller_charge_share=0, messages_per_order=0,
                   call_orders=0, address_checks=0, ml_engineers=0, data_scientists=0, cloud=0))
    assert r.loss == pytest.approx(33.984, abs=0.001) and r.delivered == 1_901_760

def test_plan_holds_if_nothing_works_on_prepaid_orders():
    r = run(Inputs(effects_on_prepaid=False))
    assert r.loss == pytest.approx(25.822, abs=0.002) and r.delivered == pytest.approx(1_900_995, abs=1)

def test_break_points():
    want = {("effect_shortfall", "volume"): (.0502, .0005), ("effect_shortfall", "loss"): (.1017, .0005), ("fee_leave", "volume"): (.0227, .0002),
            ("fee_leave", "loss"): (.0767, .0005), ("first_time_lost", "volume"): (.0647, .0003), ("first_time_lost", "loss"): (.1653, .001),
            ("repeats_per_lost", "volume"): (.452, .002), ("repeats_per_lost", "loss"): (1.812, .01), ("good_orders_lost", "volume"): (4143, 1),
            ("good_orders_lost", "loss"): (39_811, 5), ("switch_to_prepaid", "loss"): (.1046, .001)}
    b = build()["breaks"]
    for (k, t), (value, tol) in want.items(): assert b[k][t] == pytest.approx(value, abs=tol), (k, t)

def test_result_per_order():
    f = build()["facts"]; g = {x["id"]: x["result_tk"] for x in f["groups"]}
    assert g.pop("cod") == pytest.approx(-0.12, abs=0.001) and f["cod_with_fee_tk"] == pytest.approx(15.08, abs=0.01)
    assert f["break_even_with_fee"] == pytest.approx(83 / 283, abs=0.0001)
    assert {k: round(v, 1) for k, v in g.items()} == {"prepaid": 47.2, "repeat": 18.3, "first": -10.6, "dhaka": 20.9, "chattogram": 7.8, "other": -5.4, "all": 8.4}

def test_bridge_adds_up_and_every_lever_is_needed():
    steps = {x["id"]: x for x in build()["bridge"]}
    want = {"dispatch": (-2.448, 28.227), "ads": (-3.521, 29.008), "fee": (-2.996, 28.619), "sellers": (-0.974, 26.698)}
    for k, (value, without) in want.items():
        assert steps[k]["value"] == pytest.approx(value, abs=0.002) and steps[k]["loss_without"] == pytest.approx(without, abs=0.002)
    total = sum(x["value"] for x in steps.values() if x["kind"] == "step")
    assert steps["today"]["value"] + total == pytest.approx(steps["month12"]["value"], abs=0.001)
    assert steps["fee"]["lever"] == "pricing"

def test_budget_adds_up():
    b = build()["budget"]
    assert sum(x["value"] for x in b["one_off"]) == pytest.approx(2.0) and sum(g["total"] for g in b["gates"]) == pytest.approx(3.5)

def test_alternatives():
    a = build()["alternatives"]
    assert a["prepaid_only_max_leavers"] == pytest.approx(0.192, abs=0.001) and a["chatbot_max_saving"] == pytest.approx(2.28, abs=0.01)
    assert (a["block_top20"]["good_orders_lost"], a["block_top20"]["delivered"]) == (204_672, 1_697_088)
    assert a["fee_without_engine"]["loss"] == pytest.approx(27.60, abs=0.005) and a["fee_without_engine"]["delivered"] == pytest.approx(1_821_559, abs=1)
    assert a["bigger_cut_no_fee"]["loss"] == pytest.approx(26.616, abs=0.002) and a["bigger_cut_no_fee"]["delivered"] == pytest.approx(1_880_672, abs=1)

def test_committed_json_is_current():
    assert json.load(open("finance/out/model.json")) == json.loads(json.dumps(build()))
```

- [ ] **Step 2:** `python3 -m pytest finance -q`. Expected: import error for `finance.model`.
- [ ] **Step 3:** Implement `finance/model.py`. Break points use bisection on `run`. `reorder_average` uses 1.42 repeat orders. Alternatives: `call_everyone` = 0.24 x 4/18 x 263 against 15; `prepaid_only_max_leavers` = 1 - (1,900,000 - 406,080) / (1,968,000 x 0.94); `block_top20` = last year with the riskiest 20% of COD orders removed, that group holding 40% of COD failures; `chatbot_max_saving` = Tk 12 x delivered; `fee_without_engine` = the plan's ad cut and fee with no engine, losing the same buyers the plan assumes (6% of first-time orders, 0.355 repeats each), with no failure effects, seller charge or running costs; `bigger_cut_no_fee` = base with a 40% ad cut losing 12% of first-time orders and no fee. In `facts`, `gap` and `rescues_needed` start from the published 33.98, not the unrounded loss: (33.98 - 26) crore / 263 = 303,422. JSON floats rounded to 4 decimals.
- [ ] **Step 4:** Write `requirements.txt` (openpyxl, python-docx, numpy, pandas, scikit-learn, pypdf, pillow, pytest) and `team.json`.
- [ ] **Step 5:** `python3 -m finance.model && python3 -m pytest finance -q`. Expected: all pass, and the printed table matches the spec's.
- [ ] **Step 6:** Commit `add finance model with pinned cases`.

---

### Task 2: Excel workbook with live formulas (wave B)

**Files:** Create `workbook/build_workbook.py`, `workbook/test_workbook.py`, `submission/Cartly-Financial-Model.xlsx`.

**Interfaces (consumes):** `finance/out/model.json`; `finance.model.Inputs` and `CASES` for input values only.

**Sheets**
1. `Read me`: purpose, colour key (white case figure, amber `#FFF3CF` our assumption, grey formula), the three board targets, "Tk crore unless stated", and "The cash fee is pricing, not AI. Without it the plan misses the loss target."
2. `Inputs`: every input once: label, value, unit, kind, and the case section it comes from. Below, a scenario block with one column per case (the nine ids, then `What if`) for: effect multiplier, ad cut, first-time orders lost, repeat orders per lost customer, cash fee, COD orders lost to the fee, seller charge share, wrong items prevented, good orders lost, share switching to prepaid. `What if` is titled "What if everything goes a little worse" and preset to effects 10% weaker, fee drives off 3%, ad cut loses 8%.
3. `Cases`: the same ten columns; every row a formula following Task 1's calculation order, ending in loss, delivered, meets loss target, meets volume target (`IF` on unrounded values), and room left on each.
4. `Bridge`: the five steps of `model.json` by formula from the base column, each labelled engine, pricing, seller or cost. 5. `Budget`: one-off items by gate, running costs, totals, unspent part of Tk 6 crore.
6. `Break points`: the plan value beside the value at which each target is missed. These come from Python and are labelled so.
7. `Checks`: each result beside the Python value (pasted, labelled so), the difference, and OK or CHECK.

- [ ] **Step 1: Write the failing tests** in `workbook/test_workbook.py`:
  - `test_no_hardcoded_results`: every number in `Cases`, `Bridge` and the `Budget` totals is a formula, and those formulas contain no literal except 0, 1 and 10000000.
  - `test_libreoffice_agrees_with_python`: convert a copy with `soffice --headless --convert-to xlsx --outdir <tmp>`, load with `data_only=True`; the nine cases match `model.json` within 0.001 crore and 1 order; `What if` gives 26.10 and 1,863,131; every `Checks` row is OK.
  - `test_recalculates_after_a_change`: set the base column's fee and fee leavers to 0, convert, expect 28.62 and 1,934,812.
  - `test_submitted_file_has_cached_values`: `data_only=True` on the submitted file gives numbers, not `None` (previewers show blanks otherwise), and no cell holds an error.
- [ ] **Step 2:** Run, see them fail. **Step 3:** Build with openpyxl into a temp file, then save LibreOffice's recalculated version as the submitted file. Column widths, frozen panes, formats `#,##0`, `0.00`, `0.0%`, one page wide in print.
- [ ] **Step 4:** Tests pass. **Step 5: Look at it.** Convert to PDF, `pdftoppm -r 70 -png`, open every page image: no `###`, no cut labels, amber only on assumptions.
- [ ] **Step 6:** Commit `add financial workbook with live formulas`.

---

### Task 3: Deck system and proof slides 1, 2 and 8 (wave B)

**Required reading before any design decision:** `/mnt/skills/public/frontend-design/SKILL.md` (governs the deck's distinctiveness), `/root/.claude/skills/ui-ux-pro-max/SKILL.md` (governs contrast and chart choice; search with `python3 -I /root/.claude/skills/ui-ux-pro-max/scripts/search.py "<2-5 terms>" --domain chart`). Do not copy either into the repo. The tokens in *Shared visual system* are decided.

**Files:** Create `deck/theme.css`, `deck/lib.cjs`, `deck/charts.cjs`, `deck/slides/01.cjs`, `02.cjs`, `08.cjs`, `deck/build.cjs`, `deck/check.cjs`, `deck/fonts/` (woff2 files and OFL licences).

**Interfaces (produces, used by task 4):**
- each `deck/slides/NN.cjs` exports `(m, team) => ({ topic: 0..8 | 'ai', headline: string, body: string, source: string })`; `m` is `model.json`; topic 0 is the cover
- `lib.cjs`: `crore(n)` "Tk 25.69 crore", `tk(n)` "Tk 263" with a true minus sign, `count(n)` "1,904,143", `pct(n, dp)`, `A(text)` (value plus amber tag), `stamp('delivered'|'returned', text)`, `frame(slide, n, total)`, `table(rows, opts)`, `esc`
- `charts.cjs`: `breakEvenDots(groups, line)`, `bridge(steps, target)`
- `NODE_PATH=$(npm root -g) node deck/build.cjs out.pdf`; `NODE_PATH=$(npm root -g) node deck/check.cjs out.pdf`

**Frame:** section 1280 x 720 px (prints 960 x 540 pt), 64 px side margins, left aligned. Top: the tracking line with eight stops in mandate order, the current one filled, with the topic's exact name beneath it; slide 12 shows all eight filled. There is no other label above the headline. Then headline (at most two lines, `text-wrap: balance`), content, and at the foot the source line with the slide number at the right. A proof of slide 1 with these tokens was rendered during planning and reads well (`/tmp/claude-0/s/102042854696/scratchpad/t/cov.html`): text and target table on the left 63%, the two stamps on a carbon-tint panel on the right. Its target fields wrapped badly; keep each value on one line.

**Slide 1, cover.** Topic 0, no tracking line.
- Line: "To the board of Cartly Ltd. from" team name and members.
- Headline: "Stop paying for parcels that come back"
- Sentence: "Cartly Order Trust Engine: one prediction for every order. Will this customer accept the parcel, and come back? Beside it, a price change, not AI: a Tk 20 fee on cash orders."
- Three ruled fields: "Loss, at most Tk 26 crore": 25.69 crore (A). "Deliveries, at least 1.9 million": 1,904,143 (A). "Budget, at most Tk 6 crore": 3.5 crore (A). Under them: "All three are met, with only Tk 0.31 crore and 4,143 deliveries to spare. Slide 9 shows what breaks it. A = our assumption."
- Visual: two large rotated stamps, "Delivered, Cartly earns Tk 63" and "Returned, Cartly loses Tk 200".

**Slide 2, topic 1.**
- Headline: "Cash on delivery sits exactly on the line where orders stop paying"
- Chart: dot plot of share failed, axis 0% to 30%, three blocks (payment, region, customer type), vertical line at 23.95% labelled "Break-even". Direct labels with share failed and result per order: COD 24%, Tk -0.12; prepaid 6%, +47.2; Dhaka 16%, +20.9; Chattogram 21%, +7.8; other districts 26%, -5.4; first-time 28%, -10.6; repeat 17%, +18.3.
- Side: "A delivery earns Tk 63 and a failure costs Tk 200, so orders pay only while fewer than 63 in 263 fail." "Turning a failure into a delivery is worth Tk 263. Stopping a doomed parcel is worth Tk 200." "Together, 1,968,000 cash orders earn nothing."
- Note: "Region and customer type divide the same orders in two ways, so we never combine them."
- Source: "Case sections 2 and 3. Result per order is our calculation."

**Slide 8, topic 6.**
- Headline: "Tk 3.5 crore brings the loss to Tk 25.69 crore, just under the target"
- Chart (left 60%): waterfall from `m.bridge`, 33.98 to 25.69, all steps (A): actions before dispatch -2.45, "engine"; ad cut chosen by the engine -3.52, "engine"; Tk 20 cash fee -3.00, "pricing, not AI"; seller checks and Tk 100 charge -0.97, "sellers"; running costs +1.64. Axis 23 to 35 (the running total falls to 24.04 before running costs), so the two totals are level lines, not bars; steps are floating bars with signed values. Engine steps in carbon, the others in the "other step" colour, each with its word. Dashed target line at 26.00.
- Beside the chart, one line: "Take away any one of the four levers and the loss target is missed."
- Right, budget table: data clean-up and integration 0.60; labelled Bangla data 0.20; seller tool 0.25; app, WhatsApp and fee display 0.20; trials 0.20; training 0.10; privacy and security review 0.10; contingency 0.35; one-off 2.00; running costs while phasing in, at most 1.50; request 3.50; unspent 2.50, "kept in the bank as runway".
- Under it: "From month 12 it costs Tk 1.64 crore a year, already inside the 25.69: team 0.66, messages 0.23, calls 0.29, address checks 0.16, cloud 0.30."
- Source: "Case sections 3 and 4 for the starting loss and unit costs. A = our assumption. Steps are rounded, so they can differ from the total by 0.01. Workings in the financial model."

- [ ] **Step 1: Write `deck/check.cjs`** (exits non-zero with a list of problems). On the PDF: page count equals the slides present and is at most 12; size 960 x 540 pt; `pdffonts` lists only names containing `Archivo` or `AnekBangla` and no Type 3; `pdftotext` has no `undefined`, `NaN`, `null`, `[object`. On the live HTML: no element overflows its slide or parent, no two text blocks overlap, no text under 13 px, headlines at most two lines, every text and background pair at least 4.5:1.
- [ ] **Step 2:** Run it with no slides and see it fail. **Step 3:** Implement `lib.cjs`, `theme.css`, `charts.cjs`, `build.cjs` (`page.pdf({ preferCSSPageSize: true, printBackground: true })` after `document.fonts.ready`) and the three slides. Set `<title>` for the PDF title.
- [ ] **Step 4:** Build to the scratchpad; the check passes with 3 pages.
- [ ] **Step 5: Look at it.** `pdftoppm -r 110 -png`, open each image, then each at quarter size: the headline and main mark must still read. Confirm marks against numbers (the COD dot touches the line; 25.69 sits just under the target line). Remove one decoration.
- [ ] **Step 6:** Commit `add deck system and first three slides`.

---

### Task 4: Remaining nine slides (wave C)

**Required reading:** both skills named in task 3, then `deck/lib.cjs`, `deck/theme.css` and slides 01, 02, 08.

**Files:** Create `deck/slides/03.cjs` to `07.cjs`, `09.cjs` to `12.cjs`, `submission/Cartly-Pitch-Deck.pdf`; extend `deck/charts.cjs`, `deck/theme.css`, `deck/check.cjs`.

**Slide 3, topic 1.** "Fixing failures alone cannot reach the target, so ads and cash orders must pay their way too"
- Left bars, per order placed, one Tk scale: earns 8.4; marketing 58.3; salaries and overheads 91.7.
- Right: one bar of all 498,240 failures with 303,000 (61%) marked "must become deliveries to close the Tk 7.98 crore gap, before any running cost".
- "Cartly cannot yet tell which marketing brings customers who return." "Blocking risky customers is not open to us: deliveries are only 1,760 above the floor."
- Source: "Case sections 3 and 5; our calculation."

**Slide 4, topic 2.** "One prediction per order, used twice: before we ship and before we advertise"
- Left diagram: an order enters one engine, which gives two numbers, "chance the parcel is accepted" and "chance the customer returns". Two exits. *Before dispatch:* choose the action worth most after its cost. *Before ad spend:* tell Facebook and Google which orders were delivered and likely to repeat, so budgets follow those customers and not orders placed.
- Right, actions table: Ship, Tk 0, the default. Bangla message with buttons, Tk 0.5: two to every order, confirming it and on delivery day. Address check, Tk 4, when the likely problem is an unreachable customer. Agent call, Tk 15, only above 25.7% risk on one attempt and 33% at our planned 1.3 attempts. Tk 100 prepayment, taken off the bill, for the riskiest orders only, always a choice.
- Phone message: "আপনার ১,৫০০ টাকার অর্ডারটি আগামীকাল পৌঁছাবে। আপনি কি পার্সেলটি নেবেন?" Buttons "হ্যাঁ, নেব", "অন্য দিন চাই", "বাতিল করুন". Caption: "Your Tk 1,500 order arrives tomorrow. Will you take the parcel? Yes, I will / Another day / Cancel."
- Foot: "We also propose a Tk 20 fee on cash orders (slide 7). That is pricing, not part of the engine."
- "The September trial does not prove that calls work: agents chose whom to call. At face value, 4 points x Tk 263 = Tk 10.5 for a Tk 15 call." "Nobody is permanently blocked. Every hold has a way out: confirm, prepay or talk to a person."
- Source: "Case sections 2 and 4; thresholds are our calculation."

**Slide 5, topic 3.** "Repeat customers carry Cartly; a new one must reorder about ten times to pay back"
- Main visual: ten parcel outlines with 1.4 filled. "Average customer: 1.4 repeat orders a year. Needed: 9.7." Working: Tk 166.7 of marketing per first order (all Tk 14 crore charged to first orders, the highest case) plus Tk 10.6 lost on that order, against Tk 18.3 earned per repeat order.
- Segments (who, size, result per order, what they need, what the engine does):
  - First-time buyers, 35% of orders, 28% fail, -10.6: proof the seller is real; a message with item, date and buttons.
  - Repeat buyers, 65%, 17% fail, +18.3: speed; shipped with nothing extra to do.
  - Other districts, 40%, 26% fail, -5.4: an address a rider can find; landmark check and map pin.
  - Dhaka and Chattogram, 60%, 16% and 21% fail, +20.9 and +7.8: a delivery time that suits them; choose another day.
  - Small sellers, about 4,000, many run from a Facebook page: a one-screen listing check and a clear rule on faults.
- "Why cash: some online sellers took payment and never delivered (case, section 2). More than 90% of e-commerce users in Bangladesh prefer cash on delivery (e-CAB, cited in the US country commercial guide, March 2026)."
- Source: "Case sections 1, 2 and 4; trade.gov Bangladesh e-commerce guide. Customer type and region overlap."

**Slide 6, topic 4.** "Start simple, prove it on past orders, and only then let it act"
- Sequence of five: (1) Collect four years of orders, app sessions, chats and rider records. (2) Clean: match customers by phone; a language model turns typed Bangla addresses into area, landmark and what is missing. (3) Score: a simple points scorecard first; a tree-based model replaces it only if it ranks past failures better. (4) Decide: chance of failure x effect x value saved, less cost; the highest wins. (5) Learn: log every decision with a reason in Bangla and English, and train on the result.
- Table, data limit and what we do: 70% of customers known only by phone: score the order (address, item, seller, time) and check this group separately. Free-text addresses: Tk 0.20 crore of labelled Bangla examples (A). Couriers send status only: treat their reasons as unverified. No data scientist: 3 hires build it, 14 engineers connect it, the analyst owns measurement.
- "Off, watch, auto: every action starts in watch, recording what it would do without doing it. A small random group always gets no action, so we can measure the effect." "Never used: name, religion, gender. A score expires after 90 days (A). Failures and holds are reviewed by district every month." "Slow phones: buttons, no typing, SMS if WhatsApp fails."
- Source: "Case section 4; design choices are ours."

**Slide 7, topic 5.** "Prediction and price are both needed: neither reaches the target alone"
- Left, "What each lever is worth, a year at month 12" (all A), Tk crore, with the loss if that lever is taken away:

| Lever | Kind | Worth | Loss without it |
|---|---|---|---|
| Actions before dispatch | engine | 2.45 | 28.23 |
| Ad cut chosen by the engine | engine | 3.52 | 29.01 |
| Tk 20 fee on cash orders, prepaid pay none | pricing, not AI | 3.00 | 28.62 |
| Seller checks, and Tk 100 on proven faults | checks and policy | 0.97 | 26.70 |

- Middle, "Why cash should pay its way": a cash order at a 24% failure rate moves from Tk -0.12 to Tk +15.1 (A); it then pays its way up to 29.3% failures, not 23.95%. The fee is 1.3% of what an average order costs the customer (Tk 1,550), is the same whatever the score, is shown before checkout and never added at the door. It also gives a reason to prepay.
- Right, simpler plans and what happens: *The same ad cut and fee, no engine:* even losing no more buyers than we assume, loss 27.60 (A), deliveries 1.82 million (A). *Call every COD buyer:* worth Tk 14.0 an order at face value, costs Tk 15 or more. *Prepayment only:* if more than 19% of COD buyers leave, volume misses 1.9 million. *Block the riskiest 20%:* about 205,000 good deliveries lost, volume 1.70 million, and it breaks the fairness rule (A: that group holds 40% of failures). *Bangla support chatbot:* all support on delivered orders costs Tk 2.28 crore, under a third of the gap.
- Foot: "Commission stays 12%." Source: "Case sections 3 and 4; our calculation."

**Slide 9, topic 6.** "Every target is met by a thin margin, so we test before we spend"
- Left, the nine cases from `m.cases` as a table: loss, deliveries, and met or missed for each target in words as well as colour. The base row stands out. Under it: "Every stress case misses at least one target. Deliveries break first: actions 5.0% weaker than planned, 2.3% of cash orders leaving, or 6.5% of first-time orders lost."
- Right, "Before anything else, months 0-2": the riskiest 20% of past COD orders must hold at least 40% of failures, tested on the latest months including Eid, phone-only customers checked separately. If not, send the standard messages to everyone and build no further.
- Then "Our three assumptions", three rows (assumption, test on Cartly's data, stop rule):
  1. Actions before dispatch prevent 22% of failures (A), about 5.3 fewer per 100 cash orders. Randomised trial, 40,000 COD orders, all regions, five groups of 8,000 including no action. Under 5 fewer per 100: no further ad cut, and we tell the board which target moves. Any action worth less than it costs is dropped.
  2. The fee drives off no more than 2% of cash orders (A). Randomised for one month outside Eid: half of shoppers, split by phone number, see the fee. About 82,000 orders each side reads the loss to about half a point. Above 2.3% the volume target goes and the board chooses; above 7.7% both go and the fee is dropped.
  3. The ad cut loses no more than 6% of first-time orders, mostly people who would not return (A: 0.355 repeat orders each, against 1.42 on average). Ads held back in matched districts, first read at six weeks, held to month 9. Restore spending above 6.5%, or if those lost were reordering more than 0.45 times a year.
- Foot: "Our effects are ambitious. They match what September's calls suggest at face value, and we plan to call only 8% of cash orders. That is why the trial comes first." Source: "A = our assumption. Case section 2 for the 24%."

**Slide 10, topic 7.** "Money is released at five gates, and a failed test stops the next one"
- Top band, five columns from `m.budget.gates`, starting January 2027 (A): 0-2 data and test on past orders, watch only, 0.80. 2-4 randomised action trial and fee test, ads held back in test districts, after Eid-ul-Fitr (about 10 March), 0.95. 4-6 Dhaka and Chattogram on auto, fee live, after Eid-ul-Adha (about 17 May), 0.40. 6-9 all districts, ad cut widened, 0.65. 9-12 seller checks, full run, 0.70. Under each, what must be true to go on: privacy review signed and the engine ranks risk; at least 5 fewer failures per 100 and no more than 2.3% of cash orders lost to the fee; live results match the trial; the ad test holds; annualised loss and deliveries reported against the board's targets.
- Bottom, six board risks (risk and sign, what we do, owner):
  1. No margin: 4,143 deliveries to spare. Actions 5% weaker, or 4,143 good orders put off by our checks, use it up. Forecast at every gate; one tap to confirm, always a way out, compared with the no-action group. Chief executive.
  2. The ad cut loses people who would have come back: the plan allows 0.355 repeat orders each and breaks at 0.45; the average is 1.42. Cut only where the district test passes. Head of marketing.
  3. The fee drives buyers to rivals, or falls on people who cannot prepay. Tested first, shown before checkout, reviewed by district and customer type every month; dropped if the test fails. If more than 10.5% of paying cash deliveries moved to prepaid and failed as often, we would miss the loss target, so switching is tracked too. Head of operations.
  4. Unfair treatment or misuse of data. Monthly review by district, reasons and overrides logged, only needed data kept, review under Bangladesh's data protection rules before gate 1. Legal.
  5. We cannot hire in time. The scorecard runs without the new hires; recruiting starts in month 0. Head of technology.
  6. Sellers resist the Tk 100 charge: without it the loss is Tk 26.04 crore. Proven faults only, photo evidence, a warning first, an appeal. Head of seller relations.
- Source: "Gate amounts, dates and owners are our assumptions. Eid dates depend on the moon."

**Slide 11, topic 8.** "The same score gets cheaper with volume and opens the next decisions"
- Before and after: contribution per order placed Tk 8.4 to Tk 35.3, of which the fee is Tk 13.1 (A); running cost per order Tk 7.2, about Tk 5.1 at double the orders if team and cloud stay the same size (A); cash lasts 17 months at today's loss, about 22 at the month-12 loss (A).
- "If failures fall further than planned, the fee can come down."
- "Why it holds at Eid": messages need no extra staff; calls go only where they are worth most; tested on past Eid months.
- Later options, "not in our numbers": seller quality score; the best courier for each area; instalments for proven customers; a service for small Facebook sellers after month 12 (over 50,000 e-commerce Facebook pages, US country commercial guide, March 2026).
- "This does not make Cartly profitable on its own. It buys time and makes each order worth keeping."
- Source: "Our calculation; trade.gov Bangladesh e-commerce guide."

**Slide 12, AI use.** "How we used AI tools to prepare this submission"
- Table (work, tool, how it was checked): Reading the case, checking figures, planning: Claude Opus 5.6 in Claude Code: every derived figure recalculated by code from the case tables. Financial model, workbook, deck and summary drafts and layout: Claude Sonnet in Claude Code: automatic tests against fixed expected results, then read by the team. Demo code and made-up orders: Claude Sonnet: labelled synthetic, never used as evidence here.
- "AI proposed options, including the cash fee, and drafted the assumptions. The team chose the strategy, read every page and answers for the work." **The owner confirms this is true before submission.**
- "Reused work: the demo adapts interface components and decision-log patterns from SalesBondhu, an earlier product built by our team member Tasfiq Tasin. No client data or branding was copied."
- "Outside source: US country commercial guide for Bangladesh, March 2026. All other figures come from the official case or are marked as our assumptions."
- Write the Sonnet version shown in your own environment.

- [ ] **Step 1:** Add to `deck/check.cjs`: exactly 12 pages; topics run 0,1,1,2,3,4,5,6,6,7,8,ai; slides 2 to 11 have a source; the text contains 25.69, 1,904,143, 303,000, 23.95%, 26.46, 28.62, 4,143, 3.5, "not AI" and "SalesBondhu"; `A(...)` is used for every value taken from an `inputs` entry of kind `assumption`, `base`, `budget` or `cases`. Run it and see it fail.
- [ ] **Step 2:** Slides 3 to 7: build, render, look, fix. **Step 3:** Slides 9 to 12: the same. If a slide cannot hold its content at the minimum sizes, shorten sentences; never shrink type or drop a number.
- [ ] **Step 4:** Write `submission/Cartly-Pitch-Deck.pdf`; the check passes; file under 10 MB.
- [ ] **Step 5: Look at all 12 images** at 110 dpi and one contact sheet. Read every word once for typos and once against the case. Compare the Bangla letter by letter with the text above. Neighbouring slides must not share a layout. Slides 7 and 9 are the densest: check them at quarter size first.
- [ ] **Step 6:** Commit `add full pitch deck`. Send the slide 4 image to the Bangla reviewer.

---

### Task 5: Executive summary, exactly two pages (wave B)

**Files:** Create `summary/content.py`, `summary/build_summary.py`, `summary/test_summary.py`, `submission/Cartly-Executive-Summary.docx`, `submission/Cartly-Executive-Summary.pdf`.

**Interfaces (consumes):** `finance/out/model.json`, `team.json`.

**Format:** A4, 25.4 mm margins, Times New Roman 12 pt everywhere including headings (bold, same size), justified, double line spacing, no space before or after, widow control off, headings keep with next. No table, header, footer or footnote.

**Word budget, measured on this machine:** the draft below, 618 words, filled 26 lines on page 1 and 18 on page 2. Word fits 25 lines a page. So aim for 600 to 650 words in total and 18 to 22 lines on page 2 in LibreOffice.

| Part | Words | Must say |
|---|---|---|
| Title and team line | up to 20 | Names from `team.json` |
| **The problem** | 130 | 33.98; break-even 23.95%; cash fails 24% and earns nothing; failures alone cannot close the gap; today's 1,760 orders of room |
| **The plan** | 210 | The engine is the one priority, with two uses. Fairness. The September trial is not proof. Then the fee: pricing, not AI; 28.62 without it; 27.60 and 1.82 million deliveries without the engine |
| **The cost** | 60 | 3.5 of 6 crore, five gates, 1.64 a year already in the loss |
| **The return** | 195 | 25.69 and 1,904,143 with 0.31 and 4,143 to spare; 26.46 if a quarter weaker; 26.04 without the seller charge; the entry gate, three tests and their stop rules; the ask of Tk 0.80 crore |

**Draft, measured and ready to use.** Every figure becomes an f-string over the JSON; edit the wording only to improve it.

> **Cartly Order Trust Engine: Executive Summary**
>
> [Team name: members, from `team.json`]
>
> **The problem**
>
> Cartly lost Tk 33.98 crore last year. One order in five fails, and 95% of the failures are cash on delivery. A delivered order earns Tk 63 and a failed one costs Tk 200, so orders pay only while fewer than 23.95% of them fail. Cash on delivery fails 24% of the time, so it earns nothing. First-time customers fail 28% of the time and lose Tk 10.6 an order before marketing. Marketing costs Tk 14 crore, and nobody knows which part of it brings customers back. Fixing failures alone cannot close the gap to Tk 26 crore: it would take about 303,000 rescued orders, 61% of all failures. Blocking risky customers is not open to us either, because deliveries are only 1,760 above the floor of 1.9 million.
>
> **The plan**
>
> Our one priority is an AI engine that asks one question of every order: will this customer accept the parcel, and come back? Before dispatch it picks the best-value action: ship, a Bangla message, an address check, a call, or a Tk 100 prepayment taken off the bill. Before advertising it shows which spending brings customers who accept and return, so a quarter of the budget can be cut where it matters least. Nobody is permanently blocked, every hold has a way out, and staff can override the engine. The September call trial is not proof, because agents chose whom to call, and even at face value a Tk 15 call returned only Tk 10.5. Cartly's 14 engineers connect the system and three new hires build the models.
>
> Beside the engine we propose one price change: cash orders pay a Tk 20 fee, shown before checkout, and prepaid orders pay none. That is 1.3% of what an average order costs the customer. The fee is pricing, not AI, and the plan needs it: without it the loss would be Tk 28.62 crore. The fee is not enough either. With the same advertising cut but no engine, even losing no more customers than we assume, the loss would be Tk 27.60 crore, with 1.82 million deliveries.
>
> **The cost**
>
> We ask for about Tk 3.5 crore of the Tk 6 crore budget, released at five gates: Tk 2.0 crore once, and at most Tk 1.5 crore of running costs while the system is phased in. From month 12 it costs Tk 1.64 crore a year, already counted in the loss below. The rest stays in the bank as runway.
>
> **The return**
>
> On our assumptions the loss at month 12 is Tk 25.69 crore a year, with 1,904,143 deliveries. All three targets are met, with only Tk 0.31 crore and 4,143 deliveries to spare. That is thin, and the effects we assume are ambitious: if our actions work a quarter less well, the loss is Tk 26.46 crore and deliveries miss the floor too. The base also counts Tk 100 from sellers on proven faults; without that charge the loss is Tk 26.04 crore, just over the target.
>
> So we test before we spend. First, the engine must rank past orders well enough to be worth testing. Then a trial of 40,000 cash orders must show at least 5 fewer failures per 100, and a fee test must show that about 2% of cash orders are lost, not more. Advertising held back by district until month 9 must show that the cut loses no more than 6% of first-time orders, mostly people who would not have returned. A failed test stops the money behind it. We ask the board to approve the first gate: Tk 0.80 crore for data clean-up and a test on past orders.

- [ ] **Step 1: Write the failing checks:** the docx has only `Times New Roman` in every run, style and `w:rFonts` slot (ascii, hAnsi, cs, eastAsia) and no theme font on Normal; 12 pt, justified, line spacing 2.0 on every paragraph; core properties carry the team name and title, not `python-docx`; the LibreOffice PDF has exactly 2 pages with 24 to 26 text lines on page 1 and 18 to 22 on page 2; the text contains 33.98, 23.95%, 25.69, 1,904,143, 4,143, 26.46, 28.62, 26.04, 3.5, 1.64, "our assumptions" and "pricing, not AI"; no em dash.
- [ ] **Step 2:** Run, see them fail. **Step 3:** Write `content.py` (paragraphs as f-strings over the JSON) and `build_summary.py` (python-docx, then `soffice --headless --convert-to pdf`).
- [ ] **Step 4:** Checks pass. **Step 5: Look at it.** `pdftoppm -r 90 -png`, open both pages: no heading alone at the foot of page 1, no wide gaps from justification, page 2 at least two-thirds full.
- [ ] **Step 6:** Commit `add two-page executive summary`.

**The PDF font, stated honestly.** This machine has Liberation Serif, which has the same letter widths, but not Times New Roman, so the PDF made here embeds Liberation Serif. Do not rename or hide this. The docx is the master. Before submission the owner opens it in Word (or Google Docs), confirms two pages, exports the PDF and replaces the file; `pdffonts` must then list `TimesNewRoman`. Task 8 reports which state the PDF is in.

---

### Task 6: Synthetic data, risk model and policy engine (wave A)

**Files:** Create `engine/__init__.py`, `config.py`, `synth.py`, `train.py`, `policy.py`, `reasons.py`, `export.py`, `engine/tests/test_*.py`, and `engine/out/` with `orders.json`, `metrics.json`, `config.json`, `marketing.json`, `policy_cases.json`.

- [ ] **Step 0: Audit first, read only,** `/home/user/salesbondhu-mobile/backend/app/agents`: `settings.py` (modes off / watch / auto, bounded thresholds), `decisions.py` (append-only record; only auto may act), `reasons.py` (a code maps to one Bangla and one English sentence, values are numbers only). Reuse the patterns in small new code; no SQLAlchemy, none of their reason codes.

**Interfaces (produces):**
- `synth.make_orders(n=120_000, seed=2026) -> pandas.DataFrame`, 24 months, columns `order_id, placed_at, is_cod, region, is_first, amount_tk, category, address_quality (0-1), past_orders, past_refusals, hour, seller_fault_rate, is_eid, channel, failed, reason, returned_90d`
- `train.fit(df) -> Scores` with `p_fail`, `p_unreachable`, `p_return` for the test months. Train on months 1-20, calibrate (isotonic) on 21-22, test on 23-24. `HistGradientBoostingClassifier` against a `LogisticRegression` baseline.
- `policy.choose(p_fail, p_unreachable, is_cod, cfg) -> Decision(recommended, executed, value_tk, values: dict[str, float])`; `policy.value(action, p, u=0.3, cfg=AUTO) -> float`; `AUTO`, `WATCH`, `OFF` are configs with every action in that mode
- `reasons.render(codes: list[tuple[str, dict]]) -> list[{"code", "bn", "en"}]`

**Policy values** (`config.json`, each with `kind`): message cost 0.5, effect 0.08 (A); address cost 4, effect 0.35 on the unreachable share (A); call cost 15, effect 4/18 (A, upper bound); prepayment cost 0, effect 0.45, value saved 200, only when risk is at least 0.60 (A); value saved 263 for the first three. The spec's formula: risk x effect x value saved - cost; address uses risk x `p_unreachable`. Highest positive value wins, ties go to the cheaper action, otherwise ship. Prepaid orders always ship. An action that is `off` is not considered; in `watch` it is recommended but `executed` is `ship`; all start in `watch`.

**Exports:** `orders.json`: 400 test-month orders with scores, value per action, reasons and `"synthetic": true`; ids like `SYN-00123`, no names or phone numbers. `marketing.json`: 5 made-up campaigns for each of the case's four kinds (Facebook, Google, influencers, vouchers): spend, orders, delivered, predicted returning customers. `policy_cases.json`: 40 inputs with expected results for the web test.

- [ ] **Step 1: Write the failing tests** (`orders` and `scores` are session fixtures)

```python
def test_marginals_match_the_case(orders):
    f = lambda q: orders.query(q).failed.mean()
    for q, want in {"is_cod": .24, "not is_cod": .06, "region == 'dhaka'": .16, "region == 'chattogram'": .21,
                    "region == 'other'": .26, "is_first": .28, "not is_first": .17}.items():
        assert abs(f(q) - want) < 0.01
    share = orders[orders.failed].reason.value_counts(normalize=True)
    assert all(abs(share[r] - w) < 0.02 for r, w in {"refused": .35, "unreachable": .30, "wrong_item": .20, "fake": .15}.items())

def test_no_future_leak(scores): assert scores.train_end < scores.calibration_start < scores.test_start
def test_probabilities_are_calibrated(scores): assert scores.max_decile_gap < 0.03   # predicted against actual, test months
def test_call_pays_only_above_break_even(): assert value("call", p=0.256) < 0 < value("call", p=0.258)
def test_prepaid_ships(): assert choose(0.9, 0.9, False, AUTO).executed == "ship"
def test_everything_off_ships(): d = choose(0.7, 0.3, True, OFF); assert (d.recommended, d.value_tk) == ("ship", 0)
def test_prepayment_never_below_its_floor(): assert choose(0.59, 0.1, True, AUTO).recommended != "prepay"
def test_watch_never_acts():
    d = choose(0.7, 0.3, True, WATCH)
    assert d.recommended != "ship" and d.executed == "ship"
def test_no_personal_fields(orders): assert not {"name", "gender", "religion", "phone"} & set(orders.columns)
def test_every_reason_has_both_languages(): assert all(bn.strip() and en.strip() for bn, en in REASONS.values())
```

  The case's three cuts give slightly different totals (20.7%, 20.8%, 20.9%), hence the one-point tolerance. Adjust group offsets on the logit scale in turn until all three hold.
- [ ] **Step 2:** Run, see them fail. **Step 3:** Implement. Reason codes: `weak_address`, `first_order`, `past_refusals {count}`, `late_night`, `high_amount`, `seller_faults`, `good_history {count}`, `prepaid`. Style: `weak_address` = "ঠিকানায় বাড়ি বা এলাকার তথ্য কম আছে" / "The address is missing a house or area". Describe the order, never judge the person.
- [ ] **Step 4:** `python3 -m engine.export && python3 -m pytest engine -q` passes in under two minutes. **Step 5: Look at it.** Print 10 orders across the risk range; the action and reasons must make sense to a reader.
- [ ] **Step 6:** Commit `add synthetic data, risk model and policy`. Bangla review of `reasons.py`; leak check.

---

### Task 7: Web demo (wave C)

**Required reading:** `/root/.claude/skills/ui-ux-pro-max/SKILL.md` and its `references/quick-reference.md` sections 1 to 3 (governs accessibility, charts and dashboard UX), then `/mnt/skills/public/frontend-design/SKILL.md`. Search with `python3 -I /root/.claude/skills/ui-ux-pro-max/scripts/search.py "<2-5 terms>" --domain ux` or `--stack react`. Do not copy them into the repo; the tokens in *Shared visual system* are decided.

**Files:** Create everything under `web/`. Static, no backend, no sign-in.

**Copy from `/home/user/salesbondhu-mobile-web`, then strip:**

| Source | Change |
|---|---|
| `tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json`, `postcss.config.js`, `eslint.config.js`, `src/test/setup.ts` | remove `google.maps` types, the `api/` include, `public-mock`; add `web/.gitignore` with `public/data/` and `*.tsbuildinfo` |
| `tailwind.config.ts`, `src/styles/index.css` | keep the token names, replace every value; remove `sos`, `--age-*`, map and Google rules, all brand comments; keep the focus ring and reduced-motion block |
| `src/lib/utils.ts`, `src/lib/format.ts`, `src/i18n/lang.tsx`, `src/theme/ThemeProvider.tsx`, `ThemeToggle.tsx`, `public/theme-init.js` | storage keys `cartly.lang`, `cartly.theme`; default language English; in `format.ts` keep number, taka and percent helpers only |
| `src/components/DataTable.tsx`, `Kpi.tsx`, `StatusBadge.tsx`, `LanguageToggle.tsx`, `ErrorBoundary.tsx`, `src/components/layout/Page.tsx` | drop `monthPacePercent` |
| `src/components/ui/`: `button`, `checkbox`, `dialog`, `drawer`, `tabs`, `tooltip`, `skeleton` | in `drawer` drop the map comment and fullscreen handling |
| `src/domain/status.ts` | only `Tone`, `T`, `StatusView`, `TONE_CLASSES`, `TONE_DOT` |

Rewrite `Shell.tsx` and `nav.ts` in about 100 lines from the originals' structure: sidebar on wide screens, bottom bar of four items under 768 px, skip link; no auth, search, scope bar, SOS, account menu or `BrandStrip`. Write a new `package.json` with only the packages used (no `engines`, MSW, react-query, recharts or `@types/google.maps`; charts are small SVGs). Never copy `public/brand/`, `favicon.png`, `api/`, `vercel.json`, `.env.example`, `src/mocks/`, `src/features/` or `docs/`.

**Interfaces.** Consumes `engine/out/*.json` and `finance/out/model.json`, copied by `npm run data` into `web/public/data/`. Produces `src/domain/policy.ts` `choose(input, cfg): Decision`, the same rules as `engine/policy.py`.

**New files:** `src/domain/types.ts`, `policy.ts`, `src/data/useData.ts`, `src/state/PolicyState.tsx` (modes, thresholds and override log, in `sessionStorage`), `src/components/SyntheticBanner.tsx`, and four pages with `HashRouter`:
1. `OverviewPage`: three targets against the chosen case, the loss waterfall from `bridge` with each step labelled engine, pricing, sellers or cost and a "show as table" switch, the nine cases, and "Met with Tk 0.31 crore and 4,143 deliveries to spare". The fee step reads "Tk 20 cash fee: pricing, not AI" / "ক্যাশ অন ডেলিভারিতে ৳২০ ফি: এটি মূল্যনীতি, এআই নয়". These figures come from the finance model, not the sample: say so.
2. `OrdersPage`: filters (area, action, risk), table (order, area, amount, risk, action, value in Tk, mode); a drawer with the reasons, the value of each action, and an override that needs a reason and joins the log. Note in the drawer: "Two standard messages go to every order. The Tk 20 cash fee is the same for every cash customer and plays no part in this decision."
3. `PolicyPage`: off / watch / auto per action; cost, effect and prepayment floor as sliders with number fields; live counts and value per 1,000 orders on the sample. Note: "This sample does not reproduce the financial model."
4. `MarketingPage`: campaigns ranked by predicted returning customers per Tk, a control for the share cut (starts at 25%), and the first-time orders lost with it.

**Copy.** Banner: "Synthetic data: no real customers or orders" / "কৃত্রিম ডেটা: কোনো আসল ক্রেতা বা অর্ডার নেই". Ship "পাঠিয়ে দিন", Message "মেসেজে নিশ্চিত করুন", Address check "ঠিকানা যাচাই", Call "ফোন করুন", Prepayment "৳১০০ অগ্রিম", Off "বন্ধ", Watch "শুধু পরামর্শ", Auto "নিজে করবে".

- [ ] **Step 1: Write the failing tests** (Vitest): Overview shows a stress case as missed in words, and labels the fee step as pricing; `policy.test.ts` runs all of `policy_cases.json`, matching action and value within 0.01; all actions off gives Ship; moving Call from watch to auto on `PolicyPage` changes the executed count; opening a prepaid order shows Ship with a reason; an override without a reason is refused and with one appears in the log; the banner is on all four routes in both languages; a failed data load shows an error with Retry.
- [ ] **Step 2:** Run, see them fail. **Step 3:** Copy, strip, then write the new files.
- [ ] **Step 4:** `npm run data && npm run typecheck && npm run lint && npm test && npm run build` all pass.
- [ ] **Step 5: Leak check.** `grep -rniE "aqua|elite|salesbondhu|dealer|officer|territor|vercel|googleapis|api[_-]?key|password|https?://" web --exclude-dir=node_modules --exclude-dir=dist --exclude=package-lock.json` and `grep -rnwi sos` with the same excludes return nothing except the SVG namespace.
- [ ] **Step 6: Look at it.** Serve `dist` with `http-server`; Playwright screenshots of the four pages in English and Bangla at 375, 768, 1024 and 1440 px, plus one dark set at 1440. Open every image: no clipped Bangla, no sideways scroll of the page, no console errors.
- [ ] **Step 7: Accessibility and delivery check (ui-ux-pro-max).** Text contrast at least 4.5:1 in both modes; the whole demo works by keyboard with a visible focus ring; the drawer traps and returns focus; targets at least 44 px on phones; reduced motion stops animation; labels on icon buttons and fields; SVG icons only; no meaning by colour alone.
- [ ] **Step 8:** Commit `add demo on synthetic data`. Bangla review from the screenshots.

---

### Task 8: Final check and README (wave D)

**Files:** Create `scripts/check_submission.py`, `README.md`.

- [ ] **Step 1: Write `scripts/check_submission.py`.** It rebuilds nothing, prints PASS, FAIL or OWNER per line, and exits 1 on any FAIL:
  - deck: at most 12 pages, 16:9, allowed fonts, eight topics in order, last page mentions AI tools and SalesBondhu
  - summary: the docx rules of task 5, both files two pages; PDF font `TimesNewRoman` (PASS) or `LiberationSerif` (OWNER: export from Word)
  - workbook: cached values present, no errors, base loss equals `model.json`
  - cross-document: base loss, base deliveries, room left (0.31 and 4,143), 3.5, 1.64 and the losses for `effects_75`, `no_fee` and `no_seller_charge` agree with `model.json` in every file that shows them; a mismatch names the file and the old number
  - the words "not AI" appear beside the fee in the deck and the summary
  - no `[TEAM NAME]`, `team.json` filled; `aqua|elite` nowhere in tracked files except `docs/superpowers` and this script; no em dash in deck or summary text
  - every commit is by Tasfiq Tasin with no `Co-Authored-By` or "Generated with" line
- [ ] **Step 2: Prove it can fail:** change one number in a scratch copy of the deck text; the cross-document line must fail and name the deck.
- [ ] **Step 3: Fresh full verification:** `python3 -m pytest -q`; in `web/`, `npm run typecheck && npm run lint && npm test && npm run build`; rebuild deck, summary and workbook and rerun their checks.
- [ ] **Step 4: Check the case rules by eye.** Read case sections 5 and 6 beside the final images: every deck page, both summary pages, each workbook sheet, the demo screenshots. List each rule with the page that satisfies it.
- [ ] **Step 5: Write `README.md`**, under 80 lines: what this is; the four outputs; how to rebuild each; where the numbers come from; "Demo data is synthetic"; AI use in the same words as slide 12; reuse from SalesBondhu; the owner's steps below.
- [ ] **Step 6:** Run the check; only OWNER lines may remain. Commit `add submission check and readme`. The coordinator then opens the draft pull request.

---

## Owner steps before 24 December, 11:59 PM

1. Give the team name and members for `team.json`.
2. Confirm every sentence on slide 12 is true, above all what the team itself decided and checked. The rules say work must be the team's own and AI use must be disclosed.
3. Read the Bangla message on slide 4.
4. Export the summary PDF from Word and rerun the check.
5. Submit the deck PDF and the summary. The workbook and demo are not asked for; keep them for the finale on 28 December.
6. Prepare three answers for the judges: why a plan with 4,143 deliveries to spare is worth starting, why cash customers should pay a fee, and why the effects should be believed before the trial.
