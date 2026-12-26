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
| `t-app-rule.mjs` | Random camps on the app's own rules, with changed apps, copied slips and a lost store phone. `results-app.json` is the total of seeds 701 to 750 with 400 camps each. Add `signature`, `letters`, `answers`, `once`, `wait`, `limit`, `total` or `backed` at the end to switch one protection off. `CAMP=243` in front plays one camp again |
| `t-copied.mjs` | A copied slip when the thief uses all 3 tries, with and without a third question that is not in the app yet. `node t-copied.mjs 20 10` gives the totals in `results-copied.json` |
| `t-list.mjs` | A volunteer who writes real slips for the wrong people, against the village list and the checker. The totals are in `results-list.json` |
| `t-names.mjs` | The same-family check on spellings typed by real people. Needs the Dakshina word lists, see the first lines of the file |
| `t-app-ui.mjs` | Opens the real app as several offline phones and tries to break it |
| `train-names.mjs` | Learns the points of the same-family check, with real spellings of words that are not in the test |
| `families.mjs`, `train-match.mjs`, `t-match.mjs` | Made-up families, learning the points, and scoring the same-family check on camps it never saw |
| `t-share.mjs` | How often desks must share kits |
| `scenario.mjs` | Writes the camp day used by the twin and the slides |


`t-day.mjs` uses a short version of the stock rule, not `engine.js` itself, to simulate many days quickly.
