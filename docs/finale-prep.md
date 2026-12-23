# Finale prep: the questions to expect

For Tasfiq and Arafat. Private: do not submit this.

**The whole plan in one breath:** Cash orders earn almost nothing because one in four comes back. Before we ship, one engine picks the action worth most after its cost, and it shows which ads bring customers who return. With a Tk 20 cash fee and seller checks, the loss falls from Tk 33.98 crore to 25.69. The margin is thin, so every step has a test that can stop it.

## The five hardest questions

**1. Where does "22% fewer failures" come from?**
It is our assumption: we prevent 30% of unreachable failures, 20% of refusals and 40% of fake orders. That is about what September's calls suggest at face value, but we would call only 8% of cash orders. If our actions work 5% less well, we miss the delivery target, so a trial on 70,000 cash orders comes before rollout: all regions, at random, 20,000 with no action, 20,000 with the engine's choice and 10,000 with each of three fixed actions. Engine against no action reads to about 0.8 points either way (95%, if 24% fail against 19%). We stop if it shows under 5 fewer per 100.

*Follow-up: "Has anyone achieved this?"* GoKwik, an Indian company that sells a returns tool, publishes case studies of fewer returned cash orders: 12.6% (Hopscotch), 15.5% (FanCode) and about 56% (FanCode, during a fake-order surge). This is weak evidence. It comes from the seller of the tool, there were no control groups, and the shops could also refuse cash to risky buyers, which we will not. Outside the surge, both results are below our 22%. Say it supports the idea and does not replace Cartly's own trial.

> **Know this before you go in.** The plan needs at least 5 fewer failures per 100 cash orders. Our own rough estimate (`engine/estimate.py`), with calls held at our planned 8%, depends on how much of the failure sits in the riskiest orders. If the riskiest 20% hold 40%, the first test's pass line, it gives about 3.1 to 4.4 fewer per 100, short of the 5 we need. It reaches 5 only when they hold roughly 44 to 51%. So passing the first test does not show the plan will reach 5; only the trial does. At 4.4 the loss is about Tk 26.1 crore with 1.89 million deliveries, and at 3.1 it is about Tk 26.7 crore with 1.88 million. Both miss. Slide 9 shows this estimate, so expect a question on it. The honest answer: "We do not know yet. It depends on how much of the failure sits in the riskiest orders. If the riskiest 20% hold 40%, our rough estimate is 3.1 to 4.4 fewer per 100, and we need 5. Only the trial can tell, so money is released gate by gate, starting with Tk 0.80 crore." The estimate uses assumed effects and made-up risks, so it is not evidence. Never say the demo proves the effect; its data is made up.

**2. How can you cut 25% of ads and lose only 6% of first-time orders?**
We assume the engine finds the spending that brings the fewest returning customers, about four times less productive than average. If losses matched the cut at 25%, and those buyers still reordered at a quarter of the average, the loss would be Tk 26.25 crore with 1.74 million deliveries. The bad case assumes they would have reordered like the average customer, 1.42 times a year: then it is Tk 27.21 crore with 1.55 million. That is why we hold ads back in test districts first, and restore spending if the cut loses more than 6.5%.

**3. Isn't Tk 20 a big rise on a Tk 50 delivery fee, paid by people who cannot prepay?**
Yes, it is 40% more on the delivery fee, but only 1.3% of an average bill. It is the same for every cash customer and shown before checkout. We assume 2% of cash orders leave, and deliveries miss the target at 2.3%, so we test it for a month. Above 2.3% the board decides; above 7.7% both targets miss and the fee is dropped. That test can rule out a large loss, but it cannot tell 2.0% from 2.3%.

*Follow-up: "What do others see?"* Forbes India (October 2025) reports that large platforms charge ₹5 to 10 extra for cash on delivery, and that India's government is investigating hidden cash charges. Ours is shown before checkout. ProfitBox360, an Indian consultancy (September 2026), reports that with a cash fee, typically ₹39, checkouts fell 5.1%. That is its own client data, not independent, and it does not prove what our smaller fee will do. If 5% of cash orders left, the loss would be Tk 25.85 crore, still met, but deliveries would be 1.86 million, missed.

**4. Is this AI, or a price rise?**
Both, and we say so. The engine's two parts bring Tk 5.97 crore of the Tk 9.94 crore gained; the fee brings 3.00 and seller checks 0.97. Without the fee the loss is Tk 28.62 crore. With the fee and the same ad cut but no engine, it is Tk 27.60 crore. Neither reaches the target alone.

*Follow-up: "So the engine adds only Tk 1.91 crore?"* (27.60 minus 25.69.) That gap is after paying Tk 1.64 crore of running costs, and it includes the seller checks; without them it is about Tk 0.90 crore. But it is also a hard comparison, because the Tk 27.60 crore case gives a blind ad cut our 6% loss for free. If a blind cut lost 25% of first-time orders and those buyers reordered like the average, the loss would be Tk 28.48 crore with 1.48 million deliveries.

