// Merge speed and size at 10,000 signed records, on this laptop. Run alone.
import * as A from "@automerge/automerge"; import { cpus } from "node:os"; import { randomBytes } from "node:crypto"; import { fold, rng } from "./engine.js";
const N = 10000, r = rng(3); const D = ["D1", "D2", "D3", "D4", "D5"]; let base = A.from({ ops: {} }); let docs = D.map(() => A.clone(base));
let per = [];
docs = docs.map((doc, i) => { for (let k = 1; k <= N / 5; k++) { const id = `${D[i]}:${k}`, t = performance.now(); doc = A.change(doc, (d) => { d.ops[id] = k % 2 ? { id, by: D[i], t: "register", name: "Family " + Math.floor(r() * 1e6), card: String(Math.floor(r() * 1e4)), age: 20 + Math.floor(r() * 60), sig: new Uint8Array(randomBytes(64)) } : { id, by: D[i], t: "issue", q: 1, sig: new Uint8Array(randomBytes(64)) }; }); per.push(performance.now() - t); } return doc; });
const bins = docs.map((d) => A.save(d)); const runs = [];
for (let k = 0; k < 9; k++) { const ds = bins.map((b) => A.load(b)); const t = performance.now(); let m = ds[0]; for (let i = 1; i < 5; i++) m = A.merge(m, ds[i]); runs.push(performance.now() - t); if (k === 8) { const n = Object.keys(m.ops).length; if (n !== N) throw new Error("records " + n); var full = m; } }
runs.sort((a, b) => a - b); per.sort((a, b) => a - b); const t = performance.now(); fold(Object.values(A.toJS(full).ops)); const f = performance.now() - t;
console.log(JSON.stringify({ records: N, mergeMedianMs: +runs[4].toFixed(0), mergeMaxMs: +runs[8].toFixed(0), runs: 9, saveBytes: A.save(full).length, writeMedianMs: +per[N / 2].toFixed(2), writeP99Ms: +per[Math.floor(N * 0.99)].toFixed(2), recountMs: +f.toFixed(0), cpu: cpus()[0].model.trim(), node: process.version }));
