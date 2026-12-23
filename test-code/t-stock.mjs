// Property test: random command sequences. Usage: node t-stock.mjs <seed> <runs>
import * as fc from "fast-check";
import { Desk, STORE, send, sync, closeLost, fold } from "./engine.js";
const seed = +process.argv[2] || 1, runs = +process.argv[3] || 1000;
const D = ["D1", "D2", "D3", "D4", "D5"]; const di = fc.integer({ min: 0, max: 4 });
const cmd = fc.oneof(
  { weight: 6, arbitrary: fc.record({ c: fc.constant("issue"), d: di, q: fc.integer({ min: 1, max: 4 }) }) },
  { weight: 2, arbitrary: fc.record({ c: fc.constant("give"), a: di, b: di, q: fc.integer({ min: 1, max: 6 }) }) },
  { weight: 2, arbitrary: fc.record({ c: fc.constant("sync"), a: di, b: di }) },
  { weight: 1, arbitrary: fc.record({ c: fc.constant("oneway"), a: di, b: di }) },      // half the exchange is lost
  { weight: 2, arbitrary: fc.record({ c: fc.constant("qr"), a: di, b: di, q: fc.integer({ min: 1, max: 6 }) }) },   // hand-over by QR code: only that one record travels
  { weight: 1, arbitrary: fc.record({ c: fc.constant("lose"), d: di }) },
  { weight: 1, arbitrary: fc.record({ c: fc.constant("found"), d: di, a: di }) },        // a lost phone turns up again
  { weight: 1, arbitrary: fc.record({ c: fc.constant("recover") }) });
const prog = fc.record({ S: fc.integer({ min: 5, max: 40 }), cmds: fc.array(cmd, { minLength: 5, maxLength: 50, size: "max" }) });

export function setup(S) {
  const store = new Desk(STORE); store.add({ t: "stock", q: S });
  const desks = D.map((d) => new Desk(d)); desks.forEach((d, i) => { const q = Math.floor(S / 5) + (i < S % 5 ? 1 : 0); if (q) store.give(d.id, q); });
  desks.forEach((d) => send(store, d)); return { store, desks };
}
let ops = 0, refusedN = 0, recovered = 0;
// returns null if fine, else a description
export function relief(S, cmds, { oldRule = false } = {}) {
  const { store, desks } = setup(S); const lost = new Set(), shut = new Set(); const honoured = Object.fromEntries(D.map((d) => [d, 0]));
  const check = (w) => {
    const total = Object.values(honoured).reduce((a, b) => a + b, 0);
    if (total > S) return `${w}: promised ${total} of ${S}`;
    if (!oldRule) for (const d of desks) if (!shut.has(d.id) && d.rights() < 0) return `${w}: ${d.id} negative`;
    return null;
  };
  for (const c of cmds) {
    ops++;
    if (c.c === "issue") { const d = desks[c.d]; if (shut.has(d.id)) continue; if (d.issue(c.q)) honoured[d.id] += c.q; else refusedN++; }   // a lost phone may keep issuing until the store closes it
    else if (c.c === "give" && c.a !== c.b) {
      const a = desks[c.a], b = desks[c.b]; if (lost.has(a.id) || lost.has(b.id)) continue;
      if (oldRule) { if (store.rights(a.id) >= c.q) { store.add({ t: "transfer", from: a.id, to: b.id, q: c.q }); send(store, b); } }        // coordinator moves another desk's units
      else a.give(b.id, c.q);                                                                                                                 // b gets it only when they sync
    }
    else if (c.c === "qr" && c.a !== c.b && !oldRule) { const a = desks[c.a], b = desks[c.b]; if (lost.has(a.id) || lost.has(b.id)) continue; const o = a.give(b.id, c.q); if (o) b.log.set(o.id, o); }
    else if (c.c === "sync" || c.c === "oneway") { const a = desks[c.a], b = desks[c.b]; if (a === b || lost.has(a.id) || lost.has(b.id)) continue; c.c === "sync" ? sync(a, b) : send(a, b); }
    else if (c.c === "lose") lost.add(D[c.d]);
    else if (c.c === "found") { const d = desks[c.d], a = desks[c.a]; if (!lost.has(d.id) || a === d || lost.has(a.id)) continue; if (!shut.has(d.id)) lost.delete(d.id); sync(d, a); }
    else if (c.c === "recover" && !oldRule) {
      const need = [...lost].filter((d) => !shut.has(d)); if (!need.length || lost.size === 5) continue;
      const live = desks.filter((d) => !lost.has(d.id)); for (const d of live) send(d, store);
      closeLost(store, live, Object.fromEntries(need.map((d) => [d, honoured[d]]))); need.forEach((d) => shut.add(d)); recovered++;
      const back = store.rights(); if (back < 0) return "store negative after recovery"; if (back) { store.give(live[0].id, back); send(store, live[0]); }
    }
    const e = check(c.c); if (e) return e;
  }
  // conservation once every record is known
  if (!oldRule) { const all = new Map(); for (const d of [store, ...desks]) for (const [k, o] of d.log) all.set(k, o); const v = fold(all.values());
    const r = Object.values(v.rights).reduce((a, b) => a + b, 0); if (r + v.totalIssued !== S) return `total changed: ${r}+${v.totalIssued} vs ${S}`; }
  return null;
}
// usual offline app: shares every record, but only checks "stock minus the slips I have heard about"
function syncLater(S, cmds) { const { desks } = setup(S); let t = 0;
  for (const c of cmds) { if (c.c === "issue") { const d = desks[c.d]; if (S - d.view().totalIssued >= c.q) { d.add({ t: "issue", q: c.q }); t += c.q; } }
    else if ((c.c === "sync" || c.c === "oneway") && c.a !== c.b) c.c === "sync" ? sync(desks[c.a], desks[c.b]) : send(desks[c.a], desks[c.b]); }
  return Math.max(0, t - S); }
