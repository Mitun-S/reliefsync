// What the app may and may not do. No screen or storage code here, so the tests can run the same file.
// state = { meta: { me, name, role, camp } | null, ops: Map(id -> record) }. Each function returns what to save, and never changes state itself.
import { fold, canonical, matchScore, CUT } from "../test-code/engine.js";

export class Stop extends Error {}                       // a problem the volunteer can understand and fix
const stop = (m) => { throw new Stop(m); };
const ABC = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";           // no I, O, 0 or 1, because they look alike on paper
export const newId = (n, rnd = (k) => crypto.getRandomValues(new Uint8Array(k))) => [...rnd(n)].map((x) => ABC[x % 32]).join("");
const isId = (x, n) => typeof x === "string" && x.length === n && [...x].every((c) => ABC.includes(c));
const whole = (x, lo, hi) => Number.isInteger(x) && x >= lo && x <= hi;
const text = (x, n) => typeof x === "string" && x.length <= n;
const MAX = 100000;

// ---------- reading the records ----------
export const picture = (s) => fold(s.ops.values());
export const kitsHere = (s) => (s.meta ? picture(s).rights[s.meta.me] ?? 0 : 0);
export const names = (s) => { const n = {}; for (const o of s.ops.values()) if (o.t === "hello") n[o.by] = o.name; return n; };
const nextSeq = (s) => { let m = 0; for (const o of s.ops.values()) if (o.by === s.meta.me) m = Math.max(m, +o.id.split(":")[1]); return m + 1; };
function writer(s, meta = s.meta) { let q = s.meta ? nextSeq(s) : 1; return (o) => ({ id: `${meta.me}:${q++}`, by: meta.me, ...o }); }

// ---------- things a volunteer can do ----------
export function setup(s, { name, role, stock, me = newId(5), camp = newId(4) }) {
  if (s.meta) stop("This phone is already set up.");
  name = (name || "").trim(); if (!name || name.length > 24) stop("Type a short name for this phone, like Desk 1.");
  const meta = { me, name, role, camp: role === "store" ? camp : null }, w = writer(s, meta), add = [w({ t: "hello", name })];
  if (role === "store") { if (!whole(stock, 1, MAX)) stop("Type how many kits the store has."); add.push(w({ t: "stock", q: stock, holder: me })); }
  return { meta, add };
}
export function cleanFamily(f) {
  const name = (f.name || "").trim().replace(/\s+/g, " "), card = (f.card || "").trim();
  if (!name || name.length > 60) stop("Type the name of the head of the family.");
  if (!/^(\d{4})?$/.test(card)) stop("Type the last 4 digits of the ration card, or leave it empty.");
  if (!whole(f.age, 18, 120)) stop("Type an age between 18 and 120.");
  if (!whole(f.mem, 1, 30)) stop("Type how many people are in the family.");
  return { name, card, age: f.age, mem: f.mem };
}
export function slip(s, family, at) {
  const f = cleanFamily(family); if (!s.meta) stop("Set up this phone first.");
  if (kitsHere(s) < 1) stop("No kits left on this phone.");                                       // THE RULE
  const w = writer(s), fam = w({ t: "register", ...f }), op = w({ t: "issue", q: 1, fam: fam.id, at });
  return { add: [fam, op], no: slipNo(s, op) };
}
export function slipNo(s, op) { let n = 1; const my = +op.id.split(":")[1]; for (const o of s.ops.values()) if (o.t === "issue" && o.by === op.by && +o.id.split(":")[1] < my) n++; return `${op.by}-${String(n).padStart(3, "0")}`; }
export function share(s, { camp, ops }, q, at) {
  const hello = ops[0]; if (!s.meta?.camp) stop("This phone has no kits to share yet."); if (camp) sameCamp(s, camp);
  if (hello.by === s.meta.me) stop("That is this phone's own code. Scan the other phone.");
  if (!whole(q, 1, MAX)) stop("Type how many kits to share.");
  const have = kitsHere(s); if (q > have) stop(`This phone has only ${have} to share.`);           // only the holder gives
  const op = writer(s)({ t: "transfer", from: s.meta.me, to: hello.by, q, at });
  return { add: [...fresh(s, [hello]), op], op };
}
export function decide(s, a, b, same) { return { add: [writer(s)({ t: "decide", a, b, same })] }; }

