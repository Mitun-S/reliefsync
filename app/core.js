// What the app may and may not do. No screen or storage code here, so the tests can run the same file.
// state = { meta: { me, name, role, camp, root } | null, keys, ops: Map(id -> record) }. Functions return what to save ({ add, meta, keys }) and never change state themselves.
// Trust: the camp code is a short print of the store phone's key. The store signs every first hand-over, so it decides which phones belong to the camp.
import { fold, valid, canonical, matchScore, nameSim, CUT } from "../test-code/engine.js";
import { lock as real, ABC, LETTERS, b64, un64 } from "./lock.js";
let L = real; export const useLock = (x) => { L = x; };                 // the tests swap in a fast stand-in for the big runs

export class Stop extends Error {}                       // a problem the volunteer can understand and fix
const stop = (m) => { throw new Stop(m); };
export const newId = (n, rnd = (k) => crypto.getRandomValues(new Uint8Array(k))) => [...rnd(n)].map((x) => ABC[x % 32]).join("");
const isId = (x, n) => typeof x === "string" && x.length === n && [...x].every((c) => ABC.includes(c));
const whole = (x, lo, hi) => Number.isInteger(x) && x >= lo && x <= hi, text = (x, n) => typeof x === "string" && x.length <= n;
const MAX = 100000, NO = /^[A-Z]{1,2}$/, SIGNED = new Set(["stock", "transfer", "lost", "ack", "close", "second"]), STORE_ONLY = new Set(["stock", "lost", "close", "second", "help"]), LOCAL = new Set(["collect", "try", "no"]);

// ---------- reading the records ----------
export const all = (s, t) => [...s.ops.values()].filter((o) => o.t === t);
export const picture = (s) => fold(s.ops.values());
export const kitsHere = (s) => (s.meta ? Math.max(0, picture(s).rights[s.meta.me] ?? 0) : 0);
export const names = (s) => Object.fromEntries(all(s, "hello").map((o) => [o.by, o.name]));
// The store phone may name one second store phone. It sleeps until it reports the first one lost. After that it is the store.
const secondIn = (ops, root) => { for (const o of ops) if (o.t === "second" && o.by === root) return o; };
export const second = (s) => secondIn(s.ops.values(), s.meta.root);
export const tookOver = (s) => { const x = s.meta?.root && second(s)?.d; return !!x && all(s, "lost").some((o) => o.d === s.meta.root && o.by === x); };
export const isStore = (s) => s.meta?.role === "store" || (s.meta?.role === "second" && tookOver(s));
export const aside = (s) => all(s, "stock")[0]?.aside ?? 0;          // help kits, for families who are refused by mistake
export const villages = (s) => all(s, "stock")[0]?.vil ?? [];
export const lostNow = (s) => { const done = new Set(all(s, "close").flatMap((o) => Object.keys(o.used))); return all(s, "lost").filter((o) => !done.has(o.d)); };
export const isLost = (s, d) => all(s, "lost").some((o) => o.d === d);
const closedSet = (s) => new Set(all(s, "close").flatMap((o) => Object.keys(o.used)));
const seqOf = (id) => +id.split(":")[1];
const nextSeq = (s) => { let m = 0; for (const o of s.ops.values()) if (o.by === s.meta.me) m = Math.max(m, seqOf(o.id)); return m + 1; };
function writer(s, meta = s.meta, keys = s.keys) { let q = s.meta ? nextSeq(s) : 1; return async (o) => { const op = { id: `${meta.me}:${q++}`, by: meta.me, ...o }; if (SIGNED.has(o.t)) op.sig = await L.sign(keys, meta.camp + canonical(op)); return op; }; }
const first = (list, root) => { const l = [...list], two = secondIn(l, root)?.d, m = new Map(), key = (o) => (o.from === root ? 0 : 1e7) + seqOf(o.id); for (const o of l) if (o.t === "transfer" && (o.from === root || o.from === two)) { const x = m.get(o.to); if (!x || key(o) < key(x)) m.set(o.to, o); } m.delete(two); return m; };       // the store's first hand-over to each desk
export const desks = (s) => first(s.ops.values(), s.meta.root);
const helloOf = (s, d) => s.ops.get(d + ":1"), isBoss = (s, d) => d === s.meta.root || d === second(s)?.d, sponsor = (s, d) => (isBoss(s, d) ? d : desks(s).get(d)?.from);
export const letterOf = (s, d) => (d === s.meta.root ? "S" : d === second(s)?.d ? "Z" : desks(s).get(d)?.no);
const nthLetter = (n) => { const a = "ABCDEFGHJKLMNPQRTUVWXY"; return n < 22 ? a[n] : a[Math.floor(n / 22) - 1] + a[n % 22]; };

