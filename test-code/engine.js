// ReliefSync stock-limit engine. Plain JavaScript, no dependencies: the same file runs in the tests and in the browser twin.
// Idea: the store and every desk hold "units" (the right to promise a kit). You may only spend or give away units YOU hold.
export const STORE = "STORE";

// A closed (lost) phone may come back later. Hand-overs it wrote that nobody knew about when it was closed do not count.
export function valid(input) {
  const ops = [...input], cut = {};
  for (const o of ops) if (o.t === "close") Object.assign(cut, o.known);
  return Object.keys(cut).length ? ops.filter((o) => !(o.t === "transfer" && o.from in cut && !cut[o.from].includes(o.id))) : ops;
}

// Turn a set of records into the current picture. Order does not matter.
export function fold(input) {
  const ops = valid(input);
  const h = {}; let stock = 0; const closed = {}; const families = [];
  const at = (d) => (h[d] ??= { in: 0, out: 0, issued: 0 });
  for (const o of ops) {
    if (o.t === "stock") { stock += o.q; at(o.holder ?? STORE).in += o.q; }   // holder: the phone that counted this stock, if a camp has more than one store
    else if (o.t === "transfer") { at(o.from).out += o.q; at(o.to).in += o.q; }
    else if (o.t === "issue") at(o.by).issued += o.q;
    else if (o.t === "register") families.push(o);
    else if (o.t === "close") { Object.assign(closed, o.used); at(o.holder ?? STORE).in += o.released; }
  }
  const rights = {}, issued = {}; let totalIssued = 0;
  for (const d in h) {
    if (d in closed) { issued[d] = closed[d]; rights[d] = 0; }       // counted by hand at the store
    else { issued[d] = h[d].issued; rights[d] = h[d].in - h[d].out - h[d].issued; }
    totalIssued += issued[d];
  }
  return { stock, rights, issued, totalIssued, families, closed };
}

export class Desk {
  constructor(id, { sign } = {}) { this.id = id; this.log = new Map(); this.seq = 0; this.sign = sign; }
  view() { return fold(this.log.values()); }
  rights(d = this.id) { return this.view().rights[d] ?? 0; }
  add(o) {
    const op = { id: `${this.id}:${++this.seq}`, by: this.id, ...o };
    if (this.sign) op.sig = this.sign(canonical(op));
    this.log.set(op.id, op); return op;
  }
  issue(q, extra = {}) { return this.rights() >= q ? this.add({ t: "issue", q, ...extra }) : null; }       // THE RULE
  give(to, q) { return this.rights() >= q ? this.add({ t: "transfer", from: this.id, to, q }) : null; }     // only the holder gives
  register(f) { return this.add({ t: "register", ...f }); }
}
export function send(a, b) { for (const [k, o] of a.log) if (!b.log.has(k)) b.log.set(k, o); }
export function sync(a, b) { send(a, b); send(b, a); }

// Lost phones: allowed only when every live desk is connected. `used` = slips from the lost desks counted by hand at the store.
export function closeLost(store, live, used) {
  for (const d of live) send(d, store);
  const v = store.view(); let released = 0;
  const net = {}; for (const o of valid(store.log.values())) if (o.t === "transfer") { net[o.from] = (net[o.from] ?? 0) - o.q; net[o.to] = (net[o.to] ?? 0) + o.q; }
  for (const d in used) released += (net[d] ?? 0) - used[d];
  const known = {}; for (const d in used) known[d] = [];
  for (const o of store.log.values()) if (o.t === "transfer" && o.from in known) known[o.from].push(o.id);
  for (const d in known) known[d].sort();
  const op = store.add({ t: "close", used, released, known });
  for (const d of live) send(store, d);
  return op;
}

export function canonical(op) { const o = { ...op }; delete o.sig; return JSON.stringify(Object.keys(o).sort().map((k) => [k, o[k]])); }

// Short fingerprint of the full record set (FNV-1a, 32 bit). Same records -> same fingerprint. For display, not for security.
export function fingerprint(ops) {
  let x = 0x811c9dc5;
  for (const s of [...ops].map(canonical).sort()) for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 0x01000193) >>> 0; }
  return x.toString(16).toUpperCase().padStart(8, "0").replace(/(....)(....)/, "$1-$2");
}

