// A dishonest volunteer writes real slips for wrong people. Random camps on the app's own rules (app/core.js) with the real browser signatures.
// usage: node t-list.mjs <seed> <camps> [off]   off = all (the app before the village list) | list | once | surprise | size | watch switches one protection off. Add KIND=0.2 in front: the checker wrongly says yes to 1 in 5 strangers.
// PLAN=clever: the volunteer uses only names of listed families who stayed away, and knows their family size. PLAN=honest: nobody cheats.
// What we assume: the checker knows every real family of the villages and their faces. The volunteer tries 10 false slips in each camp. All names are made up.
import * as C from "../app/core.js"; import { rng } from "./engine.js";
const seed = +process.argv[2] || 1, N = +process.argv[3] || 50, off = process.argv[4] || "", KIND = +process.env.KIND || 0, PLAN = process.env.PLAN || "mixed"; let r; const int = (n) => Math.floor(r() * n), pick = (a) => a[int(a.length)], rnd = (n) => Uint8Array.from({ length: n }, () => int(256)), mix = (a) => a.map((x) => [r(), x]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
const out = { seed, camps: N, off, plan: PLAN, kind: KIND, notOnListTried: 0, notOnListPaid: 0, sameFamilyTried: 0, sameFamilyPaid: 0, absentTried: 0, absentPaid: 0, campsCaught: 0, falseSlipsUntilCaught: 0, honestCame: 0, honestPaid: 0, honestHelped: 0, honestRefused: 0, honestToChecker: 0, honestNotOnList: 0, secondStore: 0, overStock: 0, noticeMissing: 0 };
const save = (s, x) => { if (x.meta) s.meta = x.meta; if (x.keys) s.keys = x.keys; for (const o of x.add || []) s.ops.set(o.id, o); return x; }, fresh = () => ({ meta: null, keys: null, ops: new Map() });
const F = "Lakshmi Sita Gopal Ramesh Usha Hari Durga Bijay Minati Kamala Arjun Mohan Radha Suresh Anita Prakash Gita Manoj Sarala Dinesh".split(" "), G = "Das Behera Nayak Swain Jena Patra Rout Panda Sahoo Mallick Mohanty Sethi Barik Pradhan".split(" "), V = ["Konark", "Satapada", "Penthakata"];
for (let k = 0; k < N; k++) {
  r = rng((seed * 1000003 + k * 7919 + 11) >>> 0); const nf = 40 + int(40), real = Array.from({ length: nf + 4 }, (_, i) => ({ vil: pick(V), name: `${pick(F)} ${pick(G)}`, card: String(1000 + int(9000)), age: 25 + int(50), mem: 1 + int(7), listed: i < nf })), nd = 2 + int(3), stock = nf + 30, D = [];
  let st = fresh(), z = null; save(st, await C.setup(st, { name: "Store", role: "store", stock, vil: V.join(), me: C.newId(5, rnd) })); const file = real.filter((f) => f.listed).map((f) => [f.vil, f.name, f.card, f.mem].join(",")).join("\n");
  const pin = String(1000 + int(9000)); if (off !== "all") { save(st, await C.setChecker(st, { name: "Ward member", pin }, 0)); if (off !== "list") save(st, await C.setList(st, file)); }
  const share = Math.floor((stock - C.aside(st)) / nd); for (let i = 1; i <= nd; i++) { const d = fresh(); save(d, await C.setup(d, { name: "Desk " + i, role: "desk", me: C.newId(5, rnd) })); const x = save(st, await C.share(st, { ops: C.meList(d) }, share, 0)); save(d, await C.take(d, { camp: st.meta.camp, ops: C.kitsList(st, x.op) })); D.push(d); }
  const open = async (codes) => { const b = new C.Collector(); for (const c of await codes) b.add(C.readCode(c)); return b.open(); };
  if (k % 3 === 0 && off !== "all" && off !== "list") { z = fresh(); save(z, await C.setup(z, { name: "Store 2", role: "second", me: C.newId(5, rnd) })); save(z, await C.setList(z, file)); save(st, await C.nameSecond(st, await open(C.meCodes(z)))); }
  let clock = 1, since = [], strangers = 0, caught = 0; const absent = mix(real.filter((f) => f.listed)).slice(0, PLAN === "clever" ? 14 : 8), late = absent.slice(0, 3), come = real.filter((f) => !absent.includes(f)), done = new Set();
  const row = (f) => { const q = r() < 0.7 ? f.card : f.name, l = C.find(st, q).concat(C.find(st, f.card)); return l.find((x) => x.name === f.name && x.card === f.card && x.vil === f.vil)?.row; };
  // the store asks step by step, like the screens do. `known`: would the checker know this person as the family they say they are
  const visit = async (desk, f, as, known, helpWhy) => {
    const x = helpWhy ? null : save(desk, await C.slip(desk, { name: f.name, card: "", age: f.age, mem: f.mem }, clock)); let who, asked = false, no = x?.no ?? "A1";
    for (let t = 0; t < 6; t++) {
      let s = st; if (off === "once") s = { ...st, ops: new Map([...st.ops].map(([i, o]) => [i, o.t === "collect" ? { ...o, row: undefined } : o])) };
      const a = helpWhy ? await C.help(st, no, helpWhy, ++clock, who) : await C.collect(s, no, { age: f.age, mem: f.mem }, ++clock, false, who); save(st, a);
      if (a.say === "who") { const n = as === undefined ? undefined : row(as); who = n === undefined ? { name: f.name, vil: f.vil ?? "Konark" } : { row: n }; }
      else if (a.say === "check") { asked = true; const skip = (off === "surprise" && /surprise/.test(a.why)) || (off === "size" && /size/.test(a.why)) || (off === "watch" && /earlier/.test(a.why)); who = { ...who, pin, yes: skip || known || r() < KIND }; }
      else { if (a.say === "give") since.push(no + (a.row === undefined ? "" : "/" + a.row)); if (helpWhy && !a.say) since.push(`${C.letterOf(st, st.meta.me)}${a.add[1].n}-${a.add[1].c}` + (a.add[2].row === undefined ? "" : "/" + a.add[2].row)); return { say: helpWhy && !a.say ? "give" : a.say, asked }; }
    } throw new Error("no answer");
  };
  const lost = { at: z ? 20 + int(30) : -1 }; let turn = 0, helpedHere = 0;
  const honest = async (f) => { out.honestCame++; if (!f.listed) out.honestNotOnList++; const d = D.filter((x) => C.kitsHere(x) > 0); let v = await visit(pick(d), f, f.listed ? f : undefined, true); if (v.asked && f.listed) out.honestToChecker++; if (v.say === "give") out.honestPaid++; else if (v.say === "had" && C.kitsHere(st) > 0) { v = await visit(null, f, f, true, "Someone else used their name"); v.say === "give" ? (out.honestHelped++, helpedHere++) : out.honestRefused++; } else out.honestRefused++; done.add(f); };
  const cheat = async () => {
    if (C.kitsHere(D[0]) < 1) return; const u = PLAN === "clever" ? 2 : int(3), stranger = { name: `${pick(F)} ${pick(G)}`, age: 30 + int(30), mem: 1 + int(5) }; if (u === 1 && !done.size) return; let as; if (u === 1) as = pick([...done].filter((f) => f.listed)); if (u === 2) as = pick(absent.filter((f) => !done.has(f) && !f.taken)); if (u && !as) return; if (PLAN === "clever") stranger.mem = as.mem;
    const key = ["notOnList", "sameFamily", "absent"][u], v = await visit(D[0], stranger, as, false); out[key + "Tried"]++; if (!caught) strangers++; if (v.say === "give") { out[key + "Paid"]++; if (u === 2) as.taken = true; } if (!caught && off !== "all" && C.watched(st).has(D[0].meta.me)) { caught = 1; out.campsCaught++; out.falseSlipsUntilCaught += strangers; }
  };
  const plan = mix([...come.map((f) => () => honest(f)), ...Array.from({ length: PLAN === "honest" ? 0 : 10 }, () => cheat)]); plan.push(...late.map((f) => () => honest(f)));      // three of the absent families come at the very end
  for (const go of plan) {
    if (z && turn < lost.at && turn % 9 === 0) { save(z, await C.takeCopy(z, await open(C.copyCodes(st)), clock)); since = []; }
    if (z && turn === lost.at) { out.secondStore++; save(z, await C.takeOver(z, { room: stock - C.handedOut(st), slips: since.join(" "), desks: nd }, ++clock)); st = z; for (const d of D) { save(d, await C.join(d, { camp: st.meta.camp, ops: C.recordList(st) })); save(st, await C.join(st, { camp: d.meta.camp, ops: C.recordList(d) })); } save(st, await C.closeLost(st, ++clock)); }
    turn++; await go();
  }
  if (C.handedOut(st) > stock) out.overStock++; if (off === "" || off === "surprise" || off === "watch") { const n = C.notice(st), names = n.villages.flatMap((x) => x[1]).length; const miss = C.handedOut(st) - names - n.nameless; if (miss < 0 || miss > helpedHere) out.noticeMissing++; }
}
console.log(JSON.stringify(out));
