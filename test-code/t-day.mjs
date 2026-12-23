// One camp day, 500 kits, 5 desks, 10 hours, about 550 families asking (mean). Settings fixed before looking at results.
import { Desk, STORE, sync, send, rng } from "./engine.js";
const S = 500, H = 10, MEAN = 550, SHARE = [0.3, 0.25, 0.2, 0.15, 0.1], DAYS = 300;
function arrivals(r) { const n = SHARE.map((s) => { let L = MEAN * s, k = 0, t = -Math.log(1 - r()) / L; while (t < 1) { k++; t += -Math.log(1 - r()) / L; } return k; }); return n.flatMap((c, d) => Array.from({ length: c }, () => ({ d, t: r() * H }))).sort((a, b) => a.t - b.t); }
function relief(arr, off, runner) {   // offline during the FIRST `off` hours after the cyclone; runner = hours between hand-over visits, 0 = none
  const store = new Desk(STORE); store.add({ t: "stock", q: S }); const D = SHARE.map((_, i) => new Desk("D" + i)); const have = D.map(() => 100); let served = 0, refusedWithStock = 0, next = runner || 1e9;
  for (const a of arr) {
    while (a.t >= next) { const tot = have.reduce((x, y) => x + y, 0), e = Math.floor(tot / 5); have.fill(e); for (let i = 0; i < tot - 5 * e; i++) have[i]++; next += runner; }
    if (have[a.d] > 0) { have[a.d]--; served++; }
    else { const m = Math.max(...have); if (a.t >= off && m > 0) { have[have.indexOf(m)]--; served++; } else if (m > 0) refusedWithStock++; }
  } return { served, refusedWithStock, over: 0 };
}
function later(arr, off) { let served = 0; const seen = SHARE.map(() => 0); for (const a of arr) { if (a.t >= off) { if (served < S) served++; } else if (seen[a.d] < S) { seen[a.d]++; served++; } } return { served: Math.min(served, S), over: Math.max(0, served - S) }; }
function server(arr, off) { let served = 0; for (const a of arr) if (a.t >= off && served < S) served++; return { served, over: 0 }; }
const rows = []; for (const off of [0, 2, 4, 6, 8, 10]) { const acc = {}; for (let s = 1; s <= DAYS; s++) { const arr = arrivals(rng(9000 + s)); const ask = Math.min(arr.length, S);
  for (const [k, v] of Object.entries({ relief: relief(arr, off, 0), runner: relief(arr, off, 2), later: later(arr, off), server: server(arr, off) })) { const q = (acc[k] ??= { served: 0, over: 0, overDays: 0, pct: 0 }); q.served += v.served / DAYS; q.over += v.over / DAYS; q.pct += (100 * v.served) / ask / DAYS; if (v.over) q.overDays++; } }
  rows.push({ off, ...Object.fromEntries(Object.entries(acc).map(([k, v]) => [k, { served: +v.served.toFixed(1), over: +v.over.toFixed(1), pct: +v.pct.toFixed(1), overDays: +((100 * v.overDays) / DAYS).toFixed(1) }])) }); }
console.log(JSON.stringify({ S, hours: H, meanDemand: MEAN, share: SHARE, days: DAYS, runnerEveryHours: 2, rows }));
