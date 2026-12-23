// Are our own rules needed? The same random camp days as t-stock.mjs, with a simpler way to settle a lost phone each time.
// Usage: node t-lost.mjs <seed> <runs>
import * as fc from "fast-check"; import { Desk, STORE, send, sync, closeLost, valid, rng } from "./engine.js";
const seed = +process.argv[2] || 1, runs = +process.argv[3] || 1000, D = ["D1", "D2", "D3", "D4", "D5"], di = fc.integer({ min: 0, max: 4 }), n = (a, b) => fc.integer({ min: a, max: b });
const cmd = fc.oneof({ weight: 6, arbitrary: fc.record({ c: fc.constant("issue"), d: di, q: n(1, 4) }) }, { weight: 2, arbitrary: fc.record({ c: fc.constant("give"), a: di, b: di, q: n(1, 6) }) }, { weight: 2, arbitrary: fc.record({ c: fc.constant("sync"), a: di, b: di }) }, { weight: 1, arbitrary: fc.record({ c: fc.constant("oneway"), a: di, b: di }) }, { weight: 2, arbitrary: fc.record({ c: fc.constant("qr"), a: di, b: di, q: n(1, 6) }) }, { weight: 1, arbitrary: fc.record({ c: fc.constant("lose"), d: di }) }, { weight: 1, arbitrary: fc.record({ c: fc.constant("found"), d: di, a: di }) }, { weight: 1, arbitrary: fc.record({ c: fc.constant("recover") }) });
const prog = fc.record({ S: n(5, 40), cmds: fc.array(cmd, { minLength: 5, maxLength: 50, size: "max" }) });
// how: "count" = ours. "guess" = free what the last synced record shows as unused. "nolist" = count slips, but do not list the hand-overs that were known.
function close(how, store, live, used) {
  if (how === "count") return closeLost(store, live, used);
  for (const d of live) send(d, store); const v = store.view(); let released = 0, u = used;
  if (how === "guess") { u = {}; for (const d in used) { u[d] = v.issued[d] ?? 0; released += Math.max(0, v.rights[d] ?? 0); } }
  else { const net = {}; for (const o of valid(store.log.values())) if (o.t === "transfer") { net[o.from] = (net[o.from] ?? 0) - o.q; net[o.to] = (net[o.to] ?? 0) + o.q; } for (const d in used) released += (net[d] ?? 0) - used[d]; }
  store.add({ t: "close", used: u, released, known: {} }); for (const d of live) send(store, d);
}
function play(S, cmds, how) {
  const store = new Desk(STORE); store.add({ t: "stock", q: S }); const desks = D.map((d) => new Desk(d)); desks.forEach((d, i) => { const q = Math.floor(S / 5) + (i < S % 5 ? 1 : 0); if (q) store.give(d.id, q); }); desks.forEach((d) => send(store, d));
  const lost = new Set(), shut = new Set(), slips = Object.fromEntries(D.map((d) => [d, 0])); let total = 0, closed = 0;
  for (const c of cmds) { const a = desks[c.a], b = desks[c.b];
    if (c.c === "issue") { const d = desks[c.d]; if (!shut.has(d.id) && d.issue(c.q)) { slips[d.id] += c.q; total += c.q; if (total > S) return { bad: true, closed }; } }
    else if (c.c === "give" || c.c === "qr") { if (a === b || lost.has(a.id) || lost.has(b.id)) continue; const o = a.give(b.id, c.q); if (o && c.c === "qr") b.log.set(o.id, o); }
    else if (c.c === "sync" || c.c === "oneway") { if (a !== b && !lost.has(a.id) && !lost.has(b.id)) c.c === "sync" ? sync(a, b) : send(a, b); }
    else if (c.c === "lose") lost.add(D[c.d]);
    else if (c.c === "found") { const d = desks[c.d]; if (!lost.has(d.id) || a === d || lost.has(a.id)) continue; if (!shut.has(d.id)) lost.delete(d.id); sync(d, a); }
    else { const need = [...lost].filter((d) => !shut.has(d)); if (!need.length || lost.size === 5) continue; const live = desks.filter((d) => !lost.has(d.id)); close(how, store, live, Object.fromEntries(need.map((d) => [d, slips[d]]))); need.forEach((d) => shut.add(d)); closed++; const back = store.rights(); if (back > 0) { store.give(live[0].id, back); send(store, live[0]); } } }
  return { bad: false, closed };
}
const r = { seed, runs: 0, withClose: 0, count: 0, guess: 0, nolist: 0 };
fc.assert(fc.property(prog, ({ S, cmds }) => { r.runs++; const a = play(S, cmds, "count"); if (a.closed) r.withClose++; if (a.bad) r.count++; if (play(S, cmds, "guess").bad) r.guess++; if (play(S, cmds, "nolist").bad) r.nolist++; }), { seed, numRuns: runs });
// One full offline day (as in t-day.mjs, hand-over round every 2 hours) in which one phone is lost at a random time.
const SHARE = [0.3, 0.25, 0.2, 0.15, 0.1], MEAN = 550, DAYS = 300, day = {};
if (seed === 1) for (const how of ["count", "guess", "never"]) { let served = 0, over = 0, stuck = 0, overDays = 0;
  for (let s = 1; s <= DAYS; s++) { const q = rng(9000 + s), arr = []; SHARE.forEach((w, d) => { const L = MEAN * w; let t = -Math.log(1 - q()) / L; while (t < 1) { arr.push({ d, t: t * 10 }); t += -Math.log(1 - q()) / L; } }); arr.sort((x, y) => x.t - y.t); const who = Math.floor(q() * 5), when = 1 + q() * 8;
    const have = [100, 100, 100, 100, 100], live = [0, 1, 2, 3, 4]; let slips = 0, next = 2, gone = false, seen = 100, settled = false;
    for (const a of arr) { if (!gone && a.t >= when) { gone = true; live.splice(live.indexOf(who), 1); }
      while (a.t >= next) { let pool = live.reduce((x, d) => x + have[d], 0); if (gone && !settled) { settled = true; if (how === "count") pool += have[who]; else if (how === "guess") pool += seen; if (how !== "never") have[who] = 0; } live.forEach((d, i) => { have[d] = Math.floor(pool / live.length) + (i < pool % live.length ? 1 : 0); }); if (!gone) seen = have[who]; next += 2; }
      const d = gone && a.d === who ? live.reduce((x, y) => (have[y] > have[x] ? y : x)) : a.d; if (have[d] > 0) { have[d]--; slips++; } }
    served += Math.min(slips, 500) / DAYS; over += Math.max(0, slips - 500) / DAYS; if (slips > 500) overDays++; stuck += how === "never" ? have[who] / DAYS : 0; }
  day[how] = { served: +served.toFixed(1), over: +over.toFixed(1), overDaysPct: +((100 * overDays) / DAYS).toFixed(1), stuck: +stuck.toFixed(1) }; }
console.log(JSON.stringify({ ...r, ...(seed === 1 ? { days: DAYS, day } : {}) }));