**5. How much cash is left at month 12?**
Tk 16.2 crore if the loss falls evenly through the year, and Tk 10.5 crore if the savings arrive only at month 12, both after the Tk 2.0 crore one-off spend. That is about 17 to 20 months of cash in all, counted from today, against 17 today. So if the savings come late, the plan by itself buys little or no time. The slide's smaller "about 22" applies only if the month-12 loss applied from today. This plan does not make Cartly profitable on its own.

## Shorter questions

| Question | Answer |
|---|---|
| Why not call every cash customer? | A call costs Tk 15 or more and is worth about Tk 14, even if everyone gained as September's calls suggest. |
| Why doesn't September's trial prove calls work? | Agents chose whom to call, so the two groups were not alike. |
| Why not block the riskiest 20%? | It breaks the fairness rule and loses about 205,000 good deliveries. |
| What if a customer doesn't reply? | We still ship. Only the riskiest orders wait, and they get a call first. |
| Is it fair to poorer districts? | We never use name, religion or gender, scores expire after 90 days, and we review results by district every month. |
| Could old orders give the model a false head start? | They could. We learn late whether a customer came back, so in a real back-test the return labels must stop about three months before the test period. |
| What if your actions do nothing for prepaid orders? | If none of our actions before dispatch works on them, the plan still ends at Tk 25.82 crore with 1,900,995 deliveries. |
| What if a test fails? | The next gate's money is not released, and the board decides which target moves. |
| What if several things go a little wrong at once? | With effects 25% weaker, the fee driving off 4% and the ad cut losing 10% of first-time orders, the loss is Tk 26.65 crore with 1.82 million deliveries. Both miss. The gates are there to stop the money before that. |
| Is a prepayment legal? | Yes, as we set it. The Digital Commerce Operation Guidelines 2021 limit advance payment to 10% of the price unless the goods are ready to ship. We ask up to Tk 100, never above 10% of the price, taken off the bill, and it is always a choice. |
| Is scoring customers legal? | We believe so, if we follow the law. The Personal Data Protection Act 2026, mostly in force, treats mobile numbers as personal data. We tell customers a score is used, ask consent before sharing order data, and a person reviews objections. People may withdraw consent to automated decisions. The budget has a privacy and security review. |
| Who owns it? | Our proposal: the chief operating officer owns every gate, Finance checks every saving before money is released, and Technology runs the system. |
| Why not Arafat's first plan? | Its loss target needs about half of all cash failures prevented. Ours needs 22%, and even that is a stretch. |
| Is 472,000 last year's figure? | No. It is what would fail at month 12 before our actions, after the ad cut and the fee. Last year 498,240 orders failed. Last year's cash failures happened to be 472,320, so the two look alike. |
| Where does the ad cut's Tk 3.52 crore come from? | We cut 25% of Tk 14 crore, which saves 3.50. The orders lost with it add 0.02: first orders lose money, and that slightly outweighs the repeat orders lost. |
| Isn't this just Facebook's normal conversion tool? | Sending the signal is standard. Ours is one score, trained on Cartly's own deliveries, that guides both shipping and ad spending. |
| What if customers refuse consent? | The signal to Facebook and Google gets weaker. Cartly can still compare campaigns with its own delivery records, so the ad cut can still be chosen and tested. |
| What do seller disputes cost? | We did not include that cost. The plan could absorb about Tk 44 for each wrong-item failure before it missed the loss target. |
| Why pause the trial around Pohela Boishakh? | Orders roughly double then (case, section 1), so shoppers do not behave as usual. We stop for the two weeks around 14 April and still finish before Eid-ul-Adha, about 17 May. |
| What happens after month 12? | Tk 10.5 to 16.2 crore is left, about 5 to 8 more months. Cartly will still need profit or new funding. This plan makes each order worth keeping, which any investor will look for first. |
| What if stopping a parcel saves only Tk 165, not Tk 200? | Then the loss is Tk 25.84 crore, still under 26. The Tk 35 between them is the case's handling cost for a failed order. |
| Did AI write this? | AI proposed options and drafted the work. You chose the strategy. Slide 12 says exactly how. |
| Did you use other AI tools? | Yes, ChatGPT, for a second plan by Arafat. We compared it with our model and kept only its layout ideas, failure table, difficulty box and larger trial groups. Claude also reviewed it. |

## If you show the demo

1. Start it before you go on stage, using the steps in the README. Open a new browser tab so nothing is left over from practice.
2. **Overview:** choose "Failure effects 25% weaker" and show that the plan misses. This shows you are being honest.
3. **Orders:** open one order and read out why the engine chose its action.
4. **Policy:** switch one action from Watch to Auto. The "Automatic" count moves from 0.
5. Say aloud that the data is made up.

## Before the finale

- Each of you explains slides 4, 7 and 9 to the other without reading them.
- Practise saying "that is our assumption, and here is how we test it". You will need it most.
- Practise with a timer. The case does not say how long you will have, so ask the organisers.