// ---------- things a volunteer can do ----------
export async function setup(s, { name, role, stock, vil = "", keep, me = newId(5) }) {
  if (s.meta) stop("This phone is already set up.");
  name = (name || "").trim(); if (!name || name.length > 24) stop("Type a short name for this phone, like Desk 1.");
  const list = [...new Set(vil.split(/[,\n]/).map((x) => x.trim().replace(/\s+/g, " ")).filter(Boolean))]; if (list.length > 30 || list.some((x) => x.length > 24)) stop("Type up to 30 villages, with short names.");
  if (role === "store" && !whole(stock, 1, MAX)) stop("Type how many kits the store has.");
  if (role === "store") { keep = keep === undefined || keep === "" ? (stock < 10 ? 0 : Math.ceil(stock * 0.02)) : Number(keep); if (!whole(keep, 0, stock)) stop("Type how many help kits to keep."); }
  const keys = await L.make(), camp = role === "store" ? await L.print(keys.pub) : null, meta = { me, name, role, camp, root: role === "store" ? me : null }, w = writer(s, meta, keys);
  const add = [await w({ t: "hello", name, k: keys.pub })]; if (role === "store") add.push(await w({ t: "stock", q: stock, holder: me, vil: list, aside: keep }));
  return { meta, keys, add };
}
export function cleanFamily(f) {
  const name = (f.name || "").trim().replace(/\s+/g, " "), card = (f.card || "").trim(), vil = (f.vil || "").trim();
  if (!name || name.length > 60) stop("Type the name of the head of the family.");
  if (!/^(\d{4})?$/.test(card)) stop("Type the last 4 digits of the ration card, or leave it empty.");
  if (!whole(f.age, 18, 120)) stop("Type an age between 18 and 120.");
  if (!whole(f.mem, 1, 30)) stop("Type how many people are in the family.");
  if (vil.length > 24) stop("The village name is too long."); return { name, card, age: f.age, mem: f.mem, vil };
}
const slipText = (camp, no, n, age, mem) => `slip|${camp}|${no}${n}|${age}|${mem}`;        // the letters also depend on two answers that are not written on the slip
const myLetters = async (s, no, n, age, mem) => L.spell(await L.shared(s.keys, helloOf(s, sponsor(s, s.meta.me)).k), slipText(s.meta.camp, no, n, age, mem));
export async function slip(s, family, at) {
  const f = cleanFamily(family); if (!s.meta) stop("Set up this phone first.");
  if (isLost(s, s.meta.me)) stop("The store reported this phone as lost. It cannot give slips.");
  if (kitsHere(s) < 1) stop("No kits left on this phone.");                                       // THE RULE
  if (isStore(s) && kitsHere(s) <= aside(s)) stop(`The last ${aside(s)} kits are for families refused by mistake. Use Help this family.`);
  const no = letterOf(s, s.meta.me), n = all(s, "issue").filter((o) => o.by === s.meta.me).length + 1, w = writer(s);
  const fam = await w({ t: "register", ...f }), op = await w({ t: "issue", q: 1, fam: fam.id, n, c: await myLetters(s, no, n, f.age, f.mem), at });
  return { add: [fam, op], no: `${no}${n}-${op.c}` };
}
export const slipNo = (s, o) => `${letterOf(s, o.by) ?? "?"}${o.n}-${o.c}`;
export async function share(s, code, q, at, helpToo = false) {
  if (!s.meta?.camp) stop("This phone has no kits to share yet."); if (code.camp) sameCamp(s, code.camp);
  const hello = code.ops[0], to = hello.by; if (to === s.meta.me) stop("That is this phone's own code. Scan the other phone.");
  if (isLost(s, s.meta.me)) stop("The store reported this phone as lost. It cannot share kits.");
  if (isLost(s, to)) stop("That phone was reported lost. On that phone, open Totals and choose Start again.");
  if (!whole(q, 1, MAX)) stop("Type how many kits to share.");
  const have = kitsHere(s); if (q > have) stop(`This phone has only ${have} to share.`);           // only the holder gives
  if (isStore(s) && !helpToo && have - q < aside(s)) stop(`Keep ${aside(s)} kits for families refused by mistake. You can share up to ${Math.max(0, have - aside(s))}.`);
  if (!okRecord(hello)) stop("This code does not make sense."); if (to === second(s)?.d) stop("That is the second store phone. It gets a copy, not kits."); const old = s.ops.get(hello.id); if (old && canonical(old) !== canonical(hello)) stop("Another phone already uses this name and number. Start again on that phone.");
  const o = { t: "transfer", from: s.meta.me, to, q, at }, add = [];
  if (isStore(s)) { const d = desks(s); o.no = d.get(to)?.no ?? nthLetter(d.size); o.kh = await L.print(hello.k); if (!old) add.push(hello); }
  else { if (!code.camp) stop("That phone must get its first kits from the store."); add.push(...(await vet(s, code.ops))); const mine = all(s, "transfer").filter((x) => x.by === s.meta.me); o.m = mine.length + 1; o.g = mine.reduce((n, x) => n + x.q, q); o.u = all(s, "issue").filter((x) => x.by === s.meta.me).length; }      // m-th sharing, g given in all, u slips written
  const op = await writer(s)(o); return { add: [...add, op], op };
}
export async function decide(s, a, b, same) { return { add: [await writer(s)({ t: "decide", a, b, same })] }; }

