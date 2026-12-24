// Screens, storage and camera. The rules are in core.js.
import * as C from "./core.js";
const $ = (s) => document.querySelector(s), main = $("#main"), note = $("#note"), esc = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`), now = () => Math.floor(Date.now() / 1000);
let S = { meta: null, ops: new Map() }, leave = [], timer, view = home, busy = false;

// ---------- storage: every change reads and writes inside one transaction, so two open tabs cannot spend the same kit ----------
const db = await new Promise((ok, no) => { const r = indexedDB.open("reliefsync", 1); r.onupgradeneeded = () => { r.result.createObjectStore("ops", { keyPath: "id" }); r.result.createObjectStore("meta"); }; r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }).catch(() => { main.innerHTML = "<h1>This browser cannot save data</h1><p>Open the app in Chrome, not in a private window.</p>"; throw new Error("no storage"); });
db.onversionchange = () => db.close();
const tabs = new BroadcastChannel("reliefsync"); tabs.onmessage = async (e) => { if (e.data === "reset") return location.reload(); await change(() => ({})); if (view === home || view === setup) go(home); };
function change(fn) {
  return new Promise((ok, no) => {
    const t = db.transaction(["ops", "meta"], "readwrite", { durability: "strict" }), a = t.objectStore("ops").getAll(), m = t.objectStore("meta").get("me"); let out, next, err;
    m.onsuccess = () => { try { next = { meta: m.result ?? null, ops: new Map(a.result.map((o) => [o.id, o])) }; out = fn(next) || {}; for (const o of out.add || []) { t.objectStore("ops").add(o); next.ops.set(o.id, o); } if (out.meta) { t.objectStore("meta").put(out.meta, "me"); next.meta = out.meta; } } catch (e) { err = e; t.abort(); } };
    t.oncomplete = () => { S = next; if (out.add?.length || out.meta) tabs.postMessage("changed"); ok(out); };
    t.onabort = () => no(err || new C.Stop("The phone could not save this. Nothing was given. Free some space and try again."));
  });
}
const say = (m, good) => { note.textContent = m; note.className = good ? "good" : ""; note.hidden = !m; clearTimeout(timer); if (m && good) timer = setTimeout(() => (note.hidden = true), 5000); };
const oops = (e) => { if (e instanceof C.Stop) say(e.message); else { console.error(e); say("Something went wrong. Nothing was changed. Try again."); } };
async function act(fn) { if (busy) return; busy = true; document.querySelectorAll("button").forEach((b) => (b.disabled = true)); try { await fn(); } catch (e) { oops(e); } finally { busy = false; document.querySelectorAll("button").forEach((b) => (b.disabled = false)); } }

// ---------- drawing a screen ----------
function go(v, ...a) { leave.splice(0).forEach((f) => f()); view = v; note.hidden = true; const m = S.meta; $("#who").textContent = m ? m.name + (m.camp ? ` · camp ${m.camp}` : "") : "ReliefSync"; v(...a); scrollTo(0, 0); }
function show(html, on = {}) { main.innerHTML = html; for (const [id, f] of Object.entries(on)) { const e = main.querySelector("#" + id); if (!e) continue; if (e.tagName === "FORM") e.onsubmit = (x) => { x.preventDefault(); act(() => f(Object.fromEntries(new FormData(e)))); }; else e.onclick = () => act(() => f(e)); } }
const back = '<button id="back">Back</button>', toHome = { back: () => go(home) };

function setup() {
  show(`<h1>Set up this phone</h1><p>Do this once, while you still have a signal.</p>
  <form id="desk"><label for="n1">Name of this desk</label><input id="n1" name="name" maxlength="24" placeholder="Desk 1" required><button class="main">This is a desk phone</button></form>
  <details><summary>This is the store phone</summary><form id="store"><label for="n2">Name</label><input id="n2" name="name" maxlength="24" value="Store" required><label for="q">Kits in the store</label><input id="q" name="stock" inputmode="numeric" type="number" min="1" max="100000" required><button class="main">Start a camp</button></form></details>`,
  { desk: async (f) => { await change((s) => C.setup(s, { name: f.name, role: "desk" })); keep(); go(home); }, store: async (f) => { await change((s) => C.setup(s, { name: f.name, role: "store", stock: Number(f.stock) })); keep(); go(home); } });
}
const keep = () => navigator.storage?.persist?.().catch(() => {});
function home() {
  if (!S.meta) return go(setup); const k = C.kitsHere(S), wait = C.pairs(S).filter((p) => p.answer === undefined).length;
  show(`<div class="big ${k ? "" : "zero"}"><strong id="left">${k}</strong>${k === 1 ? "kit" : "kits"} this phone may give</div>${k ? "" : `<p>${S.meta.camp ? "No kits left here. Get some from another desk or the store." : "Get your share of kits from the store phone first."}</p>`}
  <button id="give" class="main" ${k ? "" : "hidden"}>Give a slip</button><button id="get" class="${k ? "" : "main"}">Get kits from another phone</button><button id="share" ${S.meta.camp ? "" : "hidden"}>Share kits with another phone</button><button id="join" ${S.meta.camp ? "" : "hidden"}>Join records</button><button id="same" ${S.meta.camp ? "" : "hidden"}>Same family twice?${wait ? ` (${wait} to check)` : ""}</button><button id="tot" ${S.meta.camp ? "" : "hidden"}>Totals</button>`,
  { give: () => go(give), get: () => go(get), share: () => go(share), join: () => go(joinPage), same: () => go(same), tot: () => go(totals) });
}
const line = (f) => `<b>${esc(f.name)}</b><br>Age ${f.age}, family of ${f.mem}<br>${f.card ? "Card ending " + esc(f.card) : "No card number"}${f.desk ? `<br><span class="small">${esc(f.desk)}</span>` : ""}`;
function give(v = {}) {
  show(`<h1>Give a slip</h1><form id="f"><label for="a">Head of the family</label><input id="a" name="name" maxlength="60" autocomplete="off" required value="${esc(v.name || "")}"><label for="c">Last 4 digits of the ration card</label><input id="c" name="card" inputmode="numeric" maxlength="4" pattern="[0-9]{4}" autocomplete="off" placeholder="Leave empty if none" value="${esc(v.card || "")}"><div class="two"><div><label for="g">Age</label><input id="g" name="age" type="number" inputmode="numeric" min="18" max="120" required value="${esc(v.age || "")}"></div><div><label for="m">People in family</label><input id="m" name="mem" type="number" inputmode="numeric" min="1" max="30" required value="${esc(v.mem || "")}"></div></div><button class="main">Give a slip</button></form>${back}`,
  { ...toHome, f: async (x) => { const f = C.cleanFamily({ ...x, age: Number(x.age), mem: Number(x.mem) }), seen = C.like(S, f); if (seen.length) return go(maybe, f, seen); await giveNow(f, []); } });
  $("#a").focus();
}
async function giveNow(f, notSame) { const r = await change((s) => { const r = C.slip(s, f, now()); if (notSame.length) { let n = +r.add[1].id.split(":")[1]; for (const x of notSame) r.add.push({ id: `${s.meta.me}:${++n}`, by: s.meta.me, t: "decide", a: x.id, b: r.add[0].id, same: false }); } return r; }); go(given, r.no, f); }
function maybe(f, seen) {
  show(`<h1>Is this the same family?</h1><p>This looks like a family that already got a slip.</p><div class="card"><span class="small">Now</span><br>${line(f)}</div>${seen.map((x) => `<div class="card"><span class="small">Before</span><br>${line(x)}</div>`).join("")}<button id="no" class="main">Different family, give a slip</button><button id="yes" class="stop">Same family, no new slip</button><button id="edit">Fix the details</button>`,
  { no: () => giveNow(f, seen), yes: () => { go(home); say("No slip was given.", true); }, edit: () => go(give, f) });
}
function given(no, f) { const k = C.kitsHere(S); show(`<h1>Write this number on the paper slip</h1><div class="no" id="no">${no}</div><p>For ${esc(f.name)}. One kit at the store.</p><p><b>${k}</b> ${k === 1 ? "kit" : "kits"} left on this phone.</p><button id="next" class="main">${k ? "Next family" : "Done"}</button>${back}`, { ...toHome, next: () => go(k ? give : home) }); }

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

// ---------- sharing kits ----------
function get() { show(`<h1>Get kits</h1><p><b>Step 1.</b> Show this code to the phone that gives.</p>${codeBox}<button id="next" class="main">Step 2: scan their code</button>${copyBtn}${back}`, { ...toHome, next: () => go(getScan), copy: () => copy(C.helloCode(S)) }); draw($("#qr"), C.helloCode(S)); awake(); }
function getScan() {
  show(`<h1>Scan the kits code</h1>${back}`, toHome);
  scanner(async (c) => { if (c.kind !== "KITS") throw new C.Stop(c.kind === "ME" ? "That is the other phone's own code. Ask them to choose Share kits." : "That is a records code. Use Join records for it."); const r = await change((s) => C.take(s, c)); go(home); say(r.again ? "This code was already used. Nothing was added." : `${r.q} ${r.q === 1 ? "kit" : "kits"} added from ${C.names(S)[r.from] || r.from}.`, true); });
}
const mine = () => [...S.ops.values()].filter((o) => o.t === "transfer" && o.by === S.meta.me).sort((a, b) => b.id.split(":")[1] - a.id.split(":")[1]);
function share() {
  const old = mine(), n = C.names(S); show(`<h1>Share kits</h1><p>On the other phone, open <b>Get kits</b>. Then scan its code.</p>${old.length ? `<details><summary>Show an earlier code again</summary>${old.map((o, i) => `<button id="o${i}">${o.q} for ${esc(n[o.to] || o.to)}</button>`).join("")}</details>` : ""}${back}`, { ...toHome, ...Object.fromEntries(old.map((o, i) => ["o" + i, () => go(shared, o)])) });
  scanner(async (c) => { if (c.kind !== "ME") throw new C.Stop("Scan the code on the other phone's Get kits screen."); if (c.ops[0].by === S.meta.me) throw new C.Stop("That is this phone's own code. Scan the other phone."); if (c.camp && c.camp !== S.meta.camp) throw new C.Stop("That phone belongs to a different camp."); go(howMany, c); });
}
function howMany(c) { const k = C.kitsHere(S); show(`<h1>Share with ${esc(c.ops[0].name)}</h1><p>This phone has <b>${k}</b>.</p><form id="f"><label for="q">How many kits?</label><input id="q" name="q" type="number" inputmode="numeric" min="1" max="${k}" required><button class="main">Take them off this phone</button></form>${back}`, { ...toHome, f: async (x) => { const r = await change((s) => C.share(s, c, Number(x.q), now())); go(shared, r.op); } }); $("#q").focus(); }
function shared(op) { const code = C.kitsCode(S, op), n = C.names(S)[op.to] || op.to; show(`<h1>${op.q} ${op.q === 1 ? "kit" : "kits"} for ${esc(n)}</h1><p>They are already off this phone. Only ${esc(n)} can use this code, and only once.</p>${codeBox}<button id="done" class="main">They have scanned it</button>${copyBtn}`, { done: () => go(home), copy: () => copy(code) }); draw($("#qr"), code); awake(); }

// ---------- joining records ----------
function joinPage() { show(`<h1>Join records</h1><p>One phone shows, the other scans. Then swap, so both have everything.</p><button id="s" class="main">Show my records</button><button id="r" class="main">Scan their records</button>${back}`, { ...toHome, s: async () => { const c = await C.recordCodes(S); go(showRecords, c); }, r: () => go(scanRecords) }); }
function showRecords(codes) {
  let i = -1, run = codes.length > 1; show(`<h1>My records</h1><p id="p"></p>${codeBox}<button id="pause" ${run ? "" : "hidden"}>Stop on this code</button><button id="nx" ${run ? "" : "hidden"}>Next code</button><button id="done" class="main">Finished</button>${copyBtn}`, { done: () => go(joinPage), nx: () => { run = false; $("#pause").textContent = "Keep changing"; step(); }, pause: (b) => { run = !run; b.textContent = run ? "Stop on this code" : "Keep changing"; }, copy: () => copy(codes.join("\n")) });
  const step = () => { i = (i + 1) % codes.length; draw($("#qr"), codes[i]); $("#p").textContent = `Code ${i + 1} of ${codes.length}. ${S.ops.size} records.`; }; step(); const t = setInterval(() => run && step(), 900); leave.push(() => clearInterval(t)); awake();
}
function scanRecords() {
  show(`<h1>Scan their records</h1>${back}`, toHome); const box = new C.Collector();
  scanner(async (c, state) => { if (c.kind !== "REC") throw new C.Stop("That is not a records code. On the other phone, choose Join records, then Show my records."); if (c.camp !== S.meta.camp) throw new C.Stop("Those records are from a different camp."); const p = box.add(c); state.textContent = `Got ${p.have} of ${p.of} codes.`; if (!p.full) return; const t = performance.now(), d = await box.open(), r = await change((s) => C.join(s, d)), ms = Math.round(performance.now() - t); go(joined, r, ms); });
}
function joined(r, ms) { const w = C.pairs(S).filter((p) => p.answer === undefined).length; show(`<h1>Records joined</h1><div class="big"><strong id="new">${r.add.length}</strong>new records</div><p class="small" id="ms">Joined in ${ms} ms. This phone now has ${S.ops.size} records.</p>${r.got ? `<p>${r.got} kits sent to this phone came with them.</p>` : ""}${w ? `<p><b>${w}</b> ${w === 1 ? "pair of families looks" : "pairs of families look"} the same.</p><button id="chk" class="main">Check them</button>` : ""}<button id="s">Now show my records</button>${back}`, { ...toHome, chk: () => go(same), s: async () => { const c = await C.recordCodes(S); go(showRecords, c); } }); }

function same() {
  const p = C.pairs(S), w = p.filter((x) => x.answer === undefined); show(`<h1>Same family twice?</h1><p>The app only points. A person decides.</p>${w.length ? "" : "<p>Nothing to check now.</p>"}${w.slice(0, 20).map((x, i) => `<div class="card">${line(x.a)}<hr>${line(x.b)}<button id="y${i}" class="stop">Same family</button><button id="n${i}">Different families</button></div>`).join("")}<p class="small">Answered before: ${p.filter((x) => x.answer === true).length} same, ${p.filter((x) => x.answer === false).length} different.</p>${back}`,
  { ...toHome, ...Object.fromEntries(w.slice(0, 20).flatMap((x, i) => [["y" + i, true], ["n" + i, false]].map(([id, v]) => [id, async () => { await change((s) => C.decide(s, x.a.id, x.b.id, v)); go(same); }]))) });
}
function totals() {
  const v = C.picture(S), n = C.names(S), ids = [...new Set([...Object.keys(v.issued), ...Object.keys(n)])].filter((d) => d !== "STORE");
  show(`<h1>Totals</h1><p class="small">What this phone knows. Join records with every desk to get the full count.</p><table><thead><tr><th>Phone</th><th>Slips given</th><th>Kits left</th></tr></thead><tbody>${ids.map((d) => `<tr><td>${esc(n[d] || d)}</td><td>${v.issued[d] ?? 0}</td><td>${v.rights[d] ?? 0}</td></tr>`).join("")}<tr><th>All</th><th id="ts">${v.totalIssued}</th><th>${ids.reduce((a, d) => a + (v.rights[d] ?? 0), 0)}</th></tr></tbody></table>${v.stock ? `<p>The store started with <b>${v.stock}</b> kits.</p>` : ""}<button id="csv">Save as a table (CSV)</button>
  <details><summary>Start again on this phone</summary><p>This deletes everything on this phone. Kits it still has can no longer be used. Type <b>${esc(S.meta.name)}</b> to confirm.</p><form id="wipe"><label for="w">Name of this phone</label><input id="w" name="w" autocomplete="off"><button class="stop">Delete and start again</button></form></details>${back}`,
  { ...toHome, csv: () => { const q = (t) => `"${String(t).replace(/^([=+\-@\t\r])/, "'$1").replace(/"/g, '""')}"`, r = [["Slip", "Desk", "Name", "Card last 4", "Age", "Family size", "Time"]]; for (const o of S.ops.values()) if (o.t === "issue") { const f = S.ops.get(o.fam) || {}; r.push([C.slipNo(S, o), n[o.by] || o.by, f.name ?? "", f.card ?? "", f.age ?? "", f.mem ?? "", new Date(o.at * 1000).toLocaleString()]); } const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["\ufeff" + r.map((x) => x.map(q).join(",")).join("\r\n")], { type: "text/csv" })); a.download = "reliefsync-slips.csv"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); },
    wipe: async (f) => { if (f.w.trim() !== S.meta.name) throw new C.Stop("The name does not match. Nothing was deleted."); await new Promise((ok, no) => { const t = db.transaction(["ops", "meta"], "readwrite"); t.objectStore("ops").clear(); t.objectStore("meta").clear(); t.oncomplete = ok; t.onabort = no; }); tabs.postMessage("reset"); S = { meta: null, ops: new Map() }; go(setup); } });
}

// ---------- start ----------
let saved = false; const net = () => ($("#net").textContent = (navigator.onLine ? "" : "No signal · ") + (saved ? "Ready offline" : "Not ready offline yet")); addEventListener("online", net); addEventListener("offline", net); net();
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").then(() => navigator.serviceWorker.ready).then(() => { saved = true; net(); }).catch(() => {});
try { await change(() => ({})); go(home); } catch (e) { oops(e); }