// last write wins: one stock number per phone, newest copy overwrites the other
function lww(S, cmds) { const v = D.map(() => ({ n: S, at: 0 })); let t = 0, k = 0;
  for (const c of cmds) { k++; if (c.c === "issue") { const x = v[c.d]; if (x.n >= c.q) { x.n -= c.q; x.at = k; t += c.q; } }
    else if (c.c === "sync" && c.a !== c.b) { const n = v[c.a].at >= v[c.b].at ? v[c.a] : v[c.b]; v[c.a] = { ...n }; v[c.b] = { ...n }; } }
  return Math.max(0, t - S); }

const t0 = Date.now(); const r = { seed, runs: 0, reliefViolations: 0, reliefFirst: null, later: 0, lww: 0, old: 0, laterWorst: 0, lwwWorst: 0 };
await fc.assert(fc.property(prog, ({ S, cmds }) => {
  r.runs++; const e = relief(S, cmds); if (e) { r.reliefViolations++; r.reliefFirst ??= { e, S, cmds }; }
  const a = syncLater(S, cmds), b = lww(S, cmds); if (a) r.later++; if (b) r.lww++; r.laterWorst = Math.max(r.laterWorst, a); r.lwwWorst = Math.max(r.lwwWorst, b);
  if (relief(S, cmds, { oldRule: true })) r.old++;
}), { seed, numRuns: runs });
r.opsReplayed = ops; r.refusals = refusedN; r.recoveries = recovered;
// Known-bad check: the test must catch the old rule and shrink it to the shortest failing story
let bad;
await fc.assert(fc.property(prog, ({ S, cmds }) => relief(S, cmds, { oldRule: true }) === null), { seed, numRuns: 5000, noDefaultPlugins: true, plugins: [() => ({ onAllRunsComplete(d) { bad = d; } })] });
if (r.runs !== runs) throw new Error(`only ${r.runs} of ${runs} runs executed`);
r.oldRuleCaught = bad.failed; r.oldRuleSteps = bad.counterexample?.[0].cmds; r.oldRuleS = bad.counterexample?.[0].S; r.oldRuleMsg = bad.failed ? relief(r.oldRuleS, r.oldRuleSteps, { oldRule: true }) : null;
r.ms = Date.now() - t0; console.log(JSON.stringify(r));
