// Everyday sync: 200 new signed records arriving at a phone that already holds 2,000. Adds the result to results.json.
import * as A from "@automerge/automerge"; import { randomBytes } from "node:crypto"; import { readFileSync, writeFileSync } from "node:fs";
const base = A.from({ ops: {} }); const mk = (x, n) => { let d = A.clone(base); for (let k = 1; k <= n; k++) d = A.change(d, (o) => { o.ops[`${x}:${k}`] = { id: `${x}:${k}`, by: x, t: "issue", q: 1, sig: new Uint8Array(randomBytes(64)) }; }); return d; };
const a = A.save(mk("D1", 2000)), b = A.save(mk("D2", 200)), t = [];
for (let k = 0; k < 21; k++) { const x = A.load(a), y = A.load(b), s = performance.now(); const m = A.merge(x, y); t.push(performance.now() - s); if (Object.keys(m.ops).length !== 2200) throw new Error("count"); }
t.sort((p, q) => p - q); const r = JSON.parse(readFileSync("results.json")); r.routine = { newRecords: 200, already: 2000, medianMs: Math.round(t[10]), maxMs: Math.round(t[20]), runs: 21 }; writeFileSync("results.json", JSON.stringify(r, null, 1)); console.log(r.routine);
