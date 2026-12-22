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

**Code and reuse**
- Audit before building: look for an existing piece in SalesBondhu first, and say in your report what you reused or why not.
- Never edit `/home/user/salesbondhu-mobile-web` or `/home/user/salesbondhu-mobile`. Never copy client names (Aqua, Elite), logos, real people, client data, URLs, env files, GPS/SOS/duty features or Git history.
- Test-driven development (superpowers:test-driven-development) for finance, workbook, engine and web logic. Deck and summary use compliance and render checks instead.
- No Flutter, Android or iOS work.

**Git**
- No work on `main`. The coordinator creates `feature/cartly-submission` from `main` and commits this plan there. Each task gets its own worktree and branch from the feature branch: `git worktree add ../cartly-wt/<n> -b task/<n>-<name> feature/cartly-submission`.
- Touch only files your task owns. Commit locally as the already configured git author, with **no** AI attribution lines (owner's rule). Engineers do not push.
- After review, the coordinator merges the task branch into the feature branch and offers the whole as a **draft** pull request, with no AI attribution in its text. AI use is disclosed on slide 12 and in the README.

**Environment**
- `python3 -m pip install -r requirements.txt` (task 6 may start first: `python3 -m pip install scikit-learn pandas`). Node scripts that need Playwright run with `NODE_PATH=$(npm root -g)`; browsers are in `/opt/pw-browsers`, never download one.
- Temporary renders go in the session scratchpad, not the repo.

## Waves, dependencies and file ownership

Tasks in one wave run in parallel; a wave starts when the tasks it depends on are reviewed and merged.

| Wave | Task | Depends on | Owns |
|---|---|---|---|
| A | 1 Finance model | nothing | `finance/`, `requirements.txt`, `.gitignore`, `team.json` |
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
    "volume_headroom": 1760, "marketing_per_order_tk": 58.3, "contribution_per_order_tk": 8.4, "fixed_per_order_tk": 91.7,
    "marketing_per_first_order_tk": 166.7, "repeats_to_pay_back": 9.7, "repeats_per_customer": 1.42,
    "groups": [ {"id": "cod", "label": "Cash on delivery", "cut": "payment", "share": 0.82, "failure": 0.24, "result_tk": -0.12} /* prepaid, dhaka, chattogram, other, first, repeat, all */ ] },
  "targets": { "loss": 26.0, "delivered": 1900000, "budget": 6.0 },
  "inputs": [ {"id": "marketing_cut", "label": "Marketing cut", "value": 0.40, "unit": "share", "kind": "assumption"} /* or "case" */ ],
  "cases": [ {"id": "base", "label": "Base", "loss": 25.9223, "delivered": 1927300, "meets_loss": true, "meets_volume": true} ],
  // ids in order: base, effects_75, effects_50, cut_25, lose_20, no_cut
  "base": { "rescued": 98116, "stopped": 52289, "ship_failure": 0.1422, "contribution": 5.75, "seller_recovery": 0.33, "running": 1.60,
    "contribution_per_order_tk": 25.0, "running_per_order_tk": 7.0, "running_per_order_double_tk": 4.9, "runway_months_now": 17.0, "runway_months_after": 22.2 },
  "bridge": [ {"id": "today", "label": "Last year", "value": 33.98, "kind": "level"}, {"id": "marketing", "label": "...", "value": -5.60, "kind": "step"} ],
  // then lost_orders -0.11, rescued -2.58, stopped -1.05, seller -0.33, running +1.60, level month12 25.92
  "running_costs": [ {"id": "team", "label": "...", "value": 0.66} /* messages 0.19, calls 0.29, address 0.16, cloud 0.30 */ ],
  "budget": { "one_off": [ {"id": "data", "label": "...", "value": 0.60} ], "one_off_total": 2.00, "ramp_running": 1.50, "ask": 3.50,
    "gates": [ {"id": "g0", "months": "0-2", "one_off": 0.60, "running": 0.20, "total": 0.80} ] },
  "breaks": { "effect_shortfall": 0.022, "good_orders_lost": 12341, "repeats_per_lost_customer_loss": 0.24, "repeats_per_lost_customer_volume": 0.31,
    "loss_without_seller_charge": 26.25, "average_reorder": {"loss": 26.39, "delivered": 1803576} },
  "calls": { "trial_value_tk": 10.5, "break_even_points": 0.057, "break_even_risk_1": 0.257, "break_even_risk_1_3": 0.334 },
  "alternatives": { "call_everyone": {"value_tk": 14.0, "cost_tk": 15.0}, "prepaid_only_max_leavers": 0.192,
    "block_top20": {"good_orders_lost": 204672, "delivered": 1697088, "loss": 31.49}, "chatbot_max_saving": 2.28, "blind_cut": {"loss": 26.21, "delivered": 1744208} },
  "checks": { "effects_cod_only_loss": 26.07, "message_prepaid_loss": 25.96, "predispatch_reduction": 0.26, "predispatch_points": 0.062 }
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
| chart neutral mark | `#2F5BD0` | `#6C8FEF` | single-series and level marks |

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

Found while planning. The plan keeps the spec's pinned numbers and discloses these; nothing was silently changed. F1 is an owner decision and a single switch in `finance/model.py`.