// ---------- the store: one slip, one kit ----------
const got = (s, set) => { let n = 0; for (const o of valid(s.ops.values())) if (o.t === "transfer") { if (set.has(o.to)) n += o.q; if (set.has(o.from)) n -= o.q; } else if (o.t === "stock" && set.has(o.by)) n += o.q; else if (o.t === "close" && set.has(o.holder)) n += o.released; return n; };
export function taken(s) { const m = new Map(), put = (d, n) => (m.get(d) ?? m.set(d, new Set()).get(d)).add(n); for (const o of all(s, "collect")) put(o.d, o.n); for (const [d, l] of Object.entries(s.meta.done ?? {})) for (const [a, b] of l) for (let n = a; n <= b; n++) put(d, n); return m; }      // slips that got their kit, also those from the last copy
const collected = (s, set) => { let n = 0; for (const [d, x] of taken(s)) if (set.has(d)) n += x.size; return n; };
export const handedOut = (s) => { let n = 0; for (const x of taken(s).values()) n += x.size; return n; };
// Which kits are really there. An altered phone can pass the same kits to two desks, or pass on kits it already used for slips. Here every kit counts once, so a slip is paid only while a real kit stands behind it.
export function backed(s) {
  const have = new Map(), add = (d, n) => have.set(d, (have.get(d) ?? 0) + n), free = (d) => Math.max(0, have.get(d) ?? 0); for (const [d, x] of taken(s)) add(d, -x.size); const todo = [];
  for (const o of valid(s.ops.values())) if (o.t === "stock") add(o.by, o.q); else if (o.t === "transfer") todo.push({ from: [o.from], to: o.to, q: o.q }); else if (o.t === "close") todo.push({ from: Object.keys(o.used), to: o.holder, q: o.released });
  const move = (x, d, n) => { add(d, -n); add(x.to, n); x.q -= n; return n; }, pull = (to, need, seen) => { let n = 0; for (const x of todo) if (x.to === to && x.q > 0) for (const d of x.from) { if (n >= need || seen.has(d)) continue; const want = Math.min(x.q, need - n); if (free(d) < want) pull(d, want - free(d), new Set([...seen, d])); n += move(x, d, Math.min(want, free(d))); } return n; };
  for (const [d, x] of [...have]) if (x < 0) pull(d, -x, new Set([d]));      // first the slips that already got a kit, so two store phones count the same way
  for (let moved = true; moved; ) { moved = false; for (const x of todo) for (const d of x.from) { const n = Math.min(x.q, free(d)); if (n > 0) { move(x, d, n); moved = true; } } } return have;
}
export const TRIES = 3;
const parse = (raw) => /^([A-Z]{1,2})(\d{1,6})([A-Z]{4})?$/.exec(String(raw).toUpperCase().replace(/[\s.\-]/g, "")), deskOf = (s, x) => (x === "S" ? s.meta.root : x === "Z" ? second(s)?.d : [...desks(s)].find(([, o]) => o.no === x)?.[0]);
export async function collect(s, raw, ask, at, sure = false, who) {      // ask = { age, mem }: what the family says. sure: a person compared the family with the joined record. who: the family on the village list, and the answer of the village checker
  if (!isStore(s)) stop("Only the store phone checks slips."); if (isLost(s, s.meta.me)) stop("This phone was reported lost. Use the second store phone.");
  const m = parse(raw), bad = { say: "wrong", why: "The number, the letters or the two answers do not fit together." }; if (!m || !m[3]) return { say: "wrong", why: "A slip number looks like B14-RTLX." };
  const no = m[1], n = +m[2], d = deskOf(s, no), k = d && helloOf(s, d)?.k; if (!k) return { ...bad, why: `This phone knows no desk with the letter ${no}. Check the slip.` };
  const gave = all(s, "transfer").some((o) => o.from === s.meta.me && o.to === d), keys = [...(gave || sponsor(s, d) === s.meta.me ? [await L.shared(s.keys, k)] : []), ...(s.meta.box?.[d] ? [s.meta.box[d]] : [])], known = sponsor(s, d) === s.meta.me || !!s.meta.box?.[d];      // two secrets if the desk never scanned the lost store's first code and started with this phone
  const rec = all(s, "issue").find((o) => o.by === d && o.n === n), fam = rec && s.ops.get(rec.fam);
  const fits = async (age, mem) => (await Promise.all(keys.map((x) => L.spell(x, slipText(s.meta.camp, no, n, age, mem))))).includes(m[3]) || (!known && fam?.t === "register" && rec.c === m[3] && fam.age === age && fam.mem === mem);      // no secret for this desk yet (it came after the last copy): use the joined record
  const real = fam?.t === "register" && (await fits(fam.age, fam.mem));      // real: the records say this slip exists
  const tries = all(s, "try").filter((o) => o.d === d && o.n === n).length; let good = sure && real;
  if (!good) { if (tries >= TRIES) return real ? { say: "ask", family: fam } : { say: "hold", why: `${TRIES} wrong answers. Join records with that desk. Then this phone can show who the slip is for.` }; for (const x of [0, 1, -1, 2, -2]) if (!good && whole(ask?.age, 1, 130)) good = await fits(ask.age + x, ask.mem); }
  if (!good) { const op = await writer(s)({ t: "try", d, n, at }); return { ...bad, add: [op], left: TRIES - 1 - tries, why: real ? "The slip is real, but the answers do not fit. Ask again." : known ? bad.why : "This phone does not know that desk yet. Join records with it, then try again." }; }
  if (taken(s).get(d)?.has(n)) return { say: "used", at: all(s, "collect").find((o) => o.d === d && o.n === n)?.at };
  if (closedSet(s).has(d)) return { say: "late", why: "Slips from this lost phone have ended. Send the family to a desk for a new slip." };
  const have = got(s, new Set([d])); if (n > have) return { say: "over", why: `This is slip ${n}, but that desk has only ${have} kits as far as the store knows. Join records with it. If this stays, the desk wrote too many slips.` };       // slip numbers count up, so an honest desk never passes its share
  if ((backed(s).get(d) ?? 0) < 1) return { say: "over", why: "The kits behind this slip were already used through another desk. Look at Totals: one phone gave the same kits twice." };
  const x = await person(s, d, n, who, at, sure ? fam?.mem : ask?.mem); if (x.say) return { ...x, slip: `${no}${n}` };
  const op = await writer(s)({ t: "collect", d, n, at, ...x }); return { say: "give", add: [op], family: fam, row: x.row };
}

