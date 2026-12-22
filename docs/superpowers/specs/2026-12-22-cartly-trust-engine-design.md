# Cartly Order Trust Engine: design

Owner: Tasfiq Tasin. Deadline: 24 Dec 2026, 11:59 PM Bangladesh time. Finale: 28 Dec.
Status: approach approved in conversation on 22 Dec. Numbers marked (A) are our assumptions, not case data.

## Intent
Win BEYOND INTELLIGENCE 2026 (IEEE BRACU). We advise Cartly's board on one priority that cuts losses with AI.
Source of truth: `docs/case/BI2026-Official-Business-Case.pdf`. Scoring: problem 15, AI solution 20, business model
and market 15, finance and assumptions 15, implementation and risk 15, scalability 10, clarity 10.

## Deliverables
1. `submission/Cartly-Pitch-Deck.pdf`: at most 12 slides, 16:9, the eight mandate topics IN ORDER, last slide = AI use.
2. `submission/Cartly-Executive-Summary.docx` and `.pdf`: exactly 2 pages, Times New Roman 12 pt, justified, double
   spacing. Covers problem, plan, cost, expected return.
3. `submission/Cartly-Financial-Model.xlsx`: live formulas, inputs in one sheet, base and stress cases.
4. `web/`: working demo on synthetic data. Not required by the rules.
1 and 2 are scored, so they rank above 3 and 4. If time runs short, cut the demo first.

## The one idea
A single prediction per order: *will this customer accept the parcel, and come back?* Used in two decisions.
- **Decision 1, before dispatch:** the cheapest useful action for each COD order.
- **Decision 2, before ad spend:** pay for customers predicted to accept and return, not for orders placed.
It is one engine with two uses, never "a list of AI ideas".

## Facts from the case that carry the argument (all recomputed)
- Delivered +Tk 63, failed -Tk 200. Break-even failure rate = 63/263 = 23.95%. COD fails 24%: Tk -0.12 per order.
- Per order placed: prepaid +47.2, repeat +18.3, first-time -10.6, Dhaka +20.9, Chattogram +7.8, other districts -5.4,
  all +8.4. Marketing costs Tk 58 per order placed.
- Turning a failure into a delivery is worth Tk 263. Stopping a doomed order before dispatch is worth Tk 200.
- Target gap = 33.98 - 26 = Tk 7.98 crore plus running costs. With zero running costs, failures alone would need
  303,422 conversions, 61% of all failures. So failures alone will not get there; marketing must contribute.
- September trial: 14% vs 18% is not causal (agents picked larger orders, Dhaka only). Even at face value,
  4 points x Tk 263 = Tk 10.5 of value for a Tk 15 call. Calling needs a 5.7-point drop to pay.
- Volume headroom is only 1,760 orders (1,901,760 vs 1,900,000), so blocking customers fails the volume target.
- Region and customer type are two cuts of the same orders: never multiply or add them.
- The reasons sample covers all failures (COD and prepaid), 10,000 random. Prepaid's 6% partly reflects who prepays.

## Action policy
For each order: expected value = p(fail) x relative effect x value saved - cost. Pick the highest positive value, else ship.

| Action | Cost Tk | Relative effect (A) | Notes |
|---|---|---|---|
| Ship | 0 | 0 | default |
| WhatsApp/SMS confirmation in Bangla | 0.5 per message | to be set in config | buttons first, no typing |
| Address check | 4 | aimed at unreachable failures | landmark text, pin |
| Agent call | 15 | 0.222 (= 4/18, trial at face value, an upper bound) | pays only when p(fail) >= 25.7% |
| Small prepayment (Tk 100 bKash/Nagad, deducted from the bill) | 0 | highest-risk orders only | choice offered, order held not blocked |

Fairness rules: no permanent block; every action has a reason in Bangla and English; a hold always has a way out
(confirm, prepay, or talk to a person); staff can override and overrides are logged; no use of religion, gender or name;
risk by district is monitored for unfair impact; a score expires after 90 days (A).
Modes per action: off / watch / auto. Everything starts in watch.

## Financial model (single source: `finance/model.py`; the xlsx, deck, summary and demo all read its output)
Marketing cut is applied first, then failure effects on the smaller base.

