# Cartly Order Trust Engine: design

Owner: Tasfiq Tasin. Deadline: 24 Dec 2026, 11:59 PM Bangladesh time. Finale: 28 Dec.
Status: strategy revised on 22 Dec after the plan review (25% ad cut plus a Tk 20 cash fee). Numbers marked (A) are our
assumptions, not case data.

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
- **Decision 1, before dispatch:** the action worth most after its cost, for each order.
- **Decision 2, before ad spend:** pay for customers predicted to accept and return, not for orders placed.
It is one engine with two uses, never "a list of AI ideas".

**Beside it, one price change.** Cash orders pay a Tk 20 fee on delivery; prepaid orders pay none. It belongs to the
business model, not to the AI. Say plainly: the fee is pricing, not AI, and without it the plan misses the loss target
(28.62). Never imply the engine alone reaches the target. Equally true: the same ad cut and fee without the engine
also miss, even losing no more buyers than the plan assumes (27.60, and only 1.82 million deliveries).

## Facts from the case that carry the argument (all recomputed)
- Delivered +Tk 63, failed -Tk 200. Break-even failure rate = 63/263 = 23.95%. COD fails 24%: Tk -0.12 per order.
- Per order placed: prepaid +47.2, repeat +18.3, first-time -10.6, Dhaka +20.9, Chattogram +7.8, other districts -5.4,
  all +8.4. Marketing costs Tk 58 per order placed.
- Turning a failure into a delivery is worth Tk 263. Stopping a doomed order before dispatch is worth Tk 200.
- Target gap = 33.98 - 26 = Tk 7.98 crore plus running costs. With zero running costs, failures alone would need
  303,422 conversions, 61% of all failures. So failures alone will not get there: ads and cash orders must contribute.
- With a Tk 20 fee, a COD order at a 24% failure rate earns Tk 15.1 instead of losing 0.12, and pays its way up to a
  29.3% failure rate (83/283). The fee is 1.3% of what an average order costs the customer (20 / 1,550).
- September trial: 14% vs 18% is not causal (agents picked larger orders, Dhaka only). Even at face value,
  4 points x Tk 263 = Tk 10.5 of value for a Tk 15 call. Calling everyone needs a 5.7-point drop to pay.
- Today's deliveries are only 1,760 above the 1.9 million floor, so blocking customers fails the volume target.
- The average customer placed 1.42 repeat orders last year (1,560,000 / 1.1 million).
- Region and customer type are two cuts of the same orders: never multiply or add them.
- The reasons sample covers all failures (COD and prepaid), 10,000 random. Prepaid's 6% partly reflects who prepays.

## Action policy
For each order: expected value = p(fail) x relative effect x value saved - cost. Pick the highest positive value, else ship.

| Action | Cost Tk | Relative effect (A) | Notes |
|---|---|---|---|
| Ship | 0 | 0 | default, and always for prepaid orders |
| WhatsApp/SMS confirmation in Bangla | 0.5 per message | 0.08 | buttons first, no typing |
| Address check | 4 | 0.35 of unreachable failures | landmark text, pin |
| Agent call | 15 per attempt | 0.222 (= 4/18, trial at face value, an upper bound) | pays above 25.7% risk if one attempt is enough, 33.4% at the 1.3 attempts we plan for |
| Small prepayment (Tk 100 bKash/Nagad, deducted from the bill) | 0 | 0.45, value saved Tk 200 | risk of 60% or more only; choice offered, order held not blocked |

- Two standard messages (confirmation, delivery-day reminder) go to every order, cash and prepaid; the finance model
  charges for them.
- The engine values a rescued order at Tk 263 and leaves the Tk 20 fee out. That is the cautious choice: with the fee a
  rescued cash order is worth Tk 283.

Fairness rules: no permanent block; every action has a reason in Bangla and English; a hold always has a way out
(confirm, prepay, or talk to a person); staff can override and overrides are logged; no use of religion, gender or name;
risk by district is monitored for unfair impact; a score expires after 90 days (A). The fee is the same for every cash
customer whatever the score, is shown before checkout and is never added at the door.
Modes per action: off / watch / auto. Everything starts in watch.

## Financial model (single source: `finance/model.py`; the xlsx, deck, summary and demo all read its output)
Order of effects: ad cut, then fee, then failure effects on the remaining failures.

| Input (A) | Base |
|---|---|
| Ad cut | 25% of Tk 14 crore |
| First-time orders lost through the cut | 6% of 840,000 = 50,400, failing at 28% |
| Repeat orders each lost customer would have placed | 0.355 (a quarter of the 1.42 average, because the cut targets spending predicted to bring people who do not return), failing at 17% |
| Cash fee | Tk 20 on each delivered COD order |
| COD orders the fee drives off | 2%, failing at 24% |
| Unreachable failures turned into deliveries | 30% |
| Refusals prevented | 20%, half delivered and half cancelled before dispatch |
| Wrong/damaged prevented (seller and listing checks) | 25%, delivered |
| Fake orders stopped before dispatch | 40%, cancelled |
| Seller pays Tk 100 on proven seller-fault failures | 50% of the remaining ones |
| Team: 2 ML engineers, 1 data scientist | Tk 0.66 crore a year |
| Messages | 2 per order, all orders, Tk 0.5 |
| Calls | 150,000 orders x 1.3 attempts x Tk 15 |
| Address checks | 400,000 x Tk 4 |
| Cloud, model API and monitoring | Tk 0.30 crore a year |