- **F1. The base case passes only on a scope mismatch.** Pre-dispatch effects are applied to all failures, but the actions and their cost cover COD orders only. Applied to COD failures only, the loss is 26.07, a miss. Sending the two messages to prepaid orders too costs Tk 0.04 crore and makes the scope consistent: 25.96, still a pass.
- **F2. The marketing cut assumes the 100,800 lost first-time customers would never have reordered.** The average customer placed 1.42 repeat orders (1,560,000 / 1.1 million). The loss target breaks at 0.24 repeat orders per lost customer, the volume target at 0.31. At the average, the loss is 26.39 and deliveries 1,803,576.
- **F3. The base effects are ambitious.** They need 26% of pre-dispatch failures prevented. The spec calls the trial's 22.2% for a phone call an upper bound, and a rough simulation of one best action per order gives about 13% to 16%. Present the "25% weaker" and "half" rows as likely, not remote.
- **F4. The 2-point stop rule tests whether an action works, not whether the plan does.** The base case needs about 6.2 points from all actions together.
- **F5. The 25.7% call threshold is for one attempt.** At the model's 1.3 attempts it is 33.4%.
- **F6. "Cut loses 20%" is 26.004,** so it misses the loss target although it prints as 26.00.
- **F7. No cost is counted for good orders lost to checks.** 12,341 of them (0.65% of COD) use up the whole margin.
- **F8. Without the seller charge the base case is 26.25,** a miss, and that charge is a policy, not AI.
- **F9. Six weeks is too short to see reorders** at 1.42 a year. The deck says: first reading at six weeks, districts held back to month 9.
- **F10. The spec gives no money per gate.** Task 1 supplies a split, marked as an assumption.
- **F11. A January 2027 start puts Eid (about 10 March and 17 May, by the moon) inside the trial and Dhaka launch windows.** The roadmap slide places the trial after the first and the launch after the second.

## Review Focus

1. The owner opens the docx in Word, which fits 25 lines a page where LibreOffice fits 26: the text must still end on page 2 (task 5, page-2 line limit).
2. Someone changes an assumption and rebuilds only one document: the final check names every file still showing the old number (task 8, cross-document check).
3. A value that rounds onto the target, such as 26.004, must show as a miss (task 1, `meets_loss` test).
4. A character missing from the deck fonts (Bangla danda, arrows) must fail the build, not fall back to another typeface (task 3, font allow-list).
5. A demo user turns every action off, or opens a prepaid order: the app shows "Ship" with a reason, never an empty cell or an error (task 6 and 7 policy tests).

---

### Task 1: Finance model and JSON (wave A)

**Files:** Create `finance/__init__.py`, `finance/model.py`, `finance/tests/test_model.py`, `finance/out/model.json`, `requirements.txt`, `.gitignore`, `team.json`.

**Interfaces (produces):**
- `@dataclass(frozen=True) class Inputs` with every input below as a field and its base value as the default
- `@dataclass(frozen=True) class Result: loss, delivered, failed, rescued, stopped, contribution, seller_recovery, running, lost_orders, orders, ship_failure`
- `run(i: Inputs = Inputs()) -> Result` (loss positive, Tk crore); `CASES: list[tuple[str, str, Inputs]]` (id, label, inputs) in the contract's order
- `build() -> dict` (the contract); `python3 -m finance.model` writes it and prints the case table

**Inputs.** Case: orders 2,400,000; failed 498,240; prepaid failed 25,920; COD orders 1,968,000; first-time share 0.35 failing 0.28; repeat failing 0.17; delivered +63, failed -200; marketing 14.0; salaries and overheads 22.0; reasons refused 0.35, unreachable 0.30, wrong 0.20, fake 0.15. Assumptions: exactly the spec's table. Field names used by the tests: `marketing_cut, first_time_lost, seller_charge_share, messages_per_cod, call_orders, address_checks, ml_engineers, data_scientists, cloud`. Neutral extras: `effect_multiplier=1.0`, `repeats_per_lost_customer=0.0`, `good_orders_lost=0`, `effects_on_prepaid=True`, `message_prepaid=False`.

**Calculation order** (prototype: `/tmp/claude-0/s/102042854696/scratchpad/fin.py`):
1. `lost = 840000 * first_time_lost`; `lost_repeat = lost * repeats_per_lost_customer`. Orders fall by both; failures fall by 28% of the first and 17% of the second.
2. Split failures `k` by reason. The multiplier scales the four prevention rates. Rescued = unreachable part + half of refusals prevented + wrong items prevented. Stopped = other half of refusals + fakes.
3. If `effects_on_prepaid` is False, the unreachable, refused and fake effects use `k - 25920 * (1 - lost / 2400000)`; the wrong-item effect still uses `k`.
4. `good_orders_lost` leaves deliveries only. Seller recovery = remaining wrong items x 50% x Tk 100.
5. Running = team 0.66 + messages on `1968000 - lost * 0.82` COD orders (plus `432000 - lost * 0.18` prepaid if `message_prepaid`) + calls + address checks + cloud.

**Budget by gate (assumption, F10), Tk crore:**

| Item | 0-2 | 2-4 | 4-6 | 6-9 | 9-12 |
|---|---|---|---|---|---|
| Data clean-up and integration 0.60 | 0.40 | 0.20 | | | |
| Labelled Bangla address and listing data 0.20 | 0.10 | 0.10 | | | |
| Seller tool 0.25 | | | | 0.10 | 0.15 |
| App and WhatsApp flow 0.20 | 0.05 | 0.15 | | | |
| Trials 0.20 | | 0.20 | | | |
| Training 0.10 | | | 0.05 | 0.05 | |
| Privacy and security review 0.10 | 0.05 | 0.05 | | | |
| Contingency 0.35 | | | 0.10 | 0.10 | 0.15 |
| Running costs, at most 1.50 | 0.20 | 0.25 | 0.25 | 0.40 | 0.40 |
| **Gate total 3.50** | **0.80** | **0.95** | **0.40** | **0.65** | **0.70** |

- [ ] **Step 1: Write the failing tests**

