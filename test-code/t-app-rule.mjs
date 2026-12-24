// Random camps on the app's own rules (app/core.js): 1 store, 2 to 5 desks, no signal. Codes get lost, scanned twice, scanned by the wrong phone. Phones restart, get lost and come back. Someone tries false codes and false slips.
// usage: node t-app-rule.mjs <seed> <camps> [off]   off = signature | letters | once | wait switches one protection off, to show that this test can fail.
// Most camps use a quick stand-in for the signatures, so that thousands fit in a minute. Every 100th camp uses the real browser signatures and goes through the real QR texts.
import * as C from "../app/core.js"; import { lock, ABC, LETTERS } from "../app/lock.js"; import { rng, canonical, fold, valid } from "./engine.js";
const seed = +process.argv[2] || 1, N = +process.argv[3] || 1000, off = process.argv[4] || "", r = rng(seed * 7919 + 5), int = (n) => Math.floor(r() * n), rnd = (n) => Uint8Array.from({ length: n }, () => int(256)), pick = (a) => a[int(a.length)];
const out = { seed, camps: N, off, realSignatureCamps: 0, steps: 0, overStock: 0, kitsOver: 0, negative: 0, notSame: 0, slips: 0, refusedAtLimit: 0, falseCodesTried: 0, falseCodesAccepted: 0, falseSlipsTried: 0, falseSlipsAccepted: 0, usedSlipsTried: 0, usedSlipsAccepted: 0, wrongPhoneAccepted: 0, scannedTwice: 0, collected: 0, honestSlipsAsked: 0, honestSlipsTurnedAway: 0, restarts: 0, phonesLost: 0, lostClosed: 0, earlyCloseRefused: 0, freed: 0, cameBack: 0, lateSlipsRefused: 0, lateSlipsPaid: 0, syncLaterOver: 0 };
// stand-in: a signature is a keyed hash. Only the holder of `sign` can make it, the check looks the key up
const h64 = (t) => { let a = 0x811c9dc5, b = 0x1b873593; for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193); b = Math.imul(b ^ c, 0x85ebca6b) ^ (b >>> 13); } return [a >>> 0, b >>> 0]; }, B = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
const long = (t, n) => { let [a, b] = h64(t), o = ""; while (o.length < n) { a = Math.imul(a ^ (a >>> 15), 0x2c1b3c6d) >>> 0; b = Math.imul(b ^ (b >>> 12), 0x297a2d39) >>> 0; o += B[(a ^ b) & 63]; a = (a + 0x9e3779b9) >>> 0; } return o; }, secret = new Map(); let made = 0;
const quick = { async make() { const s = `${seed}/${++made}`, pub = long("pub" + s, 174); secret.set(pub, s); return { sign: s, dh: s, pub }; }, async sign(k, t) { return long(k.sign + "|" + t, 86); }, async verify(pub, t, sig) { return sig === long(secret.get(pub) + "|" + t, 86); }, async print(t) { return [...long("p" + t, 12)].map((c) => ABC[c.charCodeAt(0) % 32]).join(""); }, async letters(k, pub, t) { const two = [secret.get(k.pub), secret.get(pub)].sort().join(); return [...long(two + t, 4)].map((c) => LETTERS[c.charCodeAt(0) % 18]).join(""); } };
const pal = (x) => (off === "signature" ? { ...x, verify: async () => true } : off === "letters" ? { ...x, letters: async () => "ACDE" } : x);
const save = (s, x) => { if (x.meta) s.meta = x.meta; if (x.keys) s.keys = x.keys; for (const o of x.add || []) { if (s.ops.has(o.id)) throw new Error("same id twice"); s.ops.set(o.id, o); } return x; };
const tryIt = async (f) => { try { return await f(); } catch (e) { if (!(e instanceof C.Stop)) throw e; return null; } }, near = (t) => t[0] + (t[1] === "A" ? "B" : "A") + t.slice(2);
for (let k = 0; k < N; k++) {
  const real = k % 100 === 0, L = pal(real ? lock : quick); C.useLock(L); out.realSignatureCamps += real; let clock = 0;
  const wire = async (kind, camp, ops) => { if (!real) return { kind, camp, ops: structuredClone(ops) }; const box = new C.Collector(); for (const t of (await C.codes(kind, camp, ops)).sort(() => r() - 0.5)) box.add(C.readCode(t)); return box.open(); };
  const me = (s) => wire("ME", s.meta.camp, C.meList(s)), kits = (s, op) => wire("KITS", s.meta.camp, C.kitsList(s, op)), rec = (s) => wire("REC", s.meta.camp, C.recordList(s));
  const stock = 5 + int(40), nd = 2 + int(4), P = [], fresh = () => ({ meta: null, keys: null, ops: new Map() }); for (let i = 0; i <= nd; i++) { const s = fresh(); save(s, await C.setup(s, i ? { name: "Desk " + i, role: "desk", me: C.newId(5, rnd) } : { name: "Store", role: "store", stock, vil: "Konark, Satapada", me: C.newId(5, rnd) })); P.push(s); }
  const st = P[0], everyone = [...P], sent = [], paper = []; let gone = []; const later = P.map(() => 0); let laterAll = 0;      // paper: the real slips families hold
  const thief = await L.make(), thiefId = C.newId(5, rnd);
  const giveTo = async (a, b, q) => { const m = await me(b), x = await tryIt(async () => save(a, await C.share(a, m, q, 0))); if (!x) return; const c = await kits(a, x.op); sent.push([c, b]); if (r() < 0.8) await tryIt(async () => save(b, await C.take(b, structuredClone(c)))); };
  const joinTo = async (a, b) => { const c = await rec(a), x = await tryIt(async () => save(b, await C.join(b, c))); if (!x) throw new Error("honest join refused"); };
  for (let i = 1; i <= nd; i++) await giveTo(st, P[i], Math.max(1, Math.floor(stock / (nd + (r() < 0.5)))));
  const collect = async (no, kind) => {      // returns what the store screen says
    let s = st; if (off === "once") { s = { ...st, ops: new Map([...st.ops].filter(([, o]) => !(o.t === "collect" && kind === "used" && no.startsWith(C.letterOf(st, o.d) + o.n + "-")))) }; }
    const x = await C.collect(s, no, ++clock); if (x.say === "give") { out.collected++; if (kind === "used") { out.usedSlipsAccepted++; return "give"; } save(st, x); } return x.say;
  };
  const forge = async (who) => {            // a false code of a random kind. The forger knows everything the phone `from` ever showed, but not its key
    const from = pick(P.filter((p) => p.meta.camp)), camp = from.meta.camp, base = C.recordList(from), seqs = base.filter((o) => o.by === from.meta.me).length + 1 + int(3), kind = int(6), q = 1 + int(20);
    const f = { id: `${from.meta.me}:${seqs}`, by: from.meta.me, t: "transfer", from: from.meta.me, to: who.meta.me, q, at: 0 }; if (from === st) { f.no = "A"; f.kh = await L.print(who.ops.get(who.meta.me + ":1").k); }
    let ops; const old = [...sent].map(([c]) => c.ops.at(-1)).filter((o) => o.to === who.meta.me && !who.ops.has(o.id));
    if (kind === 0) { f.sig = await L.sign(thief, camp + canonical(f)); ops = [...base, f]; }                                                             // signed with the wrong key
    else if (kind === 1) { const o = pick(base.filter((o) => o.sig)); if (!o) return; f.sig = o.sig; ops = [...base, f]; }                                    // a signature copied from another record
    else if (kind === 2) { if (!old.length) return; const o = { ...pick(old) }; o.q += q; ops = [...base.filter((x) => x.id !== o.id), o]; }                   // a real code with a bigger number
    else if (kind === 3) { const hello = { id: thiefId + ":1", by: thiefId, t: "hello", name: "Desk 9", k: thief.pub }, o = { ...f, id: thiefId + ":2", by: thiefId, from: thiefId }; delete o.no; delete o.kh; o.sig = await L.sign(thief, camp + canonical(o)); ops = [...base, hello, o]; }      // a phone the store never supplied
    else if (kind === 4) { const o = { id: `${st.meta.me}:${900 + int(9)}`, by: st.meta.me, t: "lost", d: from.meta.me, until: 0, at: 0 }; o.sig = await L.sign(thief, camp + canonical(o)); ops = [...base, o]; }                     // a false "phone lost" message
    else { if (!who.meta.camp || who === st) return; const o = { ...f, id: `${st.meta.me}:${900 + int(9)}`, by: st.meta.me, from: st.meta.me, no: "A", kh: await L.print(thief.pub), to: thiefId }; o.sig = await L.sign(thief, camp + canonical(o)); ops = [...base, o]; }      // a false first hand-over
    out.falseCodesTried++; const takes = kind !== 4 && kind !== 5 && r() < 0.5, x = await tryIt(async () => save(who, takes ? await C.take(who, { camp, ops }) : await C.join(who, { camp, ops }))); if (x?.add.some((o) => ops.includes(o) && !base.includes(o))) { out.falseCodesAccepted++; return x; } return null;
  };
  const steps = 30 + int(60); out.steps += steps; let spoiled = false;
  for (let t = 0; t < steps && !spoiled; t++) {
    const i = int(P.length), a = P[i], b = pick(P), z = r();
    if (z < 0.42) { if (later[everyone.indexOf(a)] < stock) { laterAll++; later[everyone.indexOf(a)]++; } const x = await tryIt(async () => save(a, await C.slip(a, { name: "A " + "bcdefgh"[int(7)], card: "", age: 20 + int(60), mem: 1 + int(6), vil: "Konark" }, 0))); if (x) { out.slips++; paper.push({ no: x.no, d: a.meta.me, used: false }); } else out.refusedAtLimit++; }
    else if (z < 0.52) { if (a !== b) await giveTo(a, b, 1 + int(8)); }
    else if (z < 0.57 && sent.length) { const [c, to] = pick(sent), who = r() < 0.5 ? to : b, had = who.ops.size, x = await tryIt(async () => save(who, await C.take(who, structuredClone(c)))); if (who.meta.me !== to.meta.me) { if (x || who.ops.size !== had) out.wrongPhoneAccepted++; } else if (x?.again) out.scannedTwice++; }
    else if (z < 0.7) { if (a !== b && a.meta.camp && b.meta.camp) { await joinTo(a, b); const p = everyone.indexOf(a), q = everyone.indexOf(b); later[q] = Math.max(later[p], later[q]); } }
    else if (z < 0.86 && paper.length) {
      const s = pick(paper), w = r();
      if (w < 0.15) { const no = r() < 0.5 ? s.no.slice(0, -4) + pick(LETTERS) + pick(LETTERS) + pick(LETTERS) + pick(LETTERS) : s.no.replace(/\d+/, (n) => +n + 1 + int(5)); if (!paper.some((p) => p.no === no)) { out.falseSlipsTried++; const seen = await collect(no, "false"); if (seen === "give") { out.falseSlipsAccepted++; } } }
      else if (s.used) { out.usedSlipsTried++; await collect(s.no, "used"); }
      else { const dead = C.all(st, "close").some((o) => s.d in o.used), say = await collect(s.no, "real"); if (dead) { say === "give" ? out.lateSlipsPaid++ : out.lateSlipsRefused++; } else { out.honestSlipsAsked++; if (say === "give") s.used = true; else { out.honestSlipsTurnedAway++; } } }
    }
    else if (z < 0.9) { const x = await forge(b); if (x && off === "signature") spoiled = true; }
    else if (z < 0.92) { a.meta = structuredClone(a.meta); a.ops = new Map(structuredClone([...a.ops])); out.restarts++; }
    else if (z < 0.945 && P.length > 2 && i) { P.splice(i, 1); gone.push(a); out.phonesLost++; if (C.desks(st).has(a.meta.me)) save(st, await C.reportLost(st, a.meta.me, clock + int(3), clock)); }
    else if (z < 0.96 && gone.length) { const g = pick(gone); out.cameBack++; if (r() < 0.5 && g.meta.camp) await joinTo(st, g); else if (C.kitsHere(g) > 0 && r() < 0.7) await giveTo(g, b, 1 + int(3)); else { const x = await tryIt(async () => save(g, await C.slip(g, { name: "B c", card: "", age: 40, mem: 2 }, 0))); if (x) paper.push({ no: x.no, d: g.meta.me, used: false }); } }      // a lost phone is found, or someone keeps using it
    else if (C.lostNow(st).length) {
      if (r() < 0.6) for (const p of P) if (p !== st && p.meta.camp) { await joinTo(st, p); await joinTo(p, st); } clock += int(4);
      let s = st; if (off === "wait") s = { ...st, ops: new Map([...st.ops, ...C.waitingFor(st).flatMap((d, n) => C.lostNow(st).map((o, m) => [`${d}:9${n}${m}`, { id: `${d}:9${n}${m}`, by: d, t: "ack", lost: o.id }]))]) };
      const x = await tryIt(async () => save(st, await C.closeLost(s, clock))); if (x) { out.lostClosed++; out.freed += x.released; } else out.earlyCloseRefused++;
    }
    if (C.kitsHere(a) < 0) out.negative++;
  }
  // after the camp: every record of every phone together
  const all = new Map(); for (const s of everyone) for (const o of s.ops.values()) { const old = all.get(o.id); if (old && canonical(old) !== canonical(o)) out.notSame++; all.set(o.id, o); }
  const v = fold(all.values()), closed = v.closed; let hold = 0; for (const s of everyone) if (!(s.meta.me in closed)) hold += Math.max(0, C.kitsHere(s)); if (v.totalIssued + hold > stock) out.overStock++;
  const kitsOut = [...st.ops.values()].filter((o) => o.t === "collect").length; if (kitsOut > stock) out.kitsOver++; if (laterAll > stock) out.syncLaterOver++;
  // kits that a lost phone sent too late are refused by the receiver on purpose, so they are left out when the lists are compared
  if (!spoiled && !off) { for (let n = 0; n < 2; n++) for (const a of P) for (const b of P) if (a !== b && a.meta.camp && b.meta.camp) await joinTo(a, b); const lost = new Set(C.all(st, "lost").map((o) => o.d)), lists = P.filter((s) => s.meta.camp).map((s) => C.recordList(s).filter((o) => !(o.t === "transfer" && lost.has(o.from))).map(canonical).sort().join("\n")); if (new Set(lists).size > 1) out.notSame++; }
}
console.log(JSON.stringify(out));