// ---------- duplicate check: flags only, never blocks ----------
const firstNorm = (s) => s.toLowerCase().replace(/[^a-z ]/g, "").replace(/ksh/g, "x").replace(/sh/g, "s").replace(/th/g, "t").replace(/ee/g, "i").replace(/oo/g, "u").replace(/aa/g, "a").replace(/w/g, "v");      // our first sound rules, kept only to compare with dupScore
// Sound rules, learned from words that people typed in English letters (train-names.mjs). Letters that sound alike become the same letter. Personal names were kept out of the learning.
const SOUND = [[/ksh/g, "x"], [/zh/g, "l"], [/sh|ch/g, "s"], [/ck|q|c/g, "k"], [/ee/g, "i"], [/oo/g, "u"], [/ei|ey/g, "ai"], [/w/g, "v"], [/z/g, "j"], [/y|e/g, "i"], [/h/g, ""], [/o/g, "a"], [/d/g, "t"], [/g/g, "k"], [/b|f/g, "p"], [/(.)\1+/g, "$1"]], seen = new Map();
const norm = (s) => { let x = seen.get(s); if (x === undefined) { x = s.toLowerCase().replace(/[^a-z ]/g, ""); for (const [a, b] of SOUND) x = x.replace(a, b); if (seen.size > 20000) seen.clear(); seen.set(s, x); } return x; };
export function lev(a, b) {
  let p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); p = c; }
  return p[b.length];
}
const sim = (a, b) => (a.length + b.length ? 1 - lev(a, b) / Math.max(a.length, b.length) : 0);
export function nameSim(a, b, n = norm) {
  const A = n(a).split(" ").filter(Boolean), B = n(b).split(" ").filter(Boolean);
  const [s, l] = A.length <= B.length ? [A, B] : [B, A]; const left = [...l]; let t = 0, w = 0;
  for (const x of s) { let bi = 0, bv = -1; left.forEach((y, i) => { const v = x.length === 1 || y.length === 1 ? (x[0] === y[0] ? 0.8 : 0) : sim(x, y); if (v > bv) { bv = v; bi = i; } }); t += bv; w++; left.splice(bi, 1); }
  return w ? t / w : 0;
}
export function dupScore(a, b) {
  const card = !a.card || !b.card ? 0.5 : a.card === b.card ? 1 : lev(a.card, b.card) === 1 ? 0.6 : 0;
  const age = Math.abs(a.age - b.age); const ag = age <= 2 ? 1 : age <= 5 ? 0.5 : 0;
  return 0.5 * nameSim(a.name, b.name, firstNorm) + 0.35 * card + 0.15 * ag;
}
// Newer check: each answer adds or removes evidence. Weights are learned by train-match.mjs, not chosen by hand.
// Bins: name (0 different .. 3 same), card (0 different, 1 one digit off, 2 same, 3 not given), age (0 far, 1 within 5, 2 within 2), family size (0 far, 1 one off, 2 same), village (0 different, 1 same, 2 not given).
const cardBin = (a, b) => (!a || !b ? 3 : a === b ? 2 : lev(a, b) === 1 ? 1 : 0), nameBin = (n) => (n >= 0.95 ? 3 : n >= 0.85 ? 2 : n >= 0.7 ? 1 : 0);
const rest = (a, b) => { const d = Math.abs(a.age - b.age), m = Math.abs(a.mem - b.mem); return [cardBin(a.card, b.card), d <= 2 ? 2 : d <= 5 ? 1 : 0, m === 0 ? 2 : m === 1 ? 1 : 0, !a.vil || !b.vil ? 2 : a.vil === b.vil ? 1 : 0]; };
export const matchBins = (a, b) => [nameBin(nameSim(a.name, b.name)), ...rest(a, b)];
export const WEIGHTS = [[-8.1, 2.24, 9.61, 10.58], [-11.56, 4.74, 13.06, 0.02], [-11.55, 0.16, 3.51], [-11.1, -1.31, 2.66], [-4.49, 3.02, 0]], CUT = 12.5;
export function matchScore(a, b, W = WEIGHTS, need = CUT) { const r = rest(a, b), s = W[1][r[0]] + W[2][r[1]] + W[3][r[2]] + (W[4]?.[r[3]] ?? 0); return s + Math.max(...W[0]) < need ? -99 : s + W[0][nameBin(nameSim(a.name, b.name))]; }   // -99: no name could reach the cut-off
export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