```python
import json, pytest
from finance.model import Inputs, run, CASES, build

PINS = {"base": (25.92, 1_927_300), "effects_75": (26.79, 1_902_771), "effects_50": (27.66, 1_878_242),
        "cut_25": (27.98, 1_956_725), "lose_20": (26.00, 1_874_988), "no_cut": (31.40, 2_005_768)}

@pytest.mark.parametrize("cid,label,inputs", CASES)
def test_cases_match_spec(cid, label, inputs):
    r = run(inputs)
    assert r.loss == pytest.approx(PINS[cid][0], abs=0.01) and r.delivered == pytest.approx(PINS[cid][1], abs=1)

def test_base_detail():
    r = run()
    assert r.running == pytest.approx(1.60, abs=0.01) and r.ship_failure == pytest.approx(0.142, abs=0.001)
    assert r.contribution == pytest.approx(5.75, abs=0.01) and r.seller_recovery == pytest.approx(0.33, abs=0.01)
    assert (round(r.rescued), round(r.stopped)) == (98_116, 52_289)

def test_a_miss_that_rounds_to_the_target_is_still_a_miss():
    case = next(c for c in build()["cases"] if c["id"] == "lose_20")
    assert round(case["loss"], 2) == 26.00 and case["meets_loss"] is False and case["meets_volume"] is False

def test_doing_nothing_reproduces_last_year():
    r = run(Inputs(marketing_cut=0, first_time_lost=0, effect_multiplier=0, seller_charge_share=0, messages_per_cod=0,
                   call_orders=0, address_checks=0, ml_engineers=0, data_scientists=0, cloud=0))
    assert r.loss == pytest.approx(33.984, abs=0.001) and r.delivered == 1_901_760

def test_scope_switches():
    assert run(Inputs(effects_on_prepaid=False)).loss == pytest.approx(26.07, abs=0.01)
    assert run(Inputs(message_prepaid=True)).loss == pytest.approx(25.96, abs=0.01)

def test_break_points():
    b = build()["breaks"]
    assert b["effect_shortfall"] == pytest.approx(0.022, abs=0.001) and b["good_orders_lost"] == pytest.approx(12_341, abs=2)
    assert b["repeats_per_lost_customer_loss"] == pytest.approx(0.237, abs=0.002)
    assert b["repeats_per_lost_customer_volume"] == pytest.approx(0.313, abs=0.002)
    assert b["loss_without_seller_charge"] == pytest.approx(26.25, abs=0.01)
    assert b["average_reorder"]["loss"] == pytest.approx(26.39, abs=0.01)
    assert b["average_reorder"]["delivered"] == pytest.approx(1_803_576, abs=1)

def test_result_per_order_by_group():
    g = {x["id"]: x["result_tk"] for x in build()["facts"]["groups"]}
    assert g.pop("cod") == pytest.approx(-0.12, abs=0.001)
    assert {k: round(v, 1) for k, v in g.items()} == {"prepaid": 47.2, "repeat": 18.3, "first": -10.6, "dhaka": 20.9, "chattogram": 7.8, "other": -5.4, "all": 8.4}

def test_bridge_and_budget_add_up():
    m = build(); b = m["bridge"]
    assert b[0]["value"] + sum(x["value"] for x in b if x["kind"] == "step") == pytest.approx(b[-1]["value"], abs=0.01)
    assert sum(x["value"] for x in m["budget"]["one_off"]) == pytest.approx(2.0)
    assert sum(g["total"] for g in m["budget"]["gates"]) == pytest.approx(3.5)

def test_alternatives():
    a = build()["alternatives"]
    assert a["prepaid_only_max_leavers"] == pytest.approx(0.192, abs=0.001) and a["chatbot_max_saving"] == pytest.approx(2.28, abs=0.01)
    assert (a["block_top20"]["good_orders_lost"], a["block_top20"]["delivered"]) == (204_672, 1_697_088)
    assert a["blind_cut"]["loss"] == pytest.approx(26.21, abs=0.01) and a["blind_cut"]["delivered"] == pytest.approx(1_744_208, abs=1)

def test_committed_json_is_current():
    assert json.load(open("finance/out/model.json")) == json.loads(json.dumps(build()))
```

- [ ] **Step 2:** `python3 -m pytest finance -q`. Expected: import error for `finance.model`.
- [ ] **Step 3:** Implement `finance/model.py`. Break points use bisection on `run`. Alternatives: `call_everyone` = 0.24 x 4/18 x 263 against 15; `prepaid_only_max_leavers` = 1 - (1,900,000 - 406,080) / (1,968,000 x 0.94); `block_top20` = last year with the riskiest 20% of COD orders removed, that group holding 40% of COD failures; `chatbot_max_saving` = Tk 12 x delivered; `blind_cut` = base with 40% of first-time orders lost. JSON floats rounded to 4 decimals.
- [ ] **Step 4:** Write `requirements.txt` (openpyxl, python-docx, numpy, pandas, scikit-learn, pypdf, pillow, pytest), `.gitignore` (`node_modules`, `dist`, `web/public/data`, `__pycache__`, `.pytest_cache`, `*.tsbuildinfo`) and `team.json`.
- [ ] **Step 5:** `python3 -m finance.model && python3 -m pytest finance -q`. Expected: all pass, and the printed table matches the spec's.
- [ ] **Step 6:** Commit `add finance model with pinned cases`.

---

### Task 2: Excel workbook with live formulas (wave B)

**Files:** Create `workbook/build_workbook.py`, `workbook/test_workbook.py`, `submission/Cartly-Financial-Model.xlsx`.

**Interfaces (consumes):** `finance/out/model.json`; `finance.model.Inputs` and `CASES` for input values only.