| Input (A) | Base |
|---|---|
| Marketing cut | 40% of Tk 14 crore |
| First-time orders lost through the cut | 12% of 840,000, failing at 28% |
| Unreachable failures turned into deliveries | 35% |
| Refusals prevented | 25%, half delivered and half cancelled before dispatch |
| Wrong/damaged prevented (seller and listing checks) | 30%, delivered |
| Fake orders stopped before dispatch | 45%, cancelled |
| Seller pays Tk 100 on proven seller-fault failures | 50% of the remaining ones |
| Team: 2 ML engineers, 1 data scientist | Tk 0.66 crore a year |
| Messages | 2 per COD order, Tk 0.5 |
| Calls | 150,000 orders x 1.3 attempts x Tk 15 |
| Address checks | 400,000 x Tk 4 |
| Cloud, model API and monitoring | Tk 0.30 crore a year |

Expected base output (tests pin these, tolerance 0.01 crore / 1 order): loss 25.92; delivered 1,927,300; running costs
1.60; shipped-order failure rate 14.2%; contribution 5.75; seller recovery 0.33.

| Case | Loss, Tk crore | Delivered |
|---|---|---|
| Base | 25.92 | 1,927,300 |
| Failure effects 25% weaker | 26.79 | 1,902,771 |
| Failure effects half | 27.66 | 1,878,242 |
| Marketing cut only 25% (7.5% orders lost) | 27.98 | 1,956,725 |
| Cut loses 20% of first-time orders | 26.00 | 1,874,988 |
| No marketing change | 31.40 | 2,005,768 |
We say openly that the base case clears the target by only Tk 0.08 crore and that stress cases miss it.

12-month budget (A): about Tk 3.5 crore asked, in gates; the rest of the Tk 6 crore stays unspent because it is runway.
One-off about 2.0 (data clean-up and integration 0.60, labelled Bangla address/listing data 0.20, seller tool 0.25,
app and WhatsApp flow 0.20, trials 0.20, training 0.10, privacy and security review 0.10, contingency 0.35);
running costs during the ramp about 1.5 at most.

## Three assumptions and their tests (before full budget)
1. Pre-dispatch actions turn failures into deliveries. Test: randomised trial, 40,000 COD orders, all regions, random
   control group. About 7,200 orders per arm detect a 2-point change from 24%. Stop if the drop is under 2 points.
2. The weakest 40% of marketing brings only about 12% of first-time orders. Test: district-level ad holdout for 6 weeks,
   judged on delivered and repeat orders. Stop cutting where delivered orders fall more than planned.
3. Past data can rank risk: the riskiest 20% of COD orders hold at least 40% of failures. Test: train on older years,
   test on the most recent months, including Eid; check the phone-only 70% separately.

## Roadmap
Months 0-2 data and backtest (watch only); 2-4 randomised trials; 4-6 Dhaka and Chattogram auto; 6-9 all districts and
marketing reallocation; 9-12 seller checks and full run. Each gate releases money. Avoid launching in the Eid peak.
Team: existing 14 engineers integrate; 3 hires build models; data analyst owns measurement.

## Scalability
Same score extends to seller quality, courier choice, instalments or credit later; each new order improves it; could be sold
to small Facebook sellers as a service after month 12. Mark as later options, not in the numbers.

## Demo
- `engine/` (Python): synthetic orders calibrated to the case's marginals (payment, region, customer type, reasons), a
  time-split model with calibrated probabilities, the policy above, and JSON export. Every screen and file says
  "Synthetic data". Synthetic accuracy is never quoted as evidence in the deck or summary.
- `web/` (React, Vite): static, no backend. Screens: Overview (targets, loss bridge), Order queue (risk, action, reasons,
  override), Policy (modes and thresholds, live effect), Marketing (spend by predicted repeat value). Bangla and English.

## Reuse from SalesBondhu (same owner)
Read-only sources: `/home/user/salesbondhu-mobile-web`, `/home/user/salesbondhu-mobile/backend/app/agents`.
Copy only what is needed: UI primitives, layout, data table, KPI, status tones, language toggle, theme, format helpers;
patterns for modes, decision log and bilingual reasons. Never copy: client names (Aqua, Elite), logos, client data, real
people, URLs, env files, GPS/SOS/duty features, Git history. Disclose the reuse on the final slide.

## Working rules
- Commits authored as Tasfiq Tasin with no AI attribution lines (owner's rule). AI use is disclosed on the final slide.
- Never edit the SalesBondhu repos.
- Plain words. Every assumed number is labelled as an assumption where used.
- Work must be defensible live: the team answers questions on 28 December.
