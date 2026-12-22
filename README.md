# Cartly Order Trust Engine

Team Singularity's submission to BEYOND INTELLIGENCE 2026 (IEEE BRAC University): Tasfiq Tasin (Team Leader) and Arafat Haque Biswas.

One AI engine asks two questions about every order: will this customer accept the parcel, and will they order again? It uses the answers before dispatch and before ad spending. Beside it we propose a Tk 20 fee on cash orders, which is pricing, not AI.

## What is here

| Item | File | Submitted? |
|---|---|---|
| Pitch deck, 12 slides | `submission/Cartly-Pitch-Deck.pdf` | Yes |
| Executive summary, two pages | `submission/Cartly-Executive-Summary.docx` and `.pdf` | Yes, the PDF exported from Word |
| Financial model | `submission/Cartly-Financial-Model.xlsx` | No, for the finale |
| Demo website | `web/` | No, for the finale |

Judges' questions and answers are in [docs/finale-prep.md](docs/finale-prep.md).

## Run the demo

You need Node 22.

```bash
cd web
npm ci
npm run build
npm run preview
```

Open the address it prints. Opening the built file by double-clicking shows a blank page. Installing needs the internet once; after that the demo runs offline.

**All demo orders, customers and campaigns are made up.** The demo shows how the engine would work. It is not evidence that it does.

## Rebuild the files

You need Python 3.13, Node 22 with Playwright, LibreOffice, poppler (for `pdftotext`, `pdffonts` and `pdfinfo`) and `pip install -r requirements.txt`. Run these from the top folder, in this order, because each step reads the one before.

```bash
python3 -m finance.model
python3 -m engine.export
python3 -m engine.estimate
python3 -m workbook.build_workbook
python3 -m summary.build_summary
NODE_PATH=$(npm root -g) node deck/build.cjs submission/Cartly-Pitch-Deck.pdf
```

`summary.build_summary` overwrites the summary PDF, so export it from Word again afterwards.

## Where the numbers come from

`finance/model.py` works out every result from the official case (`docs/case/`) and our assumptions, and writes `finance/out/model.json`. The deck, summary, workbook and demo read that file. Our assumptions are marked in each file: a yellow A in the deck and the demo, amber cells in the workbook, and words such as "we assume" in the summary. The demo puts the A by the assumed settings and figures, not on every result worked from them.

## Check everything

```bash
python3 -m pytest -q
NODE_PATH=$(npm root -g) node deck/check.cjs submission/Cartly-Pitch-Deck.pdf
python3 scripts/check_submission.py
cd web && npm run typecheck && npm run lint && npm test
```

## Before submitting

1. Both team members read every slide and both pages of the summary. Slide 12 says you did.
2. Open the summary in Microsoft Word, check that it is still two pages, and export it as a PDF so it uses the real Times New Roman.
3. Run `python3 scripts/check_submission.py --final`.
4. Submit the deck PDF and the summary PDF by 24 December 2026, 11:59 PM Bangladesh time.

## How AI was used

Claude Opus 5.6 helped with strategy options, planning, reviews and the search for outside sources. Claude Sonnet 5.6 built the model, workbook, demo, and the drafts of the deck and summary. Both ran in Claude Code. ChatGPT helped with a second plan by Arafat: clarifying the case, exploring the solution, financial scenarios, a testing plan and a first draft. We compared it with our model, with Claude also reviewing it, and kept only its layout ideas, failure table, difficulty box and larger trial groups. AI proposed options, including the cash fee, and drafted the assumptions. The team chose the strategy, read every page and answers for the work.

## Outside sources

- US country commercial guide for Bangladesh, March 2026
- Digital Commerce Operation Guidelines 2021 (Bangladesh)
- Personal Data Protection Act 2026 (Bangladesh)
- GoKwik case studies (an Indian seller of a returns tool; no control groups)
- Forbes India, October 2025
- ProfitBox360, September 2026 (its own client data, not independent)

They support the plan and do not replace the case data. All other figures come from the official case, are calculated from it, or are marked as our assumptions.

## Reused work

The demo adapts interface components from SalesBondhu, an earlier product built by Tasfiq Tasin. No client data or branding was copied.
