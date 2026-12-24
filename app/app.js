// Screens, storage and camera. The rules are in core.js.
import * as C from "./core.js";
const $ = (s) => document.querySelector(s), main = $("#main"), note = $("#note"), esc = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`), now = () => Math.floor(Date.now() / 1000);
let S = { meta: null, keys: null, ops: new Map() }, leave = [], timer, view = home, busy = false;

// ---------- storage: one change at a time over all open tabs. If the records changed in between, nothing is saved and the change starts again ----------
const db = await new Promise((ok, no) => { const r = indexedDB.open("reliefsync-2", 1); r.onupgradeneeded = () => { r.result.createObjectStore("ops", { keyPath: "id" }); r.result.createObjectStore("meta"); }; r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }).catch(() => { main.innerHTML = "<h1>This browser cannot save data</h1><p>Open the app in Chrome, not in a private window.</p>"; throw new Error("no storage"); });
db.onversionchange = () => db.close();
const tabs = new BroadcastChannel("reliefsync-2"); tabs.onmessage = async (e) => { if (e.data === "reset") return location.reload(); await change(() => ({})); if (view === home || view === setup) go(home); };
const wait = (t) => new Promise((ok, no) => { t.oncomplete = () => ok(true); t.onabort = () => no(t.error); });
async function load() { const t = db.transaction(["ops", "meta"]), a = t.objectStore("ops").getAll(), m = t.objectStore("meta").get("me"), k = t.objectStore("meta").get("keys"); await wait(t); return { meta: m.result ?? null, keys: k.result ?? null, ops: new Map(a.result.map((o) => [o.id, o])) }; }
const alone = (f) => (navigator.locks ? navigator.locks.request("reliefsync-2", f) : f());
const change = (fn) => alone(async () => {
  for (;;) {
    const next = await load(), out = (await fn(next)) || {}; let moved = false; if (!out.add?.length && !out.meta && !out.keys) { S = next; return out; }
    const t = db.transaction(["ops", "meta"], "readwrite", { durability: "strict" }), ops = t.objectStore("ops"), n = ops.count(), done = wait(t);
    n.onsuccess = () => { if (n.result !== next.ops.size) { moved = true; return t.abort(); } try { for (const o of out.add || []) ops.add(o); if (out.keys) t.objectStore("meta").put(out.keys, "keys"); if (out.meta) t.objectStore("meta").put(out.meta, "me"); } catch { try { t.abort(); } catch {} } };
    try { await done; } catch { if (moved) continue; throw new C.Stop("The phone could not save this. Nothing was given. Free some space and try again."); }
    for (const o of out.add || []) next.ops.set(o.id, o); if (out.meta) next.meta = out.meta; if (out.keys) next.keys = out.keys; S = next; tabs.postMessage("changed"); return out;
  }
});
const say = (m, good) => { note.textContent = m; note.className = good ? "good" : ""; note.hidden = !m; clearTimeout(timer); if (m && good) timer = setTimeout(() => (note.hidden = true), 5000); };
const oops = (e) => { if (e instanceof C.Stop) say(e.message); else { console.error(e); say("Something went wrong. Nothing was changed. Try again."); } };
async function act(fn) { if (busy) return; busy = true; document.querySelectorAll("button").forEach((b) => (b.disabled = true)); try { await fn(); } catch (e) { oops(e); } finally { busy = false; document.querySelectorAll("button").forEach((b) => (b.disabled = false)); } }

// ---------- drawing a screen ----------
function go(v, ...a) { leave.splice(0).forEach((f) => f()); view = v; note.hidden = true; const m = S.meta; $("#who").textContent = m ? m.name + (m.camp ? ` · camp ${m.camp.slice(0, 4)}` : "") : "ReliefSync"; v(...a); scrollTo(0, 0); }
function show(html, on = {}) { main.innerHTML = html; for (const [id, f] of Object.entries(on)) { const e = main.querySelector("#" + id); if (!e) continue; if (e.tagName === "FORM") e.onsubmit = (x) => { x.preventDefault(); act(() => f(Object.fromEntries(new FormData(e)))); }; else e.onclick = () => act(() => f(e)); } }
const back = '<button id="back">Back</button>', toHome = { back: () => go(home) };

function setup() {
  show(`<h1>Set up this phone</h1><p>Do this once, while you still have a signal.</p>
  <form id="desk"><label for="n1">Name of this desk</label><input id="n1" name="name" maxlength="24" placeholder="Desk 1" required><button class="main">This is a desk phone</button></form>
  <details><summary>This is the store phone</summary><form id="store"><label for="n2">Name</label><input id="n2" name="name" maxlength="24" value="Store" required><label for="q">Kits in the store</label><input id="q" name="stock" inputmode="numeric" type="number" min="1" max="100000" required><label for="vs">Villages near this camp</label><textarea id="vs" name="vil" rows="3" placeholder="Village 1, Village 2, Village 3"></textarea><p class="small">Separate them with commas. Desks will choose from this list.</p><button class="main">Start a camp</button></form></details>`,
  { desk: async (f) => { await change((s) => C.setup(s, { name: f.name, role: "desk" })); keep(); go(home); }, store: async (f) => { await change((s) => C.setup(s, { name: f.name, role: "store", stock: Number(f.stock), vil: f.vil })); keep(); go(home); } });
}
const keep = () => navigator.storage?.persist?.().catch(() => {}), nameOf = (d) => C.names(S)[d] || d, clock = (t) => new Date(t * 1000).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
function home() {
  if (!S.meta) return go(setup); const k = C.kitsHere(S), st = C.isStore(S), camp = !!S.meta.camp, mine = camp && C.isLost(S, S.meta.me), can = k && !mine, wait = camp ? C.pairs(S).filter((p) => p.answer === undefined).length : 0, open = camp ? C.lostNow(S) : [];
  const b = (id, text, on, big) => (on ? `<button id="${id}" class="${big ? "main" : ""}">${text}</button>` : "");
  show(`<div class="big ${can ? "" : "zero"}"><strong id="left">${k}</strong>${k === 1 ? "kit" : "kits"} this phone may ${st ? "give or share" : "give"}</div>${mine ? '<p class="warn">The store reported this phone as lost. It cannot give or share kits.</p>' : k ? "" : `<p>${camp ? (st ? "All kits are shared out." : "No kits left here. Get some from another desk or the store.") : "Get your share of kits from the store phone first."}</p>`}
  ${st ? "" : open.filter((o) => o.d !== S.meta.me).map((o) => `<p class="warn">${esc(nameOf(o.d))} is lost. Do not take kits from it.</p>`).join("")}
  ${b("col", "Collect a kit: check a slip", st, true)}${b("give", "Give a slip", can, !st)}${b("get", "Get kits from another phone", !mine, !k && !st)}${b("share", "Share kits with another phone", camp && !mine)}${b("join", "Join records", camp)}${b("same", `Same family twice?${wait ? ` (${wait} to check)` : ""}`, camp)}${b("lost", `A phone is lost${open.length ? ` (${open.length} open)` : ""}`, st)}${b("tot", "Totals", camp)}`,
  { col: () => go(collect), give: () => go(give), get, share: () => go(share), join: () => go(joinPage), same: () => go(same), lost: () => go(lost), tot: () => go(totals) });
}
const line = (f) => `<b>${esc(f.name)}</b><br>Age ${f.age}, family of ${f.mem}${f.vil ? `<br>${esc(f.vil)}` : ""}<br>${f.card ? "Card ending " + esc(f.card) : "No card number"}${f.desk ? `<br><span class="small">${esc(f.desk)}</span>` : ""}`;
let lastVil = "";      // shown first in the list, but the volunteer still has to choose
function villagePick(v) {
  const l = C.villages(S); if (!l.length) return ""; const first = l.includes(lastVil) ? [lastVil, ...l.filter((x) => x !== lastVil)] : l, was = v.name === undefined ? null : v.vil;
  return `<label for="v">Village</label><select id="v" name="vil" required><option value="" ${was === null ? "selected" : ""} disabled>Choose</option>${first.map((x) => `<option ${x === was ? "selected" : ""}>${esc(x)}</option>`).join("")}<option value="-" ${was === "" ? "selected" : ""}>Not on the list</option></select>`;
}
function give(v = {}) {
  show(`<h1>Give a slip</h1><form id="f"><label for="a">Head of the family</label><input id="a" name="name" maxlength="60" autocomplete="off" required value="${esc(v.name || "")}">${villagePick(v)}<label for="c">Last 4 digits of the ration card</label><input id="c" name="card" inputmode="numeric" maxlength="4" pattern="[0-9]{4}" autocomplete="off" placeholder="Leave empty if none" value="${esc(v.card || "")}"><div class="two"><div><label for="g">Age</label><input id="g" name="age" type="number" inputmode="numeric" min="18" max="120" required value="${esc(v.age || "")}"></div><div><label for="m">People in family</label><input id="m" name="mem" type="number" inputmode="numeric" min="1" max="30" required value="${esc(v.mem || "")}"></div></div><button class="main">Give a slip</button></form>${back}`,
  { ...toHome, f: async (x) => { const f = C.cleanFamily({ ...x, vil: x.vil === "-" ? "" : x.vil, age: Number(x.age), mem: Number(x.mem) }), seen = C.like(S, f); if (f.vil) lastVil = f.vil; if (seen.length) return go(maybe, f, seen); await giveNow(f, []); } });
  $("#a").focus();
}
async function giveNow(f, notSame) { const r = await change(async (s) => { const r = await C.slip(s, f, now()); let n = +r.add[1].id.split(":")[1]; for (const x of notSame) r.add.push({ id: `${s.meta.me}:${++n}`, by: s.meta.me, t: "decide", a: x.id, b: r.add[0].id, same: false }); return r; }); go(given, r.no, f); }
function maybe(f, seen) {
  show(`<h1>Is this the same family?</h1><p>This looks like a family that already got a slip.</p><div class="card"><span class="small">Now</span><br>${line(f)}</div>${seen.map((x) => `<div class="card"><span class="small">Before</span><br>${line(x)}</div>`).join("")}<button id="no" class="main">Different family, give a slip</button><button id="yes" class="stop">Same family, no new slip</button><button id="edit">Fix the details</button>`,
  { no: () => giveNow(f, seen), yes: () => { go(home); say("No slip was given.", true); }, edit: () => go(give, f) });
}
function given(no, f) { const k = C.kitsHere(S); show(`<h1>Write this number on the paper slip</h1><div class="no" id="no">${no}</div><p>For ${esc(f.name)}. One kit at the store.</p><p><b>${k}</b> ${k === 1 ? "kit" : "kits"} left on this phone.</p><button id="next" class="main">${k ? "Next family" : "Done"}</button>${back}`, { ...toHome, next: () => go(k ? give : home) }); }

// ---------- the store: one slip, one kit ----------
const SAY = { give: ["yes", "Give 1 kit"], used: ["bad", "Already used"], wrong: ["bad", "Wrong number"], late: ["bad", "This slip has ended"], join: ["bad", "Join records first"] };
function collect(r, no) {
  const [cls, head] = r ? SAY[r.say] : []; show(`<h1>Collect a kit</h1>${r ? `<div class="answer ${cls}" id="ans" role="status"><strong>${head}</strong><b>${esc(no)}</b><br>${r.say === "give" ? (r.family ? `For ${esc(r.family.name)}, family of ${r.family.mem}` : "The letters match.") : r.say === "used" ? `This slip got its kit at ${clock(r.at)}. No second kit.` : esc(r.why)}</div>` : "<p>Type the number on the paper slip.</p>"}<form id="f"><label for="s">Slip number</label><input id="s" name="s" maxlength="16" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="A14-RTLX" required><button class="main">Check</button></form><p class="small">Kits handed out: ${C.all(S, "collect").length}</p>${back}`,
  { ...toHome, f: async (x) => go(collect, await change((s) => C.collect(s, x.s, now())), x.s.toUpperCase()) }); $("#s").focus();
}

// ---------- the store: a phone is lost ----------
function lost() {
  const open = C.lostNow(S), wait = new Set(C.waitingFor(S)), gone = new Set(C.all(S, "lost").map((o) => o.d)), ok = [...C.desks(S).keys()].filter((d) => !gone.has(d)), done = C.all(S, "close"), last = Math.max(0, ...open.map((o) => o.until)), early = now() < last;
  show(`<h1>A phone is lost</h1>${open.map((o) => `<div class="card"><b>${esc(nameOf(o.d))}</b> is lost.<br>Slips from it end at <b>${clock(o.until)}</b>.<br>Slips collected from it: <b>${C.all(S, "collect").filter((x) => x.d === o.d).length}</b></div>`).join("")}
  ${open.length ? `<p><b>1.</b> Join records with every desk, both ways. Each desk then stops taking kits from the lost phone.</p><ul id="who2">${ok.map((d) => `<li>${esc(nameOf(d))}: ${wait.has(d) ? "<b>waiting</b>" : "confirmed"}</li>`).join("")}</ul><p><b>2.</b> Tell families to collect before ${clock(last)}.</p><p><b>3.</b> Then free the kits that are left.</p><button id="free" class="${wait.size || early ? "" : "main"}">Free the kits that are left</button>` : ""}
  ${done.map((c) => `<p class="small">Freed ${c.released} kits from ${Object.keys(c.used).map((d) => esc(nameOf(d))).join(", ")}.</p>`).join("")}
  ${ok.length ? `<form id="f"><label for="d">Which phone is lost?</label><select id="d" name="d" required><option value="" selected disabled>Choose</option>${ok.map((d) => `<option value="${d}">${esc(nameOf(d))}</option>`).join("")}</select><label for="u">Until when can its slips be used?</label><select id="u" name="u"><option value="180">3 more hours</option><option value="60">1 more hour</option><option value="360">6 more hours</option><option value="1">1 more minute (drill)</option></select><button class="stop">Report it lost</button></form>` : ""}${back}`,
  { ...toHome, f: async (x) => { await change((s) => C.reportLost(s, x.d, now() + 60 * Number(x.u), now())); go(lost); }, free: async () => { const r = await change((s) => C.closeLost(s, now())); go(lost); say(`${r.released} ${r.released === 1 ? "kit is" : "kits are"} back in the store.`, true); } });
}

// ---------- QR codes ----------
function draw(canvas, code) { const q = qrcode(0, "L"); q.addData(code, "Byte"); q.make(); const n = q.getModuleCount(), z = 8, m = 4, x = canvas.getContext("2d"); canvas.width = canvas.height = (n + 2 * m) * z; x.fillStyle = "#fff"; x.fillRect(0, 0, canvas.width, canvas.width); x.fillStyle = "#000"; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) x.fillRect((c + m) * z, (r + m) * z, z, z); canvas.dataset.code = code; }
const codeBox = '<canvas class="qr" id="qr" role="img" aria-label="QR code"></canvas>', copyBtn = '<button id="copy">Copy the code as text</button>';
async function copy(t) { try { await navigator.clipboard.writeText(t); say("Copied.", true); } catch { show(`<h1>Code as text</h1><textarea readonly rows="8">${esc(t)}</textarea>${back}`, toHome); } }
async function awake() { try { const l = await navigator.wakeLock?.request("screen"); if (l) leave.push(() => l.release()); } catch {} }
async function scanner(onCode) {      // camera first, pasted text as the way out
  main.insertAdjacentHTML("beforeend", `<video id="cam" muted playsinline></video><p id="state" class="small">Opening the camera...</p><details><summary>Camera not working?</summary><label for="txt">Paste the code text here</label><textarea id="txt"></textarea><button id="use">Use this text</button></details>`);
  let on = true, stream, lock = false; const video = $("#cam"), state = $("#state"); leave.push(() => { on = false; stream?.getTracks().forEach((t) => t.stop()); });
  const feed = async (t, loud) => { if (lock || !on) return; lock = true; try { await onCode(C.readCode(t), state); if (loud && on) say(""); } catch (e) { oops(e); } finally { lock = false; } };
  $("#use").onclick = async () => { for (const t of $("#txt").value.split(/\s+/).filter(Boolean)) await feed(t, true); };
  try { if (!navigator.mediaDevices) throw 0; const got = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } } }); if (!on) return got.getTracks().forEach((t) => t.stop()); stream = got; video.srcObject = got; await video.play(); state.textContent = "Point the camera at the code."; }
  catch { if (on) { state.textContent = "The camera is off or not allowed. Allow it in the browser settings, or paste the code as text."; video.hidden = true; main.querySelector("details:last-of-type").open = true; } return; }
  const cv = document.createElement("canvas"), x = cv.getContext("2d", { willReadFrequently: true }); let last = "", at = 0;
  (async () => { while (on) { if (video.videoWidth && !lock) { const k = Math.min(1, 900 / Math.max(video.videoWidth, video.videoHeight)); cv.width = video.videoWidth * k; cv.height = video.videoHeight * k; x.drawImage(video, 0, 0, cv.width, cv.height); const r = jsQR(x.getImageData(0, 0, cv.width, cv.height).data, cv.width, cv.height, { inversionAttempts: "dontInvert" }); if (r?.data && (r.data !== last || Date.now() - at > 3000)) { last = r.data; at = Date.now(); await feed(r.data); } } await new Promise((r) => setTimeout(r, 90)); } })().catch(oops);
}

// One message is one or more QR pictures. The showing phone changes them by itself, the scanning phone collects them in any order.
const player = '<p id="p" class="small"></p>' + codeBox + '<button id="pause" hidden>Stop on this code</button><button id="nx" hidden>Next code</button>';
function play(codes, extra = "") {
  let i = -1, run = codes.length > 1; const c = $("#qr"), step = () => { i = (i + 1) % codes.length; draw(c, codes[i]); $("#p").textContent = (codes.length > 1 ? `Code ${i + 1} of ${codes.length}. They change by themselves. ` : "") + extra; }; c.dataset.all = codes.join("\n");
  if (run) { $("#pause").hidden = $("#nx").hidden = false; $("#pause").onclick = () => { run = !run; $("#pause").textContent = run ? "Stop on this code" : "Keep changing"; }; $("#nx").onclick = () => { run = false; $("#pause").textContent = "Keep changing"; step(); }; }
  step(); const t = setInterval(() => run && step(), 900); leave.push(() => clearInterval(t)); awake();
}
function gather(kind, other, then) { const box = new C.Collector(); scanner(async (c, state) => { if (c.kind !== kind) throw new C.Stop(other[c.kind] || other.any); const p = box.add(c); if (p.of > 1) state.textContent = `Got ${p.have} of ${p.of} codes.`; if (p.full) await then(await box.open()); }); }

// ---------- sharing kits ----------
async function get() { const c = await C.meCodes(S); go(getShow, c); }
function getShow(c) { show(`<h1>Get kits</h1><p><b>Step 1.</b> Show this to the phone that gives.</p>${player}<button id="next" class="main">Step 2: scan their code</button>${copyBtn}${back}`, { ...toHome, next: () => go(getScan), copy: () => copy(c.join("\n")) }); play(c); }
function getScan() {
  show(`<h1>Scan the kits code</h1>${back}`, toHome);
  gather("KITS", { ME: "That is the other phone's own code. Ask them to choose Share kits.", REC: "That is a records code. Use Join records for it." }, async (d) => { const r = await change((s) => C.take(s, d)); go(home); say(r.again ? "This code was already used. Nothing was added." : `${r.q} ${r.q === 1 ? "kit" : "kits"} added from ${nameOf(r.from)}.`, true); });
}
const mine = () => C.all(S, "transfer").filter((o) => o.by === S.meta.me).sort((a, b) => b.id.split(":")[1] - a.id.split(":")[1]), openShared = async (o) => { const c = await C.kitsCodes(S, o); go(shared, o, c); };
function share() {
  const old = mine(); show(`<h1>Share kits</h1><p>On the other phone, open <b>Get kits</b>. Then scan its code.</p>${old.length ? `<details><summary>Show an earlier code again</summary>${old.map((o, i) => `<button id="o${i}">${o.q} for ${esc(nameOf(o.to))}</button>`).join("")}</details>` : ""}${back}`, { ...toHome, ...Object.fromEntries(old.map((o, i) => ["o" + i, () => openShared(o)])) });
  gather("ME", { any: "Scan the code on the other phone's Get kits screen." }, (d) => { if (d.ops[0].by === S.meta.me) throw new C.Stop("That is this phone's own code. Scan the other phone."); if (d.camp && d.camp !== S.meta.camp) throw new C.Stop("That phone belongs to a different camp."); go(howMany, d); });
}
function howMany(c) { const k = C.kitsHere(S); show(`<h1>Share with ${esc(c.ops[0].name)}</h1><p>This phone has <b>${k}</b>.</p><form id="f"><label for="q">How many kits?</label><input id="q" name="q" type="number" inputmode="numeric" min="1" max="${k}" required><button class="main">Take them off this phone</button></form>${back}`, { ...toHome, f: async (x) => { const r = await change((s) => C.share(s, c, Number(x.q), now())); await openShared(r.op); } }); $("#q").focus(); }
function shared(op, c) { const n = esc(nameOf(op.to)); show(`<h1>${op.q} ${op.q === 1 ? "kit" : "kits"} for ${n}</h1><p>They are already off this phone. Only ${n} can use this, and only once.</p>${player}<button id="done" class="main">They have scanned it</button>${copyBtn}`, { done: () => go(home), copy: () => copy(c.join("\n")) }); play(c); }

// ---------- joining records ----------
const openRecords = async () => { const c = await C.recordCodes(S); go(showRecords, c); };
function joinPage() { show(`<h1>Join records</h1><p>One phone shows, the other scans. Then swap, so both have everything.</p><button id="s" class="main">Show my records</button><button id="r" class="main">Scan their records</button>${back}`, { ...toHome, s: openRecords, r: () => go(scanRecords) }); }
function showRecords(c) { show(`<h1>My records</h1>${player}<button id="done" class="main">Finished</button>${copyBtn}`, { done: () => go(joinPage), copy: () => copy(c.join("\n")) }); play(c, `${S.ops.size} records.`); }
function scanRecords() { show(`<h1>Scan their records</h1>${back}`, toHome); gather("REC", { any: "That is not a records code. On the other phone, choose Join records, then Show my records." }, async (d) => { const t = performance.now(), had = new Set(C.lostNow(S).map((o) => o.d)), r = await change((s) => C.join(s, d)), ms = Math.round(performance.now() - t); go(joined, r, ms, C.lostNow(S).filter((o) => !had.has(o.d))); }); }
function joined(r, ms, lostNew) { const w = C.pairs(S).filter((p) => p.answer === undefined).length; show(`<h1>Records joined</h1><div class="big"><strong id="new">${r.add.filter((o) => o.by !== S.meta.me).length}</strong>new records</div><p class="small" id="ms">Joined in ${ms} ms. This phone now has ${S.ops.size} records.</p>${lostNew.map((o) => `<p class="warn">${o.d === S.meta.me ? "The store reported this phone as lost." : `${esc(nameOf(o.d))} is lost. This phone will take no more kits from it.`}</p>`).join("")}${r.got ? `<p>${r.got} kits sent to this phone came with them.</p>` : ""}${w ? `<p><b>${w}</b> ${w === 1 ? "pair of families looks" : "pairs of families look"} the same.</p><button id="chk" class="main">Check them</button>` : ""}<button id="s">Now show my records</button>${back}`, { ...toHome, chk: () => go(same), s: openRecords }); }

function same() {
  const p = C.pairs(S), w = p.filter((x) => x.answer === undefined); show(`<h1>Same family twice?</h1><p>The app only points. A person decides.</p>${w.length ? "" : "<p>Nothing to check now.</p>"}${w.slice(0, 20).map((x, i) => `<div class="card">${line(x.a)}<hr>${line(x.b)}<button id="y${i}" class="stop">Same family</button><button id="n${i}">Different families</button></div>`).join("")}<p class="small">Answered before: ${p.filter((x) => x.answer === true).length} same, ${p.filter((x) => x.answer === false).length} different.</p>${back}`,
  { ...toHome, ...Object.fromEntries(w.slice(0, 20).flatMap((x, i) => [["y" + i, true], ["n" + i, false]].map(([id, v]) => [id, async () => { await change((s) => C.decide(s, x.a.id, x.b.id, v)); go(same); }]))) });
}
function totals() {
  const v = C.picture(S), n = C.names(S), ids = [...new Set([...Object.keys(v.issued), ...Object.keys(n)])].filter((d) => d !== "STORE");
  show(`<h1>Totals</h1><p class="small">What this phone knows. Join records with every desk to get the full count.</p><table><thead><tr><th>Phone</th><th>Slips given</th><th>Kits left</th></tr></thead><tbody>${ids.map((d) => `<tr><td>${esc(n[d] || d)}</td><td>${v.issued[d] ?? 0}</td><td>${v.rights[d] ?? 0}</td></tr>`).join("")}<tr><th>All</th><th id="ts">${v.totalIssued}</th><th>${ids.reduce((a, d) => a + (v.rights[d] ?? 0), 0)}</th></tr></tbody></table>${v.stock ? `<p>The store started with <b>${v.stock}</b> kits.</p>` : ""}${C.isStore(S) ? `<p>Kits handed out at the store: <b id="out">${C.all(S, "collect").length}</b></p>${ids.filter((d) => (v.rights[d] ?? 0) < 0).map((d) => `<p class="warn">${esc(n[d] || d)} is below 0. Join records with every desk. If it stays below 0, that phone gave more than it had.</p>`).join("")}` : ""}<button id="csv">Save as a table (CSV)</button>
  <details><summary>Start again on this phone</summary><p>This deletes everything on this phone. Kits it still has can no longer be used. Type <b>${esc(S.meta.name)}</b> to confirm.</p><form id="wipe"><label for="w">Name of this phone</label><input id="w" name="w" autocomplete="off"><button class="stop">Delete and start again</button></form></details>${back}`,
  { ...toHome, csv: () => { const q = (t) => `"${String(t).replace(/^([=+\-@\t\r])/, "'$1").replace(/"/g, '""')}"`, r = [["Slip", "Desk", "Name", "Card last 4", "Age", "Family size", "Village", "Time"]]; for (const o of S.ops.values()) if (o.t === "issue") { const f = S.ops.get(o.fam) || {}; r.push([C.slipNo(S, o), n[o.by] || o.by, f.name ?? "", f.card ?? "", f.age ?? "", f.mem ?? "", f.vil ?? "", new Date(o.at * 1000).toLocaleString()]); } const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["\ufeff" + r.map((x) => x.map(q).join(",")).join("\r\n")], { type: "text/csv" })); a.download = "reliefsync-slips.csv"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); },
    wipe: async (f) => { if (f.w.trim() !== S.meta.name) throw new C.Stop("The name does not match. Nothing was deleted."); await new Promise((ok, no) => { const t = db.transaction(["ops", "meta"], "readwrite"); t.objectStore("ops").clear(); t.objectStore("meta").clear(); t.oncomplete = ok; t.onabort = no; }); tabs.postMessage("reset"); S = { meta: null, keys: null, ops: new Map() }; go(setup); } });
}

// ---------- start ----------
let saved = false; const net = () => ($("#net").textContent = (navigator.onLine ? "" : "No signal · ") + (saved ? "Ready offline" : "Not ready offline yet")); addEventListener("online", net); addEventListener("offline", net); net();
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").then(() => navigator.serviceWorker.ready).then(() => { saved = true; net(); }).catch(() => {});
try { await change(() => ({})); go(home); } catch (e) { oops(e); }