// ---------- checking records that come from another phone ----------
export function okRecord(o) {
  if (!o || typeof o !== "object" || !isId(o.by, 5) || typeof o.id !== "string") return false;
  const [by, n, ...more] = o.id.split(":"); if (by !== o.by || more.length || !/^[1-9]\d{0,6}$/.test(n)) return false;
  if (o.t === "hello") return text(o.name, 24) && o.name.length > 0;
  if (o.t === "stock") return whole(o.q, 1, MAX) && o.holder === o.by;
  if (o.t === "transfer") return o.from === o.by && isId(o.to, 5) && o.to !== o.from && whole(o.q, 1, MAX);
  if (o.t === "issue") return o.q === 1 && typeof o.fam === "string";
  if (o.t === "register") return text(o.name, 60) && /^(\d{4})?$/.test(o.card) && whole(o.age, 0, 130) && whole(o.mem, 1, 30);
  if (o.t === "decide") return typeof o.a === "string" && typeof o.b === "string" && typeof o.same === "boolean";
  return false;
}
function fresh(s, list) {      // all or nothing: one bad record refuses the whole code
  const add = [], seen = new Map();
  for (const o of list) {
    if (!okRecord(o)) stop("This code has a record that does not make sense. Nothing was added.");
    const old = s.ops.get(o.id) ?? seen.get(o.id);
    if (old) { if (canonical(old) !== canonical(o)) stop("Two different records have the same number. Nothing was added. Keep both phones and ask the store."); continue; }
    if (o.by === s.meta?.me) stop("This code has records from this phone that it no longer has. Nothing was added. Ask the store.");
    seen.set(o.id, o); add.push(o);
  }
  return add;
}
const sameCamp = (s, camp) => { if (s.meta.camp && camp !== s.meta.camp) stop("This code is from a different camp."); };
export function take(s, { camp, ops }) {      // scan of a "kits for you" code
  if (!s.meta) stop("Set up this phone first."); sameCamp(s, camp);
  const op = ops.find((o) => o.t === "transfer"); if (!op) stop("This code has no kits in it.");
  if (op.to !== s.meta.me) stop("These kits are for another phone. Nothing was added.");
  const again = s.ops.has(op.id), add = fresh(s, ops);
  return { meta: s.meta.camp ? undefined : { ...s.meta, camp }, add, q: again ? 0 : op.q, again, from: op.from };
}
export function join(s, { camp, ops }) {      // scan of another phone's records
  if (!s.meta) stop("Set up this phone first."); if (!s.meta.camp) stop("Get kits from the store first. Then this phone belongs to the camp."); sameCamp(s, camp);
  const add = fresh(s, ops), got = add.filter((o) => o.t === "transfer" && o.to === s.meta.me).reduce((n, o) => n + o.q, 0);
  return { add, got };
}

// ---------- the same family twice ----------
export function families(s) { const out = [], n = names(s); for (const o of s.ops.values()) if (o.t === "register") out.push({ ...o, desk: n[o.by] || o.by }); return out.sort((a, b) => (a.id < b.id ? -1 : 1)); }
export const like = (s, f) => families(s).filter((x) => matchScore(x, f) >= CUT);
export function pairs(s) {
  const f = families(s), done = new Map(), out = []; for (const o of s.ops.values()) if (o.t === "decide") done.set([o.a, o.b].sort().join(), o.same);
  for (let i = 0; i < f.length; i++) for (let j = i + 1; j < f.length; j++) if (matchScore(f[i], f[j]) >= CUT) { const k = [f[i].id, f[j].id].sort().join(); out.push({ a: f[i], b: f[j], answer: done.get(k) }); }
  return out;
}

