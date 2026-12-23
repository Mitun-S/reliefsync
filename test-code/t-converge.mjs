// 5 phones, real Automerge documents, random disconnections. Usage: node t-converge.mjs <seed> <schedules>
import * as A from "@automerge/automerge"; import { isDeepStrictEqual } from "node:util";
import { fold, fingerprint, rng, STORE } from "./engine.js";
const seed = +process.argv[2] || 1, N = +process.argv[3] || 50, r = rng(seed); const pick = (n) => Math.floor(r() * n);
const D = ["D1", "D2", "D3", "D4", "D5"]; let same = 0, over = 0, ops = 0, merges = 0, splitBefore = 0; const t0 = Date.now();
for (let s = 0; s < N; s++) {
  const S = 50 + pick(100); let base = A.from({ ops: {} });
  base = A.change(base, (d) => { d.ops[`${STORE}:1`] = { id: `${STORE}:1`, by: STORE, t: "stock", q: S }; D.forEach((x, i) => { d.ops[`${STORE}:${i + 2}`] = { id: `${STORE}:${i + 2}`, by: STORE, t: "transfer", from: STORE, to: x, q: Math.floor(S / 5) }; }); });
  const docs = D.map(() => A.clone(base)), seq = D.map(() => 0);
  const put = (i, o) => { const id = `${D[i]}:${++seq[i]}`; docs[i] = A.change(docs[i], (d) => { d.ops[id] = { id, by: D[i], ...o }; }); ops++; };
  const rights = (i) => fold(Object.values(docs[i].ops)).rights[D[i]];
  for (let k = 0; k < 60; k++) {
    const i = pick(5), j = pick(5), x = r();
    if (x < 0.55) { const q = 1 + pick(4); if (rights(i) >= q) put(i, { t: "issue", q }); }
    else if (x < 0.7) { const q = 1 + pick(5); if (i !== j && rights(i) >= q) put(i, { t: "transfer", from: D[i], to: D[j], q }); }
    else if (x < 0.8) put(i, { t: "register", name: "F" + pick(999), card: String(pick(9999)).padStart(4, "0"), age: 20 + pick(60) });
    else if (i !== j) { docs[i] = A.merge(docs[i], docs[j]); merges++; }        // one-way merge
  }
  if (new Set(docs.map((d) => fingerprint(Object.values(d.ops)))).size > 1) splitBefore++;
  // network returns: merge in a random order, twice around, some merges repeated
  const order = D.map((_, i) => i).sort(() => r() - 0.5);
  for (let round = 0; round < 2; round++) for (const i of order) for (const j of order) if (i !== j) { docs[i] = A.merge(docs[i], docs[j]); merges++; }
  const plain = docs.map((d) => A.toJS(d)); const ok = plain.every((p) => isDeepStrictEqual(p, plain[0])) && new Set(docs.map((d) => A.getHeads(d).slice().sort().join())).size === 1;
  if (ok) same++; const v = fold(Object.values(plain[0].ops)); if (v.totalIssued > S) over++;
}
console.log(JSON.stringify({ seed, schedules: N, same, over, ops, merges, splitBefore, ms: Date.now() - t0 }));