// ---------- the village checks, not the volunteer ----------
// The list of families stays on the store phones. It never goes into a code. Each family on it gets one kit.
const cells = (l) => { const out = []; let c = "", q = false; for (let i = 0; i < l.length; i++) { const x = l[i]; if (x === '"') { if (q && l[i + 1] === '"') { c += x; i++; } else q = !q; } else if (!q && (x === "," || x === ";" || x === "\t")) { out.push(c); c = ""; } else c += x; } return [...out, c].map((x) => x.trim().replace(/\s+/g, " ")); };
export function readList(raw) {      // one family per line: village, head of the family, last 4 card digits, people
  const rows = new Map(); String(raw).replace(/^\ufeff/, "").split(/\r?\n/).forEach((l, i) => {
    if (!l.trim()) return; const [v, n, c = "", m = ""] = cells(l); if (!i && /village/i.test(v)) return;
    if (!v || !n || v.length > 24 || n.length > 60 || !/^(\d{4})?$/.test(c) || !(m === "" || whole(+m, 1, 30))) stop(`Line ${i + 1} does not fit. Write: village, head of the family, last 4 card digits, people.`);
    const o = [v, n, c, m === "" ? 0 : +m]; rows.set(JSON.stringify(o).toLowerCase(), o);
  });
  if (!rows.size) stop("The list is empty."); if (rows.size > 5000) stop("This list is too long. Use up to 5,000 families."); return [...rows].sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)).map((x) => x[1]);
}
const keeper = (s) => { if (s.meta?.role !== "store" && s.meta?.role !== "second") stop("Only the store phones can do this."); };
export function served(s) {      // number on the list -> the slip that got its kit
  const m = new Map(); for (const [a, b] of s.meta.rows ?? []) for (let i = a; i <= b; i++) m.set(i, {}); for (const o of all(s, "collect")) if (o.row !== undefined) m.set(o.row, m.get(o.row)?.d ? m.get(o.row) : { d: o.d, n: o.n, at: o.at }); return m;
}
export async function setList(s, raw) {
  keeper(s); if (!s.meta.pin && s.meta.role === "store") stop("Choose the village checker first."); const list = readList(raw), id = await L.print(JSON.stringify(list));
  if (s.meta.listId && s.meta.listId !== id && (s.meta.role === "second" || served(s).size)) stop(s.meta.role === "second" ? "This is not the same list as on the store phone." : "Kits were already given with the first list. It cannot change now."); return { meta: { ...s.meta, list, listId: id }, many: list.length };
}
const pinPrint = (s, pin) => L.print(`checker|${s.meta.camp}|${pin}`);
async function pinOk(s, pin, at) {      // ok, or what to say and the count of wrong tries
  const p = s.meta.pin; if (at < (p.until ?? 0)) return { why: "Too many wrong PINs. Wait one minute." }; if ((await pinPrint(s, pin)) === p.h) return p.bad ? { ok: true, meta: { ...s.meta, pin: { ...p, bad: 0 } } } : { ok: true };
  const bad = (p.bad ?? 0) + 1; return { why: "This PIN is not right.", meta: { ...s.meta, pin: { ...p, bad: bad % TRIES, until: bad % TRIES ? 0 : at + 60 } } };
}
export async function setChecker(s, { name, pin, old }, at) {
  keeper(s); if (s.meta.role !== "store") stop("Choose the checker on the store phone. The copy brings it here."); name = (name || "").trim(); if (!name || name.length > 24) stop("Type the name of the village checker."); if (!/^\d{4,6}$/.test(pin || "")) stop("The PIN needs 4 to 6 digits.");
  if (s.meta.pin) { const x = await pinOk(s, old ?? "", at); if (!x.ok) return { ...x, say: "pin" }; } return { meta: { ...s.meta, pin: { name, h: await pinPrint(s, pin) } } };
}
export const watched = (s) => new Set([...(s.meta.watch ?? []), ...all(s, "no").map((o) => o.d)]);      // desks with a family that the checker did not know
export const ONE_IN = 5;
export async function picked(s, d, n) {      // a surprise check. Only the store phone can work it out, and asking again gives the same answer
  const t = await L.spell(await L.shared(s.keys, s.keys.pub), `check|${s.meta.camp}|${d}|${n}`); return LETTERS.indexOf(t[0]) * 18 + LETTERS.indexOf(t[1]) < 324 / ONE_IN;
}
async function person(s, d, n, who, at, mem) {      // returns what to save with the kit, or { say } if something is still missing
  const { list, pin, listId } = s.meta; if (!pin) return {}; if (all(s, "no").some((o) => o.d === d && o.n === n)) return { say: "stopped", why: `${pin.name} did not know this family. No kit for this slip.` };
  const blind = !list && !!listId, asked = watched(s).has(d), pick = blind || asked || (await picked(s, d, n)); let keep = {}, odd = false;
  if (list) {
    if (!who || (who.row === undefined && !who.name)) return { say: "who" };
    if (who.row !== undefined) { if (!list[who.row]) stop("Choose a family from the list."); const x = served(s).get(who.row); if (x) return { say: "had", row: who.row, before: x }; keep = { row: who.row }; odd = !!list[who.row][3] && list[who.row][3] !== mem; }
    else keep = offList(who);
  }
  if (!pick && !odd && keep.name === undefined) return keep; const why = keep.name !== undefined ? "This family is not on the list." : asked ? "The checker did not know an earlier family from this desk." : blind ? "The village list is not on this phone." : odd ? "The family size is not the same as on the list." : "This slip was picked for a surprise check.";
  if (who?.yes === undefined) return { say: "check", why }; const p = await pinOk(s, who.pin, at); if (!p.ok) return { say: "check", why, wrong: p.why, meta: p.meta };
  if (!who.yes) return { say: "stopped", why: `${pin.name} did not know this family. No kit for this slip. From now on every slip from this desk is checked.`, add: [await writer(s)({ t: "no", d, n, at })], meta: p.meta }; return { ...keep, ck: true };
}
const offList = (w) => { const name = String(w.name).trim().replace(/\s+/g, " "), vil = String(w.vil ?? "").trim(); if (!name || name.length > 60 || vil.length > 24) stop("Type the name and the village."); return { name, vil }; };
export function find(s, q) {      // by the last 4 card digits, or by a name that may be spelt differently
  const l = s.meta.list ?? [], t = String(q).trim(), had = served(s); if (!t) return []; const hit = /^\d{4}$/.test(t) ? l.flatMap((x, i) => (x[2] === t ? [[1, i]] : [])) : l.map((x, i) => [nameSim(x[1], t), i]).filter((x) => x[0] >= 0.6).sort((a, b) => b[0] - a[0]);
  return hit.slice(0, 8).map(([, i]) => ({ row: i, vil: l[i][0], name: l[i][1], card: l[i][2], mem: l[i][3], had: had.get(i) }));
}
export function notice(s) {      // who got a kit, village by village, to read aloud. No card numbers
  const out = new Map(), put = (v, n) => (out.get(v || "Other") ?? out.set(v || "Other", []).get(v || "Other")).push(n), l = s.meta.list ?? []; let nameless = 0; for (const i of served(s).keys()) l[i] ? put(l[i][0], l[i][1]) : nameless++;
  for (const o of all(s, "collect")) { if (o.row !== undefined) continue; if (o.name) { put(o.vil, o.name); continue; } const rec = all(s, "issue").find((x) => x.by === o.d && x.n === o.n), f = rec && s.ops.get(rec.fam); f?.name ? put(f.vil, f.name) : nameless++; }
  const early = handedOut(s) - all(s, "collect").length - (s.meta.rows ?? []).reduce((n, [a, b]) => n + b - a + 1, 0); return { villages: [...out].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([v, n]) => [v, n.sort()]), nameless: nameless + Math.max(0, early) };
}
export async function help(s, slip, why, at, who) {      // a refused family gets one of the store's own kits, with a reason that can be checked later. With a village checker, the checker has to agree
  if (!isStore(s)) stop("Only the store phone can do this."); if (isLost(s, s.meta.me)) stop("This phone was reported lost."); if (kitsHere(s) < 1) stop("The store has no help kits left."); if (!text(slip, 20) || !why || !text(why, 40)) stop("Choose a reason.");
  let keep = {}, meta, no2; if (s.meta.pin) {
    if (s.meta.list) { if (!who || (who.row === undefined && !who.name)) return { say: "who" }; if (who.row === undefined) keep = offList(who); else { if (!s.meta.list[who.row]) stop("Choose a family from the list."); if (all(s, "collect").some((o) => o.row === who.row && o.d === s.meta.me)) stop("This family already got a help kit."); keep = { row: who.row }; const x = served(s).get(who.row); if (x?.d && x.d !== s.meta.me) no2 = x; } }
    if (who?.yes === undefined) return { say: "check", why: "Every help kit needs the checker." }; const p = await pinOk(s, who.pin, at); if (!p.ok) return { say: "check", why: "Every help kit needs the checker.", wrong: p.why, meta: p.meta }; meta = p.meta; if (!who.yes) return { say: "stopped", why: `${s.meta.pin.name} did not know this family. No help kit.`, meta }; keep.ck = true;
  }
  const no = letterOf(s, s.meta.me), n = all(s, "issue").filter((o) => o.by === s.meta.me).length + 1, w = writer(s), h = await w({ t: "help", slip, why, at }), o = await w({ t: "issue", q: 1, fam: h.id, n, c: await myLetters(s, no, n, 0, 0), at });
  return { meta, add: [h, o, await w({ t: "collect", d: s.meta.me, n, at, ...keep }), ...(no2 ? [await w({ t: "no", d: no2.d, n: no2.n, at })] : [])] };      // someone else used this family's name: that desk is watched from now on
}