**Sheets**
1. `Read me`: purpose, colour key (white case figure, amber `#FFF3CF` our assumption, grey formula), the three board targets, "Tk crore unless stated".
2. `Inputs`: every input once: label, value, unit, kind, and the case section it comes from. Below, a scenario block with one column per case (the six ids, then `What if`) for effect multiplier, marketing cut, first-time orders lost, repeat orders lost per lost customer, good orders lost, and the two 0/1 scope switches. `What if` is preset to 1.42 repeat orders and titled "What if: lost customers would have reordered like the average customer".
3. `Cases`: the same seven columns; every row a formula following Task 1's calculation order, ending in loss, delivered, meets loss target, meets volume target (`IF` on the unrounded value).
4. `Bridge`: the steps from 33.98 to 25.92 by formula from the base column. 5. `Budget`: one-off items by gate, running costs, totals, unspent part of Tk 6 crore.
6. `Checks`: each result beside the Python value (the only pasted results, labelled so), the difference, and OK or CHECK.

- [ ] **Step 1: Write the failing tests** in `workbook/test_workbook.py`:
  - `test_no_hardcoded_results`: every number in `Cases`, `Bridge` and the `Budget` totals is a formula, and those formulas contain no literal except 0, 1 and 10000000.
  - `test_libreoffice_agrees_with_python`: convert a copy with `soffice --headless --convert-to xlsx --outdir <tmp>`, load with `data_only=True`; the six cases match `model.json` within 0.001 crore and 1 order; `What if` gives 26.39 and 1,803,576; every `Checks` row is OK.
  - `test_recalculates_after_a_change`: set the base column's marketing cut to 0.25 and first-time lost to 0.075, convert, expect 27.98 and 1,956,725.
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
- `lib.cjs`: `crore(n)` "Tk 25.92 crore", `tk(n)` "Tk 263" with a true minus sign, `count(n)` "1,927,300", `pct(n, dp)`, `A(text)` (value plus amber tag), `stamp('delivered'|'returned', text)`, `frame(slide, n, total)`, `table(rows, opts)`, `esc`
- `charts.cjs`: `breakEvenDots(groups, line)`, `bridge(steps, target)`
- `NODE_PATH=$(npm root -g) node deck/build.cjs out.pdf`; `NODE_PATH=$(npm root -g) node deck/check.cjs out.pdf`

**Frame:** section 1280 x 720 px (prints 960 x 540 pt), 64 px side margins, left aligned. Top: the tracking line with eight stops in mandate order, the current one filled, with the topic's exact name beneath it; slide 12 shows all eight filled. There is no other label above the headline. Then headline (at most two lines, `text-wrap: balance`), content, and at the foot the source line with the slide number at the right. A proof of slide 1 with these tokens was rendered during planning and reads well (`/tmp/claude-0/s/102042854696/scratchpad/t/cov.html`): text and target table on the left 63%, the two stamps on a carbon-tint panel on the right. Its target fields wrapped badly; keep each value on one line.

**Slide 1, cover.** Topic 0, no tracking line.
- Line: "To the board of Cartly Ltd. from" team name and members.
- Headline: "Stop paying for parcels that come back"
- Sentence: "Cartly Order Trust Engine: one prediction for every order. Will this customer accept the parcel, and come back?"
- Three ruled fields: "Loss, at most Tk 26 crore": 25.92 crore (A). "Deliveries, at least 1.9 million": 1,927,300 (A). "Budget, at most Tk 6 crore": 3.5 crore (A). Under them: "The loss target is met by only Tk 0.08 crore. Slide 9 shows what breaks it. A = our assumption."
- Visual: two large rotated stamps, "Delivered, Cartly earns Tk 63" and "Returned, Cartly loses Tk 200".

**Slide 2, topic 1.**
- Headline: "Cash on delivery sits exactly on the line where orders stop paying"
- Chart: dot plot of share failed, axis 0% to 30%, three blocks (payment, region, customer type), vertical line at 23.95% labelled "Break-even". Direct labels with share failed and result per order: COD 24%, Tk -0.12; prepaid 6%, +47.2; Dhaka 16%, +20.9; Chattogram 21%, +7.8; other districts 26%, -5.4; first-time 28%, -10.6; repeat 17%, +18.3.
- Side: "A delivery earns Tk 63 and a failure costs Tk 200, so orders pay only while fewer than 63 in 263 fail." "Turning a failure into a delivery is worth Tk 263. Stopping a doomed parcel is worth Tk 200." "Together, 1,968,000 cash orders earn nothing."
- Note: "Region and customer type divide the same orders in two ways, so we never combine them."
- Source: "Case sections 2 and 3. Result per order is our calculation."

**Slide 8, topic 6.**
- Headline: "Tk 3.5 crore takes the loss to the target line, with almost nothing to spare"
- Chart (left 60%): waterfall from 33.98 to 25.92: marketing cut -5.60 (A); lost orders that were losing money -0.11 (A); failures turned into deliveries -2.58 (A); doomed parcels stopped -1.05 (A); seller charge -0.33 (A); running costs +1.60 (A). Axis 24 to 35, so the two totals are level lines, not bars; steps are floating bars with signed values. Dashed target line at 26.00.
- Right, budget table: data clean-up and integration 0.60; labelled Bangla data 0.20; seller tool 0.25; app and WhatsApp flow 0.20; trials 0.20; training 0.10; privacy and security review 0.10; contingency 0.35; one-off 2.00; running costs while phasing in, at most 1.50; request 3.50; unspent 2.50, "kept in the bank as runway".
- Under it: "From month 12 it costs Tk 1.60 crore a year, already inside the 25.92: team 0.66, messages 0.19, calls 0.29, address checks 0.16, cloud 0.30."
- Source: "Case sections 3 and 4 for the starting loss and unit costs. A = our assumption. Workings in the financial model."