Expected base output (tests pin these, tolerance 0.01 crore / 1 order): loss 25.69; delivered 1,904,143; running costs
1.64; fee income 3.00; shipped-order failure rate 15.3%; contribution before the fee 5.11; seller recovery 0.35.

What each lever gives, Tk crore: ad cut chosen by the engine 3.52; cash fee 3.00; actions before dispatch 2.45; seller
checks and charge 0.97; running costs -1.64. Total 8.30, from 33.98 to 25.69 (rounded).

| Case | Loss, Tk crore | Delivered | Loss target | Volume target |
|---|---|---|---|---|
| Base | 25.69 | 1,904,143 | met | met |
| Failure effects 25% weaker | 26.46 | 1,883,497 | missed | missed |
| Failure effects half | 27.23 | 1,862,851 | missed | missed |
| Lost customers would have reordered like the average | 25.92 | 1,858,701 | met | missed |
| Fee drives off 4% of COD orders | 25.80 | 1,873,475 | met | missed |
| Ad cut loses 10% of first-time orders | 25.81 | 1,868,649 | met | missed |
| No seller charge | 26.04 | 1,904,143 | missed | met |
| No cash fee | 28.62 | 1,934,812 | missed | met |
| No ad cut | 29.01 | 1,957,385 | missed | met |

We say openly: the base case meets all three targets with only Tk 0.31 crore and 4,143 deliveries to spare, and every
stress case misses at least one. Deliveries are the tighter target.

| What breaks it | Plan | Volume target breaks at | Loss target breaks at |
|---|---|---|---|
| Failure effects weaker than assumed | 0% | 5.0% weaker | 10.2% weaker |
| COD orders the fee drives off | 2% | 2.3% | 7.7% |
| First-time orders lost to the ad cut | 6% | 6.5% | 16.5% |
| Repeat orders per lost customer | 0.355 | 0.45 | 1.81 |
| Good orders put off by our checks | none counted | 4,143 | 39,811 |

Two more things we say openly. The effect sizes are ambitious: we assume actions before dispatch prevent 22% of all
failures, which is what the September calls suggest at face value for called orders only, and we plan to call about 8% of
cash orders. And fee income assumes nobody switches to prepaid: if more than 10.5% of paying cash deliveries switched and
still failed as often, the loss target would be missed. A switch pays for itself when that customer fails about 6 points less.

12-month budget (A): about Tk 3.5 crore asked, in gates; the rest of the Tk 6 crore stays unspent because it is runway.
One-off about 2.0 (data clean-up and integration 0.60, labelled Bangla address/listing data 0.20, seller tool 0.25,
app, WhatsApp and fee display 0.20, trials 0.20, training 0.10, privacy and security review 0.10, contingency 0.35);
running costs during the ramp about 1.5 at most.

## Entry gate, then three assumptions and their tests (before full budget)
**Entry gate, months 0-2: past data can rank risk.** The riskiest 20% of COD orders must hold at least 40% of failures.
Train on older years, test on the most recent months, including Eid; check the phone-only 70% separately. If it fails,
send the standard messages to everyone and build no further.

Stop rules are set by what the plan needs, not only by what a test can detect.
1. **Actions before dispatch turn failures into deliveries.** Randomised trial, 40,000 COD orders, all regions, five groups
   of 8,000: no action, message, message plus address check, message plus call, engine's choice (about 7,200 per group
   detects 2 points from 24%; each reads its effect to about 1.3 points either way, so the live stage must confirm a pass). The plan assumes 5.3 fewer failures and 3 more deliveries per 100 orders. Pass: at least 5
   fewer failures. Below 5 the volume target is missed: do not cut ads further, and tell the board. Separately, drop any
   action worth less than it costs.
2. **The fee drives off no more than 2% of COD orders.** Randomised fee test: for one month outside Eid, half of shoppers
   (split by phone number) see the fee. About 82,000 orders per group reads the loss to within about half a point (A: 80%
   of shoppers finish checkout). Above 2.3% deliveries fall under the floor, and the board chooses between the loss and
   volume targets; above 7.7% both are missed and the fee is dropped.
3. **The ad cut loses no more than 6% of first-time orders, and mostly people who would not return.** Ads held back in
   matched districts from month 2, first reading at six weeks for orders, held to month 9 because the average customer
   reorders only 1.42 times a year. Restore spending if first-time orders fall more than 6.5%, or if the customers lost
   were reordering at more than 0.45 a year.

## Roadmap
Months 0-2 data and backtest (watch only), entry gate; 2-4 randomised action trial and fee test, ads held back in test
districts; 4-6 Dhaka and Chattogram auto, fee live everywhere if it passed; 6-9 all districts, ad cut widened; 9-12 seller
checks and full run. Each gate releases money. Starting in January 2027 (A), tests start after Eid-ul-Fitr (about 10 March)
and launch follows Eid-ul-Adha (about 17 May). Team: existing 14 engineers integrate; 3 hires build models; data analyst
owns measurement.

## Scalability
Same score extends to seller quality, courier choice, instalments or credit later; each new order improves it; could be sold
to small Facebook sellers as a service after month 12. Mark as later options, not in the numbers.

## Demo
- `engine/` (Python): synthetic orders calibrated to the case's marginals (payment, region, customer type, reasons), a
  time-split model with calibrated probabilities, the policy above, and JSON export. Every screen and file says
  "Synthetic data". Synthetic accuracy is never quoted as evidence in the deck or summary.
- `web/` (React, Vite): static, no backend. Screens: Overview (targets, loss bridge by lever, cases), Order queue (risk,
  action, reasons, override), Policy (modes and thresholds, live effect), Marketing (spend by predicted repeat value).
  Bangla and English.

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