// ---------- the store: a phone is lost ----------
export async function reportLost(s, d, until, at) {
  if (!isStore(s)) stop("Only the store phone can report a lost phone."); if (isLost(s, s.meta.me)) stop("This phone was reported lost itself."); if (!desks(s).has(d)) stop("Choose a desk phone."); if (isLost(s, d)) stop("This phone is already reported."); if (!whole(until, 0, 1e11)) stop("Choose a time.");
  return { add: [await writer(s)({ t: "lost", d, until, at })] };
}
export function waitingFor(s) {      // desks that have not confirmed every open report yet
  const open = lostNow(s), gone = new Set(all(s, "lost").map((o) => o.d)), ack = new Set(all(s, "ack").map((o) => o.by + o.lost)), out = [];
  for (const [d, f] of desks(s)) if (!gone.has(d) && open.some((o) => (f.by === o.by ? seqOf(f.id) < seqOf(o.id) : f.by === s.meta.root) && !ack.has(d + o.id))) out.push(d); return out;
}
export async function closeLost(s, at) {
  if (!isStore(s)) stop("Only the store phone can do this."); if (isLost(s, s.meta.me)) stop("This phone was reported lost itself."); const open = lostNow(s), left = [...desks(s).keys()].length; if (!open.length) stop("No phone is reported lost.");
  if (waitingFor(s).length) stop("Some desks have not confirmed yet."); if (s.meta.desks !== undefined && left < s.meta.desks) stop(`This phone knows ${left} of ${s.meta.desks} desks. Join records with the missing ones first.`); if (open.some((o) => at < o.until)) stop("The last time for these slips has not come yet.");
  const used = {}, known = {}, set = new Set(open.map((o) => o.d)); for (const d of [...set].sort()) { used[d] = collected(s, new Set([d])); known[d] = all(s, "transfer").filter((o) => o.from === d).map((o) => o.id).sort(); }
  const short = set.has(s.meta.root) ? Math.max(0, s.meta.missing ?? 0) : 0, shut = closedSet(s); let real = 0, debt = 0; for (const [d, x] of backed(s)) if (set.has(d)) real += x; else if (shut.has(d) || x < 0) debt += x;      // never free a kit that already left the room, also when several phones are lost
  const released = Math.max(0, Math.min(got(s, set) - collected(s, set), real + Math.min(0, debt)) - short); return { add: [await writer(s)({ t: "close", used, known, released, holder: s.meta.me, at })], released };
}