- [ ] **Step 1: Write `deck/check.cjs`** (exits non-zero with a list of problems). On the PDF: page count equals the slides present and is at most 12; size 960 x 540 pt; `pdffonts` lists only names containing `Archivo` or `AnekBangla` and no Type 3; `pdftotext` has no `undefined`, `NaN`, `null`, `[object`. On the live HTML: no element overflows its slide or parent, no two text blocks overlap, no text under 13 px, headlines at most two lines, every text and background pair at least 4.5:1.
- [ ] **Step 2:** Run it with no slides and see it fail. **Step 3:** Implement `lib.cjs`, `theme.css`, `charts.cjs`, `build.cjs` (`page.pdf({ preferCSSPageSize: true, printBackground: true })` after `document.fonts.ready`) and the three slides. Set `<title>` for the PDF title.
- [ ] **Step 4:** Build to the scratchpad; the check passes with 3 pages.
- [ ] **Step 5: Look at it.** `pdftoppm -r 110 -png`, open each image, then each at quarter size: the headline and main mark must still read. Confirm marks against numbers (the COD dot touches the line; 25.92 sits just under the target line). Remove one decoration.
- [ ] **Step 6:** Commit `add deck system and first three slides`.

---

### Task 4: Remaining nine slides (wave C)

**Required reading:** both skills named in task 3, then `deck/lib.cjs`, `deck/theme.css` and slides 01, 02, 08.

**Files:** Create `deck/slides/03.cjs` to `07.cjs`, `09.cjs` to `12.cjs`, `submission/Cartly-Pitch-Deck.pdf`; extend `deck/charts.cjs`, `deck/theme.css`, `deck/check.cjs`.

**Slide 3, topic 1.** "Fixing failures alone cannot reach the target, so marketing must pay its way too"
- Left bars, per order placed, one Tk scale: earns 8.4; marketing 58.3; salaries and overheads 91.7.
- Right: one bar of all 498,240 failures with 303,000 (61%) marked "must become deliveries to close the Tk 7.98 crore gap, before any running cost".
- "Cartly cannot yet tell which marketing brings customers who return." "Blocking risky customers is not open to us: deliveries are only 1,760 above the floor."
- Source: "Case sections 3 and 5; our calculation."

**Slide 4, topic 2.** "One prediction per order, used twice: before we ship and before we advertise"
- Left diagram: an order enters one engine, which gives two numbers, "chance the parcel is accepted" and "chance the customer returns". Two exits. *Before dispatch:* choose the cheapest useful action. *Before ad spend:* tell Facebook and Google which orders were delivered and likely to repeat, so budgets follow those customers and not orders placed.
- Right, actions table: Ship, Tk 0, the default. Bangla message with buttons, Tk 0.5, for every cash order. Address check, Tk 4, when the likely problem is an unreachable customer. Agent call, Tk 15, only above 25.7% risk on one attempt and 33% at our planned 1.3 attempts. Tk 100 prepayment, taken off the bill, for the riskiest orders only, always a choice.
- Phone message: "আপনার ১,৫০০ টাকার অর্ডারটি আগামীকাল পৌঁছাবে। পার্সেলটি নেবেন তো?" Buttons "হ্যাঁ, নেব", "অন্য দিন চাই", "বাতিল করুন". Caption: "Your Tk 1,500 order arrives tomorrow. Will you take the parcel? Yes, I will / Another day / Cancel."
- "The September trial does not prove that calls work: agents chose whom to call. At face value, 4 points x Tk 263 = Tk 10.5 for a Tk 15 call." "Nobody is permanently blocked. Every hold has a way out: confirm, prepay or talk to a person."
- Source: "Case sections 2 and 4; thresholds are our calculation."

**Slide 5, topic 3.** "Repeat customers carry Cartly; a new one must reorder about ten times to pay back"
- Main visual: ten parcel outlines with 1.4 filled. "Average customer: 1.4 repeat orders a year. Needed: 9.7." Working: Tk 166.7 of marketing per first order (all Tk 14 crore charged to first orders, the highest case) plus Tk 10.6 lost on that order, against Tk 18.3 earned per repeat order.
- Segments (who, size, result per order, what they need, what the engine does):
  - First-time buyers, 35% of orders, 28% fail, -10.6: proof the seller is real; a message with item, date and buttons.
  - Repeat buyers, 65%, 17% fail, +18.3: speed; shipped with no extra step.
  - Other districts, 40%, 26% fail, -5.4: an address a rider can find; landmark check and map pin.
  - Dhaka and Chattogram, 60%, 16% and 21% fail, +20.9 and +7.8: a delivery time that suits them; choose another day.
  - Small sellers, about 4,000, many run from a Facebook page: a one-screen listing check and a clear rule on faults.
- "Why cash: some online sellers took payment and never delivered (case, section 2). More than 90% of online shoppers in Bangladesh prefer cash on delivery (US country commercial guide, March 2026)."
- Source: "Case sections 1, 2 and 4; trade.gov Bangladesh e-commerce guide. Customer type and region overlap."

