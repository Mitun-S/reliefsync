# ReliefSync simulation

| File | What it does |
|---|---|
| `engine.js` | The stock rule, records, lost-phone closing and duplicate check |
| `run-all.mjs` | Runs every test and writes `results.json` (about 3 minutes) |
| `t-stock.mjs` | Random camp stories, compared with other methods |
| `t-converge.mjs` | Five phones with real Automerge records and random disconnections |
| `t-sign.mjs`, `t-dup.mjs`, `t-day.mjs`, `t-oldrule.mjs` | Forged records, duplicates (synthetic names), camp-day outcomes, the first-draft mistake |
| `t-lost.mjs` | Three ways to settle a lost phone, on the same random camp days. `node t-lost.mjs 1 166667` runs one of the six parts. The totals of seeds 1 to 6 are in `results-lost.json` |
| `bench.mjs`, `t-routine.mjs` | Speed on the laptop used |
| `scenario.mjs` | Writes the camp day used by the twin and the slides |


`t-day.mjs` uses a short version of the stock rule, not `engine.js` itself, to simulate many days quickly.