// ---------- the second store phone ----------
const ranges = (set) => { const l = []; for (const n of [...set].sort((a, b) => a - b)) if (l.length && l.at(-1)[1] === n - 1) l.at(-1)[1] = n; else l.push([n, n]); return l; };
export async function nameSecond(s, code) {      // the store scans the second phone's own code
  if (s.meta?.role !== "store" || isLost(s, s.meta.me)) stop("Only the first store phone can do this."); const h = code.ops[0], old = second(s); if (!okRecord(h) || h.t !== "hello" || h.by === s.meta.me) stop("This code does not make sense."); if (desks(s).has(h.by)) stop("That phone is a desk already."); if (code.role !== "second") stop("On the other phone, choose This is the second store phone.");
  if (old) { if (old.d !== h.by) stop("This camp already has a second store phone."); return { add: [] }; } return { add: [h, await writer(s)({ t: "second", d: h.by, kh: await L.print(h.k) })] };
}
export async function copyCodes(s) {      // everything the second phone needs to take over: no family names, and the secrets locked for that phone only
  const x = second(s); if (!x) stop("Scan the second store phone first."); const k = {}; for (const d of [s.meta.me, ...desks(s).keys()]) k[d] = await L.shared(s.keys, helloOf(s, d).k);
  const done = Object.fromEntries([...taken(s)].map(([d, n]) => [d, ranges(n)])), keepT = new Set(["hello", "stock", "transfer", "lost", "ack", "close", "second"]);
  return codes("COPY", s.meta.camp, [...s.ops.values()].filter((o) => keepT.has(o.t)), { box: await L.hide(s.keys, helloOf(s, x.d).k, JSON.stringify({ k, done, rows: ranges(served(s).keys()), watch: [...watched(s)], pin: s.meta.pin, listId: s.meta.listId })) });
}
export async function takeCopy(s, { camp, ops, box }, at) {
  if (s.meta?.role !== "second") stop("Only the second store phone takes a copy."); sameCamp(s, camp); if (tookOver(s)) stop("This phone is the store now. It takes no more copies.");
  let root = s.meta.root; if (!root) for (const o of ops) if (o.t === "hello" && okRecord(o) && (await L.print(o.k)) === camp) root = o.by; if (!root) stop("This copy is not from the store phone.");
  const meta = { ...s.meta, camp, root }, add = await vet(s, ops, meta), all2 = [...s.ops.values(), ...add], x = secondIn(all2, root); if (!x || x.d !== s.meta.me) stop("This copy is for another phone.");
  const t = await L.show(s.keys, all2.find((o) => o.id === root + ":1").k, box ?? ""); if (!t) stop("This copy is damaged or not from the store phone."); const { k, done, rows, watch, pin, listId } = JSON.parse(t), same = !meta.list || meta.listId === listId; return { add, meta: { ...meta, box: k, done, rows, watch, pin, listId, list: same ? meta.list : undefined, copied: at }, badList: !same };
}
export async function takeOver(s, { room, slips, desks: many, sure }, at) {      // kits given + kits in the room must equal the starting stock
  if (s.meta?.role !== "second" || !s.meta.camp) stop("This phone has no copy of the store yet."); if (tookOver(s)) stop("This phone is the store already."); if (!whole(room, 0, MAX)) stop("Count the kits in the room and type the number."); if (!whole(many, 1, 999)) stop("Type how many desks the camp has.");
  const w = writer(s), add = [], had = taken(s), list = String(slips || "").split(/[\s,;]+/).filter(Boolean); for (const y of list) { const [x, row] = y.split("/"); if (row !== undefined && !(s.meta.list ? s.meta.list[+row] : /^\d{1,4}$/.test(row))) stop(`${y}: this number is not on the village list.`); const m = parse(x), d = m && deskOf(s, m[1]); if (!d) stop(m ? `${x} is from a desk that is not in the last copy. Join records with that desk first, then type it again.` : `${x} is not a slip number.`); if (had.get(d)?.has(+m[2]) || add.some((o) => o.d === d && o.n === +m[2])) continue; add.push(await w({ t: "collect", d, n: +m[2], at, ...(row === undefined ? {} : { row: +row }) })); }
  const stock = all(s, "stock")[0].q, given = handedOut(s) + add.length, miss = stock - given - room; if (miss && !sure) stop(miss > 0 ? `${given} given + ${room} in the room = ${given + room}. The camp started with ${stock}, so ${miss} ${miss === 1 ? "is" : "are"} missing. Count again and look for paper slips not typed yet.` : `${given} given + ${room} in the room = ${given + room}. That is ${-miss} more than the ${stock} at the start. Count again.`);
  add.push(await w({ t: "lost", d: s.meta.root, until: at, at })); return { add, meta: { ...s.meta, desks: many, missing: miss }, given, miss };
}

// ---------- signs of an altered phone ----------
export function doubts(s) {      // two signed records that cannot both be true
  const out = new Map(), by = {}; for (const o of all(s, "transfer")) if (o.m) (by[o.by] ??= []).push(o);
  for (const [d, l] of Object.entries(by)) { l.sort((a, b) => a.m - b.m); for (let i = 1; i < l.length; i++) if (l[i].m === l[i - 1].m || (l[i].m === l[i - 1].m + 1 && l[i].g !== l[i - 1].g + l[i].q)) out.set(d, "proof"); }
  for (const o of all(s, "clash")) out.set(o.d, "proof"); const heard = new Set(all(s, "ack").map((o) => o.by));
  if (isStore(s)) for (const d of desks(s).keys()) if (!out.has(d) && (s.meta.role === "store" || (heard.has(d) && !isLost(s, d))) && got(s, new Set([d])) < collected(s, new Set([d]))) out.set(d, "check"); return out;      // paid slips + kits given away are more than it got. A record may only be missing, so this is a reason to look, not a proof
}
const covered = (ops, o) => { let n = 0; for (const x of valid(ops)) if (x.t === "transfer" && x.to === o.from) n += x.q; return o.g + o.u <= n; };      // given + slips written can never be more than what the phone got

