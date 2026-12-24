// "Same family?" check on five camps (2301-2305) that were never used for learning or for the cut-off. Every pair is compared.
// usage: node t-match.mjs [camp seed]   With no seed it runs all five. Four versions: hand-made (demo), before village, now, and now with no village written down.
import fs from "node:fs"; import { fileURLToPath } from "node:url"; import { Worker, isMainThread, workerData, parentPort } from "node:worker_threads"; import { dupScore, matchScore, CUT } from "./engine.js"; import { camp } from "./families.mjs";
const HAND = 0.76, BEFORE = [[-10.22, 1.85, 9.84, 9.7], [-9.98, 4.33, 13.16, 0.04], [-9.97, -0.06, 3.53], [-9.52, -1.14, 2.63]], BEFORE_CUT = 15.75;
function one(seed) {
  const c = camp(seed), blank = c.map((f) => ({ ...f, vil: "" })), T = { handMade: [0, 0], beforeVillage: [0, 0], now: [0, 0], nowVillageEmpty: [0, 0] }, g = {}; let truth = 0, pairs = 0;
  for (let i = 0; i < c.length; i++) for (let j = i + 1; j < c.length; j++) {
    const a = c[i], b = c[j], y = a.k === b.k, k = y ? 0 : 1; pairs++; truth += y;
    const near = !a.card || !b.card || [...a.card].filter((x, q) => x !== b.card[q]).length <= 1, n = matchScore(a, b) >= CUT, was = matchScore(a, b, BEFORE, BEFORE_CUT) >= BEFORE_CUT;
    if ((near || y) && dupScore(a, b) >= HAND) T.handMade[k]++; if (was) T.beforeVillage[k]++; if (n) T.now[k]++; if (matchScore(blank[i], blank[j]) >= CUT) T.nowVillageEmpty[k]++;      // a different card caps the hand-made score at 0.65
    if (y) for (const [name, on] of [[b.south ? "southern first names" : "eastern first names", 1], [b.noCard ? "card missing once" : "card given both times", 1], [a.vil === b.vil ? "same village both times" : "another village the second time", 1]]) { const x = (g[name] ??= { of: 0, before: 0, now: 0 }); x.of += on; x.before += was; x.now += n; }
  }
  return { T, g, truth, pairs };
}
if (!isMainThread) parentPort.postMessage(one(workerData));
else {
  const seeds = process.argv[2] ? [+process.argv[2]] : [2301, 2302, 2303, 2304, 2305], R = await Promise.all(seeds.map((s) => new Promise((ok, no) => new Worker(fileURLToPath(import.meta.url), { workerData: s }).on("message", ok).on("error", no))));
  const truth = R.reduce((n, r) => n + r.truth, 0), f3 = (x) => +x.toFixed(3), P = ([tp, fp], tr) => ({ warnings: tp + fp, right: tp, wrong: fp, missed: tr - tp, precision: f3(tp / (tp + fp)), recall: f3(tp / tr), f1: f3((2 * tp) / (tp + fp + tr)) }), sum = (k) => R.reduce((s, r) => [s[0] + r.T[k][0], s[1] + r.T[k][1]], [0, 0]);
  const per = R.map((r) => P(r.T.now, r.truth)), span = (k) => [Math.min(...per.map((x) => x[k])), Math.max(...per.map((x) => x[k]))], g = {}; for (const r of R) for (const [k, v] of Object.entries(r.g)) { const x = (g[k] ??= { of: 0, before: 0, now: 0 }); for (const q in v) x[q] += v[q]; } for (const x of Object.values(g)) x.share = f3(x.now / x.of);
  const out = { synthetic: true, camps: seeds, familiesPerCamp: 2000, pairs: R.reduce((n, r) => n + r.pairs, 0), planted: truth, ...Object.fromEntries(Object.keys(R[0].T).map((k) => [k, P(sum(k), truth)])), rangeOverCamps: { precision: span("precision"), recall: span("recall") }, foundByGroup: g };
  if (seeds.length === 5) fs.writeFileSync(new URL("results-match.json", import.meta.url), JSON.stringify(out, null, 1) + "\n"); console.log(JSON.stringify(out));
}
