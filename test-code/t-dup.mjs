// Duplicate check on SYNTHETIC families. Threshold chosen on one camp, scored on a different camp.
import { dupScore, rng } from "./engine.js";
const F = "Lakshmi Sita Radha Gita Anjali Sunita Kamala Savitri Parvati Meena Rekha Usha Saraswati Durga Basanti Malati Pramila Kuntala Jyoti Minati Ramesh Suresh Prakash Bijay Ajay Sanjay Manoj Santosh Gopal Hari Krishna Jagannath Balaram Dinesh Rabindra Narayan Trinath Kailash Subash Debendra Murugan Selvam Kumaran Senthil Vijaya Kavitha Priya Revathi Shanthi Thangam".split(" ");
const L = "Das Behera Sahoo Pradhan Nayak Jena Mohanty Swain Rout Mallick Barik Sethi Parida Biswal Samal Panda Mishra Patra Dalai Khatua".split(" ");
const M = ["", "", "", "Kumar", "Kumari", "Chandra", "Devi", "Bai"];
function camp(seed, n = 2000, dup = 100) {
  const r = rng(seed), p = (a) => a[Math.floor(r() * a.length)], dig = () => String(Math.floor(r() * 10)); const fam = [];
  for (let i = 0; i < n; i++) fam.push({ k: i, name: [p(F), p(M), p(L)].filter(Boolean).join(" "), card: r() < 0.08 ? "" : dig() + dig() + dig() + dig(), age: 18 + Math.floor(r() * 62) });
  const swaps = [["ksh", "x"], ["sh", "s"], ["i", "ee"], ["a", "aa"], ["v", "w"], ["th", "t"], ["u", "oo"]];
  const again = [...fam].sort(() => r() - 0.5).slice(0, dup).map((f) => {
    let w = f.name.split(" "); if (r() < 0.5) { const [a, b] = p(swaps); w = w.map((x) => (r() < 0.6 ? x.replace(a, b) : x)); }
    if (r() < 0.35 && w.length > 2) w.splice(1, 1); if (r() < 0.2) w[0] = w[0][0]; if (r() < 0.2) w.reverse(); if (r() < 0.3) { const i = Math.floor(r() * w.length), j = Math.floor(r() * w[i].length); w[i] = w[i].slice(0, j) + w[i].slice(j + 1); }
    let c = f.card; if (c && r() < 0.1) c = ""; else if (c && r() < 0.1) c = c.slice(0, 3) + dig(); return { k: f.k, name: w.filter(Boolean).join(" ") || f.name, card: c, age: f.age + (r() < 0.3 ? Math.floor(r() * 7) - 3 : 0) }; });
  return [...fam, ...again];
}
function pairs(c) { const out = []; let truth = 0; for (let i = 0; i < c.length; i++) for (let j = i + 1; j < c.length; j++) { const same = c[i].k === c[j].k; if (same) truth++; const s = dupScore(c[i], c[j]); if (s > 0.6 || same) out.push([s, same]); } return { out, truth }; }
const at = ({ out, truth }, t) => { let tp = 0, fp = 0; for (const [s, y] of out) if (s >= t) y ? tp++ : fp++; return { flags: tp + fp, tp, fp, truth, precision: tp / (tp + fp || 1), recall: tp / truth }; };
const tune = pairs(camp(101)); let best = null; for (let t = 0.65; t <= 0.98; t += 0.01) { const m = at(tune, t), f = (2 * m.precision * m.recall) / (m.precision + m.recall || 1); if (!best || f > best.f) best = { t: +t.toFixed(2), f }; }
const tests = [202, 303, 404].map((s) => at(pairs(camp(s)), best.t)); const S = (k) => tests.reduce((a, m) => a + m[k], 0);
console.log(JSON.stringify({ synthetic: true, threshold: best.t, camps: 3, familiesPerCamp: 2000, planted: S("truth"), flags: S("flags"), right: S("tp"), wrong: S("fp"), missed: S("truth") - S("tp"), precision: +(S("tp") / S("flags")).toFixed(3), recall: +(S("tp") / S("truth")).toFixed(3) }));