// ---------- checking records that come from another phone ----------
const isOp = (x) => typeof x === "string" && /^[A-Z2-9]{5}:[1-9]\d{0,6}$/.test(x);
export function okRecord(o) {
  if (!o || typeof o !== "object" || !isId(o.by, 5) || !isOp(o.id) || !o.id.startsWith(o.by + ":")) return false;
  if (SIGNED.has(o.t) && !(typeof o.sig === "string" && /^[\w-]{86}$/.test(o.sig))) return false;
  if (o.t === "hello") return o.id === o.by + ":1" && text(o.name, 24) && o.name.length > 0 && typeof o.k === "string" && /^[\w-]{174}$/.test(o.k);
  if (o.t === "stock") return whole(o.q, 1, MAX) && o.holder === o.by && Array.isArray(o.vil) && o.vil.length <= 30 && o.vil.every((x) => text(x, 24)) && whole(o.aside, 0, MAX);
  if (o.t === "transfer") return o.from === o.by && isId(o.to, 5) && o.to !== o.from && whole(o.q, 1, MAX) && (o.no === undefined ? o.kh === undefined && whole(o.m, 1, 9999) && whole(o.g, o.q, MAX) && whole(o.u, 0, MAX) : NO.test(o.no) && isId(o.kh, 12));
  if (o.t === "issue") return o.q === 1 && isOp(o.fam) && whole(o.n, 1, 1e6) && typeof o.c === "string" && o.c.length === 4 && [...o.c].every((c) => LETTERS.includes(c));
  if (o.t === "register") return text(o.name, 60) && /^(\d{4})?$/.test(o.card) && whole(o.age, 0, 130) && whole(o.mem, 1, 30) && text(o.vil, 24);
  if (o.t === "decide") return isOp(o.a) && isOp(o.b) && typeof o.same === "boolean";
  if (o.t === "lost") return isId(o.d, 5) && whole(o.until, 0, 1e11);
  if (o.t === "ack") return isOp(o.lost);
  if (o.t === "second") return isId(o.d, 5) && o.d !== o.by && isId(o.kh, 12);
  if (o.t === "help") return text(o.slip, 20) && text(o.why, 40);
  if (o.t === "clash") return isId(o.d, 5) && isOp(o.rec);
  if (o.t === "close") return o.holder === o.by && whole(o.released, 0, MAX) && !!o.used && !!o.known && Object.keys(o.used).length > 0 && Object.entries(o.used).every(([d, n]) => isId(d, 5) && whole(n, 0, MAX) && Array.isArray(o.known[d]) && o.known[d].every(isOp));
  return false;
}
async function vet(s, list, meta = s.meta) {      // all or nothing: one bad record refuses the whole code
  const add = [], fresh = new Map(), clash = [];
  for (const o of list) {
    if (!okRecord(o)) stop("This code has a record that does not make sense. Nothing was added.");
    const old = s.ops.get(o.id) ?? fresh.get(o.id);
    if (old) { if (canonical(old) !== canonical(o)) { if (o.by === meta.me || fresh.has(o.id)) stop("This code has a false copy of a record. Nothing was added."); if (SIGNED.has(o.t)) clash.push(o); } continue; }      // an unsigned record can be changed by any phone it passed through, so it proves nothing. We keep the copy we had
    if (o.by === meta.me) stop("This code has records from this phone that it no longer has. Nothing was added. Ask the store.");
    fresh.set(o.id, o); add.push(o);
  }
  const get = (id) => s.ops.get(id) ?? fresh.get(id), no = () => stop("This code was not made by a phone of this camp. Nothing was added."), root = get(meta.root + ":1");
  if (!root || (await L.print(root.k)) !== meta.camp) no();
  const two = secondIn([...s.ops.values(), ...add], meta.root), h2 = two && get(two.d + ":1"); if (two && fresh.has(two.id) && !(await L.verify(root.k, meta.camp + canonical(two), two.sig))) no(); if (h2 && (await L.print(h2.k)) !== two.kh) no(); const boss = (d) => d === meta.root || (h2 && d === two.d);
  const prints = new Map(); for (const o of [...s.ops.values(), ...add]) if (o.t === "transfer" && boss(o.by) && o.kh) { if (fresh.has(o.id) && !(await L.verify((o.by === meta.root ? root : h2).k, meta.camp + canonical(o), o.sig))) no(); if ((prints.get(o.to) ?? o.kh) !== o.kh) no(); prints.set(o.to, o.kh); }
  const member = new Map(); const belongs = async (d) => { if (d === meta.root) return root; if (boss(d)) return h2; if (!member.has(d)) { const h = get(d + ":1"); member.set(d, h && prints.has(d) && (await L.print(h.k)) === prints.get(d) ? h : null); } return member.get(d); };
  for (const o of add) { const h = await belongs(o.by); if (!h) no(); if (STORE_ONLY.has(o.t) && !boss(o.by)) no(); if ((o.t === "stock" || o.t === "second") && o.by !== meta.root) no(); if (o.t === "transfer" && !!boss(o.by) !== !!o.no) no(); if (SIGNED.has(o.t) && !(await L.verify(h.k, meta.camp + canonical(o), o.sig))) no(); }
  for (const o of clash) { const h = await belongs(o.by); if (!h || !(await L.verify(h.k, meta.camp + canonical(o), o.sig))) no(); }      // a false copy made by someone else refuses the code. Only the phone itself can make two signed versions
  add.clash = clash; return add;
}
const sameCamp = (s, camp) => { if (s.meta.camp && camp !== s.meta.camp) stop("This code is from a different camp."); };
async function after(s, add) {      // a desk confirms a lost report as soon as it hears of it. After that it takes nothing more from that phone. Two versions of a record are noted
  const n = { ...s, ops: new Map([...s.ops, ...add.map((o) => [o.id, o])]) }, w = writer(s), out = [], noted = new Set(all(n, "clash").map((o) => o.rec)); for (const o of add.clash ?? []) if (!noted.has(o.id)) { noted.add(o.id); out.push(await w({ t: "clash", d: o.by, rec: o.id })); }
  if (s.meta.role !== "desk") return out; const mine = new Set(all(n, "ack").filter((o) => o.by === s.meta.me).map((o) => o.lost));
  for (const o of lostNow(n)) if (o.d !== s.meta.me && !mine.has(o.id)) out.push(await w({ t: "ack", lost: o.id })); return out;
}
export async function take(s, { camp, ops }) {      // scan of a "kits for you" code
  if (!s.meta) stop("Set up this phone first."); if (s.meta.role === "second" && !tookOver(s)) stop("The second store phone takes a copy, not kits."); sameCamp(s, camp);
  const op = ops.at(-1); if (op?.t !== "transfer") stop("This code has no kits in it.");
  if (op.to !== s.meta.me) stop("These kits are for another phone. Nothing was added.");
  if (s.ops.has(op.id)) { await vet(s, ops); return { add: [], q: 0, again: true, from: op.from }; }
  let meta = s.meta; if (!meta.camp) { let root; for (const o of ops) if (o.t === "hello" && okRecord(o) && (await L.print(o.k)) === camp) root = o.by; if (!root || (op.from !== root && op.from !== secondIn(ops, root)?.d)) stop("Get the first kits from the store phone."); meta = { ...meta, camp, root }; }
  if (isLost(s, op.from)) stop("That phone was reported lost. Its kits cannot be used. Nothing was added.");
  if (s.meta.role === "second" && waitingFor(s).length) stop("First join records with every desk. Until then this phone may not know about every lost phone. Nothing was added.");
  const add = await vet(s, ops, meta), t = { ...s, meta }; if (op.m && !covered([...s.ops.values(), ...add], op)) stop("That phone gave away more kits than it got. Nothing was added. Tell the store."); return { meta: meta === s.meta ? undefined : meta, add: [...add, ...(await after(t, add))], q: op.q, again: false, from: op.from };
}
export async function join(s, { camp, ops }) {      // scan of another phone's records
  if (!s.meta) stop("Set up this phone first."); if (!s.meta.camp) stop("Get kits from the store first. Then this phone belongs to the camp."); sameCamp(s, camp);
  const known = new Map(); for (const o of [...s.ops.values(), ...ops]) if (o?.t === "close" && o.known) for (const d in o.known) known.set(d, new Set(o.known[d]));
  const seen = await vet(s, ops), both = [...s.ops.values(), ...seen], add = seen.filter((o) => !(o.t === "transfer" && o.to === s.meta.me && ((isLost(s, o.from) && !known.get(o.from)?.has(o.id)) || (o.m && !covered(both, o)))));   // came too late from a lost phone, or more than that phone had
  add.clash = seen.clash; return { add: [...add, ...(await after(s, add))], got: add.filter((o) => o.t === "transfer" && o.to === s.meta.me).reduce((n, o) => n + o.q, 0) };
}

