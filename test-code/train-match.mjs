// Older step: made-up families only. The points in engine.js now come from train-names.mjs.
// Learns the evidence weights for the "same family?" check (Fellegi and Sunter's method) and picks the cut-off.
// Weights from camps 1301-1306, cut-off from camps 1401-1403. The test camps in t-match.mjs are never used here.
import { nameSim, matchBins, matchScore, rng } from "./engine.js"; import { camp } from "./families.mjs";
const N = 5, m = Array.from({ length: N }, () => ({})), u = Array.from({ length: N }, () => ({})); let nm = 0, nu = 0;
for (let s = 1301; s <= 1306; s++) { const c = camp(s), at = new Map(), r = rng(s + 7); for (const f of c) at.set(f.k, [...(at.get(f.k) || []), f]);
  const add = (t, a, b) => matchBins(a, b).forEach((v, i) => (t[i][v] = (t[i][v] || 0) + 1));
  for (const v of at.values()) if (v.length > 1) { add(m, v[0], v[1]); nm++; }
  for (let k = 0; k < 200000; k++) { const a = c[Math.floor(r() * c.length)], b = c[Math.floor(r() * c.length)]; if (a.k !== b.k) { add(u, a, b); nu++; } } }
const W = m.map((t, i) => Array.from({ length: [4, 4, 3, 3, 3][i] }, (_, v) => +Math.log2((((t[v] || 0) + 0.5) / (nm + 2)) / (((u[i][v] || 0) + 0.5) / (nu + 2))).toFixed(2)));
const P = []; let truth = 0; for (let s = 1401; s <= 1403; s++) { const c = camp(s); for (let i = 0; i < c.length; i++) for (let j = i + 1; j < c.length; j++) { const y = c[i].k === c[j].k; truth += y; const v = matchScore(c[i], c[j], W, 4); if (v >= 4) P.push([v, y]); } }
let best; for (let t = 4; t <= 25; t += 0.25) { let tp = 0, fp = 0; for (const [v, y] of P) if (v >= t) y ? tp++ : fp++; const p = tp / (tp + fp || 1), r = tp / truth, f = 2 * p * r / (p + r || 1); if (!best || f > best.f1) best = { cut: t, f1: +f.toFixed(3), precision: +p.toFixed(3), recall: +r.toFixed(3) }; }
W[4][2] = 0;      // village not given: no evidence either way. It never happens in the learning camps
console.log(JSON.stringify({ W, best, truePairs: nm, otherPairs: nu }));
