// "Same family?" check, old and new, on five camps (2101-2105) that were never used for learning or for the cut-off. Every pair is compared.
import fs from "node:fs"; import { dupScore, matchScore, CUT } from "./engine.js"; import { camp } from "./families.mjs";
const OLD = 0.76, T = { old: [0, 0], new: [0, 0] }, per = [], g = {}; let truth = 0, pairs = 0;
const hit = (n, ok) => { const x = (g[n] ??= { of: 0, found: 0 }); x.of++; x.found += ok; };
for (let s = 2101; s <= 2105; s++) { const c = camp(s); let tp = 0, fp = 0, tr = 0;
  for (let i = 0; i < c.length; i++) for (let j = i + 1; j < c.length; j++) { const a = c[i], b = c[j], y = a.k === b.k; pairs++; const n = matchScore(a, b) >= CUT;
    const mayOld = !a.card || !b.card || [...a.card].filter((x, k) => x !== b.card[k]).length <= 1, o = (mayOld || y) && dupScore(a, b) >= OLD;   // a different card caps the old score at 0.65, below its cut-off
    if (o) T.old[y ? 0 : 1]++; if (n) { T.new[y ? 0 : 1]++; y ? tp++ : fp++; }
    if (y) { truth++; tr++; hit(b.south ? "southern first names" : "eastern first names", n); hit(b.noCard ? "card missing once" : "card given both times", n); hit(b.initial ? "first name cut to one letter" : "first name written out", n); } }
  per.push({ precision: tp / (tp + fp), recall: tp / tr }); }
const sum = ([tp, fp]) => { const p = tp / (tp + fp), r = tp / truth; return { warnings: tp + fp, right: tp, wrong: fp, missed: truth - tp, precision: +p.toFixed(3), recall: +r.toFixed(3), f1: +(2 * p * r / (p + r)).toFixed(3) }; };
const range = (k) => [Math.min(...per.map((x) => x[k])), Math.max(...per.map((x) => x[k]))].map((x) => +x.toFixed(3));
const out = { synthetic: true, camps: 5, familiesPerCamp: 2000, pairs, planted: truth, old: sum(T.old), new: sum(T.new), rangeOverCamps: { precision: range("precision"), recall: range("recall") }, foundByGroup: Object.fromEntries(Object.entries(g).map(([k, v]) => [k, { ...v, share: +(v.found / v.of).toFixed(3) }])) };
fs.writeFileSync(new URL("results-match.json", import.meta.url), JSON.stringify(out, null, 1) + "\n"); console.log(JSON.stringify(out));
