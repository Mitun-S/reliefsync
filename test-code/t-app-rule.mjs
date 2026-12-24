// Random camps on the app's own rules (app/core.js): 1 store, 2 to 5 desks, no signal. Codes get lost, scanned twice, scanned by the wrong phone; phones restart and die.
// usage: node t-app-rule.mjs <seed> <camps>
import * as C from "../app/core.js"; import { rng, canonical } from "./engine.js";
const seed = +process.argv[2] || 1, N = +process.argv[3] || 2000, r = rng(seed * 7919), int = (n) => Math.floor(r() * n), rnd = (n) => Uint8Array.from({ length: n }, () => int(256));
const out = { seed, camps: N, steps: 0, overStock: 0, negative: 0, notSame: 0, slips: 0, refused: 0, wrongPhone: 0, scannedTwice: 0, restarts: 0, dead: 0, viaCodes: 0, badCodesAccepted: 0, syncLaterOver: 0 };
const save = (s, x) => { if (x.meta) s.meta = x.meta; for (const o of x.add || []) { if (s.ops.has(o.id)) throw new Error("same id twice"); s.ops.set(o.id, o); } return x; };
const tryIt = (f) => { try { return f(); } catch (e) { if (!(e instanceof C.Stop)) throw e; return null; } };
const hello = (s) => ({ camp: s.meta.camp, ops: [[...s.ops.values()].find((o) => o.t === "hello" && o.by === s.meta.me)] });
for (let k = 0; k < N; k++) {
  const stock = 5 + int(40), nd = 2 + int(4), codes = k % 50 === 0, P = []; if (codes) out.viaCodes++;
  for (let i = 0; i <= nd; i++) { const s = { meta: null, ops: new Map() }; save(s, C.setup(s, i ? { name: "Desk " + i, role: "desk", me: C.newId(5, rnd) } : { name: "Store", role: "store", stock, me: C.newId(5, rnd), camp: C.newId(4, rnd) })); P.push(s); }
  const sent = []; let later = 0; const seenLater = P.map(() => 0), real = [...P];
  const giveTo = async (a, b, q) => { const x = tryIt(() => save(a, C.share(a, hello(b), q, 0))); if (!x) { out.refused++; return; } let c = { camp: a.meta.camp, ops: [...hello(a).ops, x.op] }; if (codes) c = C.readCode(C.kitsCode(a, x.op)); sent.push([c, b]); if (r() < 0.8) tryIt(() => save(b, C.take(b, c))); };
  for (let i = 1; i <= nd; i++) await giveTo(P[0], P[i], Math.max(1, Math.floor(stock / (nd + (r() < 0.5)))));
  const steps = 25 + int(60); out.steps += steps;
  for (let t = 0; t < steps; t++) {
    const i = int(P.length), a = P[i], j = int(P.length), b = P[j], z = r();
    if (z < 0.6) { if (seenLater[i] < stock) { later++; seenLater[i]++; } if (!tryIt(() => save(a, C.slip(a, { name: "A " + "bcdefgh"[int(7)], card: "", age: 20 + int(60), mem: 1 + int(6) }, 0)))) out.refused++; else out.slips++; }
    else if (z < 0.72) { if (a !== b) await giveTo(a, b, 1 + int(8)); }
    else if (z < 0.8 && sent.length) { const [c, to] = sent[int(sent.length)], who = r() < 0.5 ? to : b, had = who.ops.size, x = tryIt(() => save(who, C.take(who, c))); if (who.meta.me !== to.meta.me) { out.wrongPhone++; if (x || who.ops.size !== had) out.badCodesAccepted++; } else if (x?.again) out.scannedTwice++; }
    else if (z < 0.93) { if (a !== b && a.meta.camp && b.meta.camp) { let c = { camp: a.meta.camp, ops: [...a.ops.values()] }; if (codes) { const box = new C.Collector(), all = await C.recordCodes(a); for (const y of all.sort(() => r() - 0.5)) box.add(C.readCode(y)); c = await box.open(); } if (!tryIt(() => save(b, C.join(b, c)))) throw new Error("honest join refused"); const m = Math.max(seenLater[i], seenLater[j]); seenLater[j] = m; } }
    else if (z < 0.97) { const s = JSON.parse(JSON.stringify([a.meta, [...a.ops]])); a.meta = s[0]; a.ops = new Map(s[1]); out.restarts++; }
    else if (P.length > 2 && i && r() < 0.3) { P.splice(i, 1); seenLater.splice(i, 1); out.dead++; }
    if (C.kitsHere(a) < 0) out.negative++;
  }
  const all = new Map(); for (const s of real) for (const o of s.ops.values()) { const old = all.get(o.id); if (old && canonical(old) !== canonical(o)) out.notSame++; all.set(o.id, o); }
  let given = 0; for (const o of all.values()) if (o.t === "issue") given++; if (given > stock) out.overStock++; if (later > stock) out.syncLaterOver++;
  for (let n = 0; n < 2; n++) for (const a of P) for (const b of P) if (a !== b && a.meta.camp && b.meta.camp) save(b, C.join(b, { camp: a.meta.camp, ops: [...a.ops.values()] }));
  const lists = P.filter((s) => s.meta.camp).map((s) => [...s.ops.values()].map(canonical).sort().join("\n")); if (new Set(lists).size > 1) out.notSame++;
}
console.log(JSON.stringify(out));