// ---------- the same family twice ----------
export function families(s) { const n = names(s); return all(s, "register").map((o) => ({ ...o, desk: n[o.by] || o.by })).sort((a, b) => (a.id < b.id ? -1 : 1)); }
export const like = (s, f) => families(s).filter((x) => matchScore(x, f) >= CUT);
export function pairs(s) {
  const f = families(s), out = [], done = new Map(all(s, "decide").map((o) => [[o.a, o.b].sort().join(), o.same]));
  for (let i = 0; i < f.length; i++) for (let j = i + 1; j < f.length; j++) if (matchScore(f[i], f[j]) >= CUT) out.push({ a: f[i], b: f[j], answer: done.get([f[i].id, f[j].id].sort().join()) }); return out;
}

// ---------- codes: RS3.<kind>.<set>-<piece>-<pieces>.<text>.<check>. A long message becomes a few QR pictures ----------
const sum = (t) => { let x = 0x811c9dc5; for (let i = 0; i < t.length; i++) { x ^= t.charCodeAt(i); x = Math.imul(x, 0x01000193) >>> 0; } return x.toString(36).toUpperCase().padStart(7, "0"); };
const seal = (t) => `${t}.${sum(t)}`, enc = new TextEncoder(), dec = new TextDecoder("utf-8", { fatal: true });
async function pipe(u, stream, limit = 5e6) { const r = new Blob([u]).stream().pipeThrough(stream).getReader(), parts = []; let n = 0; for (;;) { const { done, value } = await r.read(); if (done) break; n += value.length; if (n > limit) throw new Error("too big"); parts.push(value); } return new Uint8Array(await new Blob(parts).arrayBuffer()); }
export const PIECE = 320, KINDS = ["ME", "KITS", "REC", "COPY"];
export async function codes(kind, camp, ops, more = {}) { const body = b64(await pipe(enc.encode(JSON.stringify({ camp, ops, ...more })), new CompressionStream("deflate-raw"))), n = Math.ceil(body.length / PIECE), z = Math.ceil(body.length / n), set = sum(body); return Array.from({ length: n }, (_, i) => seal(`RS3.${kind}.${set}-${i + 1}-${n}.${body.slice(i * z, (i + 1) * z)}`)); }
const paper = (s, d) => { const f = desks(s).get(d), two = second(s)?.d; return [helloOf(s, d), ...(f ? [f] : []), ...(two && (d === two || f?.from === two) ? [helloOf(s, s.meta.root), helloOf(s, second(s).d), second(s)] : [])]; };       // who I am, and the store's first hand-over to me
const once = (l) => [...new Map(l.filter(Boolean).map((o) => [o.id, o])).values()];
export const meList = (s) => (s.meta.camp ? once(paper(s, s.meta.me)) : [helloOf(s, s.meta.me)]);
export const kitsList = (s, op) => { const inn = isBoss(s, op.from) ? [] : all(s, "transfer").filter((o) => o.to === op.from), news = [...all(s, "lost"), ...all(s, "close")], two = second(s); return [...once([...paper(s, op.from), ...inn.flatMap((o) => (isBoss(s, o.from) ? [] : paper(s, o.from))), ...inn, ...(isBoss(s, op.from) ? all(s, "stock") : []), ...(two && news.some((o) => o.by === two.d) ? [helloOf(s, two.d), two] : []), ...news]).filter((o) => o.id !== op.id), op]; };      // a desk also shows everything it got, so the other phone can check the sum
export const recordList = (s) => [...s.ops.values()].filter((o) => !LOCAL.has(o.t));
export const meCodes = (s) => codes("ME", s.meta.camp, meList(s), s.meta.role === "second" ? { role: "second" } : {}), kitsCodes = (s, op) => codes("KITS", s.meta.camp, kitsList(s, op)), recordCodes = (s) => codes("REC", s.meta.camp, recordList(s));
export function readCode(raw) {
  const t = String(raw).trim(), cut = t.lastIndexOf("."); if (/^RS[12]\./.test(t)) stop("The other phone has an older version. Open the app there once with a signal."); if (!t.startsWith("RS3.")) stop("This is not a ReliefSync code.");
  if (sum(t.slice(0, cut)) !== t.slice(cut + 1)) stop("This code is damaged or cut short. Scan it again.");
  const p = t.slice(0, cut).split("."), [set, i, n] = (p[2] || "").split("-"); if (p.length !== 4 || !KINDS.includes(p[1]) || !whole(+n, 1, 999) || !whole(+i, 1, +n)) stop("This is not a ReliefSync code.");
  return { kind: p[1], set, i: +i, n: +n, body: p[3] };
}
export class Collector {    // gathers the pieces of one message, in any order
  add(c) { if (c.set !== this.set || c.n !== this.n || c.kind !== this.kind) { this.set = c.set; this.n = c.n; this.kind = c.kind; this.parts = new Map(); } this.parts.set(c.i, c.body); return { have: this.parts.size, of: this.n, full: this.parts.size === this.n }; }
  async open() {
    const body = Array.from({ length: this.n }, (_, i) => this.parts.get(i + 1)).join(""); if (sum(body) !== this.set) stop("The pieces do not fit together. Scan again.");
    let m; try { m = JSON.parse(dec.decode(await pipe(un64(body), new DecompressionStream("deflate-raw")))); } catch { stop("These records are damaged. Scan again."); }
    if (!m || !Array.isArray(m.ops) || !m.ops.length || !m.ops.every(okRecord) || (m.camp !== null && !isId(m.camp, 12)) || (this.kind === "ME" && m.ops[0].t !== "hello")) stop("This code does not make sense."); return { kind: this.kind, camp: m.camp, ops: m.ops, box: typeof m.box === "string" ? m.box : undefined, role: m.role };
  }
}
