// Ed25519 signatures: every changed or forged record must be rejected
import { generateKeyPairSync, sign, verify } from "node:crypto"; import { Desk, canonical, rng } from "./engine.js";
const r = rng(5), keys = {}; for (const d of ["STORE", "D1", "D2", "D3", "D4", "D5"]) keys[d] = generateKeyPairSync("ed25519");
const mk = (id) => new Desk(id, { sign: (m) => sign(null, Buffer.from(m), keys[id].privateKey).toString("base64") });
export const good = (o) => { if (!keys[o.by] || !o.sig) return false; if (o.t === "transfer" && o.from !== o.by) return false; if ((o.t === "stock" || o.t === "close") && o.by !== "STORE") return false; return verify(null, Buffer.from(canonical(o)), keys[o.by].publicKey, Buffer.from(o.sig, "base64")); };
const N = 2000; let okGood = 0, caught = 0; const kinds = { quantity: 0, author: 0, "someone else's units": 0, "copied signature": 0 }, tot = { ...kinds };
const desks = ["D1", "D2", "D3", "D4", "D5"].map(mk); let last; const t0 = performance.now();
for (let i = 0; i < N; i++) {
  const d = desks[i % 5]; const o = i % 3 ? d.add({ t: "issue", q: 1 + (i % 4) }) : d.add({ t: "transfer", from: d.id, to: "D1", q: 1 + (i % 4) });
  if (good(o)) okGood++; const k = Object.keys(kinds)[Math.floor(r() * 4)]; let bad = { ...o };
  if (k === "quantity") bad.q += 1 + Math.floor(r() * 9); else if (k === "author") bad.by = "D" + (1 + ((i % 5) + 1) % 5);
  else if (k === "copied signature") { if (!last) continue; bad.sig = last.sig; } else bad = d.add({ t: "transfer", from: "D" + (1 + ((i % 5) + 1) % 5), to: d.id, q: 5 });   // correctly signed, but moves another desk's units
  tot[k]++; if (!good(bad)) { kinds[k]++; caught++; } last = o;
}
const n = Object.values(tot).reduce((a, b) => a + b, 0);
console.log(JSON.stringify({ genuine: N, genuineAccepted: okGood, tampered: n, tamperedRejected: caught, kinds, ms: Math.round(performance.now() - t0) }));