**Slide 6, topic 4.** "Start simple, prove it on past orders, and only then let it act"
- Sequence of five: (1) Collect four years of orders, app sessions, chats and rider records. (2) Clean: match customers by phone; a language model turns typed Bangla addresses into area, landmark and what is missing. (3) Score: a simple points scorecard first; a tree-based model replaces it only if it ranks past failures better. (4) Decide: chance of failure x effect x value saved, less cost; the highest wins. (5) Learn: log every decision with a reason in Bangla and English, and train on the result.
- Table, data limit and what we do: 70% of customers known only by phone: score the order (address, item, seller, time) and check this group separately. Free-text addresses: Tk 0.20 crore of labelled Bangla examples (A). Couriers send status only: treat their reasons as unverified. No data scientist: 3 hires build it, 14 engineers connect it, the analyst owns measurement.
- "Off, watch, auto: every action starts in watch, recording what it would do without doing it. A small random group always gets no action, so we can measure the effect." "Never used: name, religion, gender. A score expires after 90 days (A). Failures and holds are reviewed by district every month." "Slow phones: buttons, no typing, SMS if WhatsApp fails."
- Source: "Case section 4; design choices are ours."

**Slide 7, topic 5.** "Each rescued order is worth Tk 263, and every simpler fix misses a target"
- Left, "Where the money comes from, a year at month 12" (all A): 98,116 failures turned into deliveries x 263 = 2.58; 52,289 doomed parcels stopped x 200 = 1.05; marketing that brought few returning customers 5.60; Tk 100 from sellers on proven faults 0.33; running cost -1.60. "Contribution per order placed rises from Tk 8.4 to Tk 25.0. Commission stays 12%. Customers pay no new fee."
- Right, alternatives (option, what happens): Call every COD buyer: at face value worth Tk 14.0 an order, costs Tk 15 or more. Prepayment only: if more than 19% of COD buyers leave, volume misses 1.9 million. Block the riskiest 20%: about 205,000 good deliveries lost, volume 1.70 million, and it breaks the fairness rule (A: that group holds 40% of failures). Cut 40% of marketing without a score: if 40% of first-time orders go with it, deliveries fall to 1.74 million (A). Bangla support chatbot: all support on delivered orders costs Tk 2.28 crore, under a third of the gap.
- Source: "Case sections 3 and 4; our calculation."

