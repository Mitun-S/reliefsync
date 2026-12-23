// One camp day for the digital twin. Only the demand and the choices are written here; every count comes from the engine.
import { writeFileSync } from "node:fs"; import { Desk, STORE, send, sync, closeLost, fingerprint, fold, dupScore } from "./engine.js";
const S = 500, D = ["D1", "D2", "D3", "D4", "D5"], noon = [40, 60, 100, 70, 55], day = [62, 97, 168, 128, 85];
const store = new Desk(STORE); store.add({ t: "stock", q: S }); const desks = D.map((d) => new Desk(d)); const wait = [0, 0, 0, 0, 0]; const steps = []; const lost = new Set(); let usual = 0;
const all = () => { const m = new Map(); for (const d of [store, ...desks]) for (const [k, o] of d.log) m.set(k, o); return fold(m.values()); };
const snap = (key, extra = {}) => { const v = all(); const left = Object.values(v.rights).reduce((a, b) => a + b, 0); if (left + v.totalIssued !== S) throw new Error("total " + key);
  steps.push({ key, store: v.rights[STORE], left: D.map((d) => v.rights[d] ?? 0), issued: D.map((d) => v.issued[d] ?? 0), wait: [...wait], promised: v.totalIssued, leftTotal: left, total: left + v.totalIssued, usual, usualLeft: S - usual, fp: desks.map((d) => fingerprint(d.log.values())), ...extra }); };
const serve = (i, n) => { let ok = 0; for (let k = 0; k < n; k++) desks[i].issue(1) ? ok++ : wait[i]++; return ok; };
snap("start"); D.forEach((d) => store.give(d, S / 5)); desks.forEach((d) => send(store, d)); snap("split"); snap("offline");
const f1 = { name: "Lakshmi Das", card: "4821", age: 34 }, f2 = { name: "Laxmi Das", card: "4821", age: 35 };
desks[1].register(f1); desks[3].register(f2); D.forEach((_, i) => serve(i, noon[i])); usual = noon.reduce((a, b) => a + b); snap("issue", { families: [f1, f2] });
D.forEach((_, i) => serve(i, day[i] - noon[i])); usual = day.reduce((a, b) => a + b);   // each phone in the usual app still believes 500 minus its own slips are free
if (Math.max(...day) > S) throw new Error("usual app would have refused"); snap("limit");
const n = 30; desks[0].give("D3", n); sync(desks[0], desks[2]); wait[2] -= n; for (let k = 0; k < n; k++) if (!desks[2].issue(1)) throw new Error("handover"); snap("handover", { moved: n });
lost.add(4); const others = desks[0].view(); snap("lost", { knownD5: others.rights.D5, trueD5: desks[4].rights() });
const live = desks.slice(0, 4); const before = desks.map((d) => fingerprint(d.log.values())); for (let k = 0; k < 2; k++) for (const a of live) for (const b of live) if (a !== b) sync(a, b);
const fam = live[0].view().families; snap("reunion", { fpBefore: before, flag: { a: fam[0], b: fam[1], score: +dupScore(fam[0], fam[1]).toFixed(2) } });
const used = day[4]; const op = closeLost(store, live, { D5: used }); snap("audit", { counted: used, released: op.released });
if (new Set(live.map((d) => fingerprint(d.log.values()))).size !== 1) throw new Error("fingerprints differ");
writeFileSync("scenario.json", JSON.stringify({ S, day, noon, steps }, null, 1)); for (const s of steps) console.log(s.key.padEnd(9), "store", s.store, "left", s.left.join(","), "issued", s.issued.join(","), "wait", s.wait.join(","), "| promised", s.promised, "left", s.leftTotal, "usual", s.usual, s.usualLeft, s.fp.join(" "), JSON.stringify(s.flag ?? s.released ?? s.knownD5 ?? ""));