// ---------- codes: RS1.<kind>.<camp>.<...>.<check> ----------
const b64 = (u) => { let t = ""; for (let i = 0; i < u.length; i += 8192) t += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(t).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
const un64 = (t) => Uint8Array.from(atob(t.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const sum = (t) => { let x = 0x811c9dc5; for (let i = 0; i < t.length; i++) { x ^= t.charCodeAt(i); x = Math.imul(x, 0x01000193) >>> 0; } return x.toString(36).toUpperCase().padStart(7, "0"); };
const seal = (t) => `${t}.${sum(t)}`, enc = new TextEncoder(), dec = new TextDecoder("utf-8", { fatal: true });
async function pipe(u, stream, limit = 5e6) { const r = new Blob([u]).stream().pipeThrough(stream).getReader(), parts = []; let n = 0; for (;;) { const { done, value } = await r.read(); if (done) break; n += value.length; if (n > limit) throw new Error("too big"); parts.push(value); } return new Uint8Array(await new Blob(parts).arrayBuffer()); }

export const PIECE = 280;    // letters in one QR picture: small enough for an ordinary phone camera
export const helloCode = (s) => { const me = [...s.ops.values()].find((o) => o.t === "hello" && o.by === s.meta.me); return seal(`RS1.ME.${s.meta.camp || "-"}.${b64(enc.encode(JSON.stringify([me])))}`); };
export const kitsCode = (s, op) => { const n = [...s.ops.values()].find((o) => o.t === "hello" && o.by === s.meta.me); return seal(`RS1.KITS.${s.meta.camp}.${b64(enc.encode(JSON.stringify([n, op])))}`); };
export async function recordCodes(s) {
  const body = b64(await pipe(enc.encode(JSON.stringify([...s.ops.values()])), new CompressionStream("deflate-raw"))), n = Math.ceil(body.length / PIECE), set = sum(body);
  return Array.from({ length: n }, (_, i) => seal(`RS1.REC.${s.meta.camp}.${set}-${i + 1}-${n}.${body.slice(i * PIECE, (i + 1) * PIECE)}`));
}
export function readCode(raw) {
  const t = String(raw).trim(), cut = t.lastIndexOf("."); if (!t.startsWith("RS1.")) stop("This is not a ReliefSync code.");
  if (cut < 0 || sum(t.slice(0, cut)) !== t.slice(cut + 1)) stop("This code is damaged or cut short. Scan it again.");
  const p = t.slice(0, cut).split("."), kind = p[1], camp = p[2] === "-" ? null : p[2];
  if (camp !== null && !isId(camp, 4)) stop("This is not a ReliefSync code.");
  if (kind === "REC" && p.length === 5) { const [set, i, n] = p[3].split("-"); if (!whole(+n, 1, 999) || !whole(+i, 1, +n)) stop("This is not a ReliefSync code."); return { kind, camp, set, i: +i, n: +n, body: p[4] }; }
  if ((kind === "ME" || kind === "KITS") && p.length === 4) { let ops; try { ops = JSON.parse(dec.decode(un64(p[3]))); } catch { stop("This code is damaged. Scan it again."); } if (!Array.isArray(ops) || !ops.every(okRecord) || (kind === "ME" && ops[0]?.t !== "hello")) stop("This code does not make sense."); return { kind, camp, ops }; }
  return stop("This is not a ReliefSync code.");
}
export class Collector {    // gathers the pieces of a record set, in any order
  constructor() { this.set = null; }
  add(c) { if (c.set !== this.set) { this.set = c.set; this.n = c.n; this.camp = c.camp; this.parts = new Map(); } if (c.n === this.n) this.parts.set(c.i, c.body); return { have: this.parts.size, of: this.n, full: this.parts.size === this.n }; }
  async open() {
    const body = Array.from({ length: this.n }, (_, i) => this.parts.get(i + 1)).join(""); if (sum(body) !== this.set) stop("The pieces do not fit together. Scan again.");
    let ops; try { ops = JSON.parse(dec.decode(await pipe(un64(body), new DecompressionStream("deflate-raw")))); } catch { stop("These records are damaged. Scan again."); }
    if (!Array.isArray(ops)) stop("These records are damaged. Scan again."); return { camp: this.camp, ops };
  }
}