**Slide 9, topic 6.** "If our actions work a quarter less well, we miss: so we test before we spend"
- Left, six cases from `m.cases`: loss, deliveries, and met or missed for each target in words as well as colour. Show "cut loses 20%" as 26.00 with "just misses".
- Right, three rows (assumption, test on Cartly's data, stop rule):
  1. Actions before dispatch turn failures into deliveries. Randomised trial, 40,000 COD orders, all regions, five groups of 8,000 including no action (about 7,200 each detects 2 points from 24%). Drop an action that lowers failures by under 2 points or lowers deliveries per 100 orders. All actions together must reach about 6 points in the live stage; below that we tell the board the target moves.
  2. The weakest 40% of marketing brings about 12% of first-time orders. Ads held back by district, first reading at 6 weeks on delivered and repeat orders, held to month 9 because reorders take longer. Restore spending where deliveries fall more than planned.
  3. Past data can rank risk. Train on older years, test on the latest months including Eid; the riskiest 20% of COD orders must hold at least 40% of failures; phone-only customers checked separately. If it fails, send the message to everyone and build no further.
- Foot: "40,000 orders is about one week of cash orders." Source: "A = our assumption. Case section 2 for the 24%."

**Slide 10, topic 7.** "Money is released at five gates, and a failed test stops the next one"
- Top band, five columns from `m.budget.gates`, starting January 2027 (A): 0-2 data and backtest, watch only, 0.80. 2-4 randomised trial, after Eid-ul-Fitr (about 10 March), 0.95. 4-6 Dhaka and Chattogram on auto, after Eid-ul-Adha (about 17 May), 0.40. 6-9 all districts, marketing moved, 0.65. 9-12 seller checks, full run, 0.70. Under each, what must be true to go on: privacy review signed and assumption 3 holds; assumption 1 holds; live results match the trial; assumption 2 holds; annualised loss reported against Tk 26 crore.
- Bottom, six board risks (risk and sign, what we do, owner):
  1. No margin: results 2.2% weaker than planned miss the loss target. Forecast shown at every gate, so the board hears early. Chief executive.
  2. The marketing cut loses people who would have come back: the target breaks at 0.24 repeat orders per lost customer, and the average is 1.4. Cut only where the district test passes. Head of marketing.
  3. Checks annoy good customers: 12,300 lost good orders use up the margin. Message first, one tap, always a way out; compare with the no-action group. Head of operations.
  4. Unfair treatment or misuse of data. Monthly review by district, reasons and overrides logged, only needed data kept, review under Bangladesh's data protection rules before gate 1. Legal.
  5. We cannot hire in time. The scorecard runs without the new hires; recruiting starts in month 0. Head of technology.
  6. Sellers resist the Tk 100 charge: without it the loss is Tk 26.25 crore. Proven faults only, photo evidence, a warning first, an appeal. Head of seller relations.
- Source: "Gate amounts, dates and owners are our assumptions. Eid dates depend on the moon."

**Slide 11, topic 8.** "The same score gets cheaper with volume and opens the next decisions"
- Before and after: contribution per order placed Tk 8.4 to Tk 25.0 (A); running cost per order Tk 7.0, about Tk 4.9 at double the orders if team and cloud stay the same size (A); cash lasts 17 months at today's loss, about 22 at the month-12 loss (A).
- "Why it holds at Eid": messages need no extra staff; calls go only where they are worth most; tested on past Eid months.
- Later options, "not in our numbers": seller quality score; the best courier for each area; instalments for proven customers; a service for small Facebook sellers after month 12 (at least 50,000 business pages, US country commercial guide, March 2026).
- "This does not make Cartly profitable on its own. It buys time and makes each order worth keeping."
- Source: "Our calculation; trade.gov Bangladesh e-commerce guide."

**Slide 12, AI use.** "How we used AI tools to prepare this submission"
- Table (work, tool, how it was checked): Reading the case, checking figures, planning: Claude Opus 5.6 in Claude Code: every derived figure recalculated by code from the case tables. Financial model, workbook, deck and summary drafts and layout: Claude Sonnet in Claude Code: automatic tests against fixed expected results, then read by the team. Demo code and made-up orders: Claude Sonnet: labelled synthetic, never used as evidence here.
- "The team chose the single priority and the assumptions, read every page and answers for the work." **The owner confirms this is true before submission.**
- "Reused work: the demo adapts interface components and decision-log patterns from SalesBondhu, an earlier product built by our team member Tasfiq Tasin. No client data or branding was copied."
- "Outside source: US country commercial guide for Bangladesh, March 2026. All other figures come from the official case or are marked as our assumptions."
- Write the Sonnet version shown in your own environment.

- [ ] **Step 1:** Add to `deck/check.cjs`: exactly 12 pages; topics run 0,1,1,2,3,4,5,6,6,7,8,ai; slides 2 to 11 have a source; the text contains 25.92, 1,927,300, 303,000, 23.95%, 26.79, 3.5 and "SalesBondhu"; `A(...)` is used for every value taken from an `inputs` entry of kind `assumption`, `base`, `budget` or `cases`. Run it and see it fail.
- [ ] **Step 2:** Slides 3 to 7: build, render, look, fix. **Step 3:** Slides 9 to 12: the same. If a slide cannot hold its content at the minimum sizes, shorten sentences; never shrink type or drop a number.
- [ ] **Step 4:** Write `submission/Cartly-Pitch-Deck.pdf`; the check passes; file under 10 MB.
- [ ] **Step 5: Look at all 12 images** at 110 dpi and one contact sheet. Read every word once for typos and once against the case. Compare the Bangla letter by letter with the text above. Neighbouring slides must not share a layout.
- [ ] **Step 6:** Commit `add full pitch deck`. Send the slide 4 image to the Bangla reviewer.

---

### Task 5: Executive summary, exactly two pages (wave B)

**Files:** Create `summary/content.py`, `summary/build_summary.py`, `summary/test_summary.py`, `submission/Cartly-Executive-Summary.docx`, `submission/Cartly-Executive-Summary.pdf`.

**Interfaces (consumes):** `finance/out/model.json`, `team.json`.

**Format:** A4, 25.4 mm margins, Times New Roman 12 pt everywhere including headings (bold, same size), justified, double line spacing, no space before or after, widow control off, headings keep with next. No table, header, footer or footnote.

**Word budget, measured on this machine:** 611 words in this shape filled 26 lines on page 1 and 19 on page 2. Word fits 25 lines a page. So aim for 590 to 640 words in total and 18 to 22 lines on page 2 in LibreOffice.

| Part | Words | Must say |
|---|---|---|
| Title, bold | 6 | "Cartly Order Trust Engine: Executive Summary" |
| Team line | up to 14 | Team name and members |
| **The problem** | 135 | Loss Tk 33.98 crore. One order in five fails; 95% of failures are cash on delivery. +63 delivered, -200 failed, so break-even is 23.95% failed; COD fails 24% and earns nothing. First-time customers fail 28% and lose Tk 10.6 before marketing. Marketing is Tk 14 crore and nobody knows which part brings customers back. Failures alone would need about 303,000 rescues, 61% of them. Blocking people fails the volume floor: only 1,760 orders of room. |
| **The plan** | 170 | One AI engine, one question per order: will this customer accept the parcel, and come back? Before dispatch it picks the cheapest useful action (ship, Bangla message, address check, call, Tk 100 prepayment off the bill). Before advertising it steers money to customers likely to accept and return. No permanent block, a way out of every hold, staff can override. The September trial is not proof: agents chose whom to call, and at face value it is Tk 10.5 of value for a Tk 15 call. So we start by watching, then a randomised trial. Existing 14 engineers plus three hires. |
| **The cost** | 75 | About Tk 3.5 crore of Tk 6 crore, at five gates: 2.0 once, at most 1.5 running costs while phasing in. Tk 1.60 crore a year from month 12, already in the loss below. The rest stays as runway. |
| **The return** | 110 | Base case, on our assumptions: Tk 25.92 crore and about 1,927,000 deliveries, all three targets met, the loss by only Tk 0.08 crore. A quarter weaker: 26.79. Half: 27.66. Without the Tk 100 charge to sellers on proven faults: 26.25. We say this openly. |
| Second paragraph of The return | 95 | The three assumptions, one clause each with its test: 40,000-order randomised trial; advertising held back by district, first read at six weeks; past-data test that the riskiest fifth holds at least 40% of failures. The marketing cut fails if lost customers would each have placed even one more order in four. A failed test stops the money behind it. Ask: approve the first gate, Tk 0.80 crore. |

- [ ] **Step 1: Write the failing checks:** the docx has only `Times New Roman` in every run, style and `w:rFonts` slot (ascii, hAnsi, cs, eastAsia) and no theme font on Normal; 12 pt, justified, line spacing 2.0 on every paragraph; core properties carry the team name and title, not `python-docx`; the LibreOffice PDF has exactly 2 pages with 24 to 26 text lines on page 1 and 18 to 22 on page 2; the text contains 33.98, 23.95%, 25.92, 26.79, 27.66, 3.5, 1.60 and "our assumption"; no em dash.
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
| `tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json`, `postcss.config.js`, `eslint.config.js`, `src/test/setup.ts` | remove `google.maps` types, the `api/` include, `public-mock` |
| `tailwind.config.ts`, `src/styles/index.css` | keep the token names, replace every value; remove `sos`, `--age-*`, map and Google rules, all brand comments; keep the focus ring and reduced-motion block |
| `src/lib/utils.ts`, `src/lib/format.ts`, `src/i18n/lang.tsx`, `src/theme/ThemeProvider.tsx`, `ThemeToggle.tsx`, `public/theme-init.js` | storage keys `cartly.lang`, `cartly.theme`; default language English; in `format.ts` keep number, taka and percent helpers only |
| `src/components/DataTable.tsx`, `Kpi.tsx`, `StatusBadge.tsx`, `LanguageToggle.tsx`, `ErrorBoundary.tsx`, `src/components/layout/Page.tsx` | drop `monthPacePercent` |
| `src/components/ui/`: `button`, `checkbox`, `dialog`, `drawer`, `tabs`, `tooltip`, `skeleton` | in `drawer` drop the map comment and fullscreen handling |
| `src/domain/status.ts` | only `Tone`, `T`, `StatusView`, `TONE_CLASSES`, `TONE_DOT` |

Rewrite `Shell.tsx` and `nav.ts` in about 100 lines from the originals' structure: sidebar on wide screens, bottom bar of four items under 768 px, skip link; no auth, search, scope bar, SOS, account menu or `BrandStrip`. Write a new `package.json` with only the packages used (no `engines`, MSW, react-query, recharts or `@types/google.maps`; charts are small SVGs). Never copy `public/brand/`, `favicon.png`, `api/`, `vercel.json`, `.env.example`, `src/mocks/`, `src/features/` or `docs/`.

**Interfaces.** Consumes `engine/out/*.json` and `finance/out/model.json`, copied by `npm run data` into `web/public/data/`. Produces `src/domain/policy.ts` `choose(input, cfg): Decision`, the same rules as `engine/policy.py`.

**New files:** `src/domain/types.ts`, `policy.ts`, `src/data/useData.ts`, `src/state/PolicyState.tsx` (modes, thresholds and override log, in `sessionStorage`), `src/components/SyntheticBanner.tsx`, and four pages with `HashRouter`:
1. `OverviewPage`: three targets against the chosen case, the loss waterfall with a "show as table" switch, the six cases, and "met by only Tk 0.08 crore".
2. `OrdersPage`: filters (area, action, risk), table (order, area, amount, risk, action, value in Tk, mode); a drawer with the reasons, the value of each action, and an override that needs a reason and joins the log.
3. `PolicyPage`: off / watch / auto per action; cost, effect and prepayment floor as sliders with number fields; live counts and value per 1,000 orders on the sample. Note: "This sample does not reproduce the financial model."
4. `MarketingPage`: campaigns ranked by predicted returning customers per Tk, a control for the share cut, and the first-time orders lost with it.

**Copy.** Banner: "Synthetic data: no real customers or orders" / "কৃত্রিম ডেটা: কোনো আসল গ্রাহক বা অর্ডার নেই". Ship "পাঠিয়ে দিন", Message "মেসেজে নিশ্চিত করুন", Address check "ঠিকানা যাচাই", Call "ফোন করুন", Prepayment "৳১০০ অগ্রিম", Off "বন্ধ", Watch "শুধু দেখবে", Auto "নিজে করবে".

- [ ] **Step 1: Write the failing tests** (Vitest): `policy.test.ts` runs all of `policy_cases.json`, matching action and value within 0.01; all actions off gives Ship; moving Call from watch to auto on `PolicyPage` changes the executed count; opening a prepaid order shows Ship with a reason; an override without a reason is refused and with one appears in the log; the banner is on all four routes in both languages; a failed data load shows an error with Retry.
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
  - cross-document: 25.92, 1,927,300 (or "about 1,927,000" in the summary), 3.5, 1.60, 26.79 and 27.66 agree with `model.json` in every file that shows them; a mismatch names the file and the old number
  - no `[TEAM NAME]`, `team.json` filled; `aqua|elite` nowhere in tracked files except `docs/superpowers` and this script; no em dash in deck or summary text
  - every commit is by Tasfiq Tasin with no `Co-Authored-By` or "Generated with" line
- [ ] **Step 2: Prove it can fail:** change one number in a scratch copy of the deck text; the cross-document line must fail and name the deck.
- [ ] **Step 3: Fresh full verification:** `python3 -m pytest -q`; in `web/`, `npm run typecheck && npm run lint && npm test && npm run build`; rebuild deck, summary and workbook and rerun their checks.
- [ ] **Step 4: Check the case rules by eye.** Read case sections 5 and 6 beside the final images: every deck page, both summary pages, each workbook sheet, the demo screenshots. List each rule with the page that satisfies it.
- [ ] **Step 5: Write `README.md`**, under 80 lines: what this is; the four outputs; how to rebuild each; where the numbers come from; "Demo data is synthetic"; AI use in the same words as slide 12; reuse from SalesBondhu; the owner's steps below.
- [ ] **Step 6:** Run the check; only OWNER lines may remain. Commit `add submission check and readme`. The coordinator then opens the draft pull request.

---

## Owner steps before 24 December, 11:59 PM

1. Decide F1: keep 25.92, or extend the messages to prepaid orders (25.96, `message_prepaid` in `finance/model.py`), then rebuild all documents.
2. Give the team name and members for `team.json`.
3. Confirm every sentence on slide 12 is true, above all what the team itself decided and checked.
4. Read the Bangla message on slide 4.
5. Export the summary PDF from Word and rerun the check.
6. Submit the deck PDF and the summary. The workbook and demo are not asked for; keep them for the finale on 28 December.
