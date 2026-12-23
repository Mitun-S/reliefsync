// The shortest story that breaks the old rule ("the coordinator may move an offline desk's units"), written out by hand from the shrunk test case.
import { Desk, STORE, send, fold } from "./engine.js";
const store = new Desk(STORE); store.add({ t: "stock", q: 5 }); const d = ["D1", "D2", "D3", "D4", "D5"].map((x) => { const y = new Desk(x); store.give(x, 1); return y; }); d.forEach((x) => send(store, x));
let promised = 0; const issue = (x, q) => { if (!x.issue(q)) throw new Error("unexpected refusal"); promised += q; };
store.add({ t: "transfer", from: "D2", to: "D1", q: 1 }); send(store, d[0]);   // D2 is offline and does not know
issue(d[0], 2); issue(d[1], 1); issue(d[2], 1); issue(d[3], 1); issue(d[4], 1);
// same story under our rule: the store cannot do it, only D2 can
const s2 = new Desk(STORE); s2.add({ t: "stock", q: 5 }); const e = new Desk("D1"), f = new Desk("D2"); s2.give("D1", 1); s2.give("D2", 1); send(s2, e); send(s2, f); const blocked = e.issue(2) === null;
console.log(JSON.stringify({ stock: 5, promisedOldRule: promised, broken: promised > 5, ourRuleRefuses: blocked }));
