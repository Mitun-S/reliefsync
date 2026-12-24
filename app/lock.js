// Signatures and slip check letters, made with what the browser already has (WebCrypto, curve P-256). Private keys never leave the phone.
export const ABC = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";        // no I, O, 0 or 1, because they look alike on paper
export const LETTERS = "ACDEFHJKLMNPRTUWXY";                    // for handwriting: no B/8, G/6, I/1, O/0, Q, S/5, V/U, Z/2
const S = globalThis.crypto.subtle, EC = { name: "ECDSA", namedCurve: "P-256" }, DH = { name: "ECDH", namedCurve: "P-256" }, SHA = { name: "ECDSA", hash: "SHA-256" }, enc = new TextEncoder();
export const b64 = (u) => { let t = ""; for (let i = 0; i < u.length; i += 8192) t += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(t).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
export const un64 = (t) => Uint8Array.from(atob(t.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const seen = new Map(), keep = (k, f) => { if (!seen.has(k)) { if (seen.size > 5000) seen.clear(); seen.set(k, f()); } return seen.get(k); };
const half = (pub, i) => un64(pub).slice(i * 65, i * 65 + 65);
export const lock = {
  async make() { const [s, d] = await Promise.all([S.generateKey(EC, false, ["sign", "verify"]), S.generateKey(DH, false, ["deriveBits"])]); const a = new Uint8Array(130); a.set(new Uint8Array(await S.exportKey("raw", s.publicKey))); a.set(new Uint8Array(await S.exportKey("raw", d.publicKey)), 65); return { sign: s.privateKey, dh: d.privateKey, pub: b64(a) }; },
  async sign(keys, text) { return b64(new Uint8Array(await S.sign(SHA, keys.sign, enc.encode(text)))); },
  verify(pub, text, sig) { return keep(`v|${pub}|${sig}|${text}`, async () => { try { return await S.verify(SHA, await S.importKey("raw", half(pub, 0), EC, false, ["verify"]), un64(sig), enc.encode(text)); } catch { return false; } }); },
  async print(text) { return [...new Uint8Array(await S.digest("SHA-256", enc.encode(text)))].slice(0, 12).map((x) => ABC[x % 32]).join(""); },          // 60 bits
  async shared(keys, pub) { return keep(`d|${keys.pub}|${pub}`, async () => b64(new Uint8Array(await S.deriveBits({ name: "ECDH", public: await S.importKey("raw", half(pub, 1), DH, false, []) }, keys.dh, 256)))); },          // a secret that only these two phones can work out
  async spell(secret, text) { const key = await keep(`h|${secret}`, () => S.importKey("raw", un64(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"])), u = new DataView(await S.sign("HMAC", key, enc.encode(text))); let n = u.getUint32(0), t = ""; for (let i = 0; i < 4; i++) { t += LETTERS[n % 18]; n = Math.floor(n / 18); } return t; },
  async hide(keys, pub, text) { const iv = crypto.getRandomValues(new Uint8Array(12)), k = await S.importKey("raw", un64(await this.shared(keys, pub)), "AES-GCM", false, ["encrypt"]), c = new Uint8Array(await S.encrypt({ name: "AES-GCM", iv }, k, enc.encode(text))), u = new Uint8Array(12 + c.length); u.set(iv); u.set(c, 12); return b64(u); },
  async show(keys, pub, data) { try { const u = un64(data), k = await S.importKey("raw", un64(await this.shared(keys, pub)), "AES-GCM", false, ["decrypt"]); return new TextDecoder().decode(await S.decrypt({ name: "AES-GCM", iv: u.slice(0, 12) }, k, u.slice(12))); } catch { return null; } },
};
