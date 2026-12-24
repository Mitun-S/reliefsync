// Made-up families for testing the "same family?" check. No real person's data.
import { rng } from "./engine.js";
export const EAST = "Lakshmi Sita Radha Gita Anjali Sunita Kamala Savitri Parvati Meena Rekha Usha Saraswati Durga Basanti Malati Pramila Kuntala Jyoti Minati Ramesh Suresh Prakash Bijay Ajay Sanjay Manoj Santosh Gopal Hari Krishna Jagannath Balaram Dinesh Rabindra Narayan Trinath Kailash Subash Debendra".split(" ");
export const SOUTH = "Murugan Selvam Kumaran Senthil Vijaya Kavitha Priya Revathi Shanthi Thangam".split(" ");
const F = [...EAST, ...SOUTH], L = "Das Behera Sahoo Pradhan Nayak Jena Mohanty Swain Rout Mallick Barik Sethi Parida Biswal Samal Panda Mishra Patra Dalai Khatua".split(" "), M = ["", "", "", "Kumar", "Kumari", "Chandra", "Devi", "Bai"];
const V = [0.2, 0.16, 0.13, 0.11, 0.09, 0.08, 0.06, 0.05, 0.04, 0.03, 0.03, 0.02];      // 12 villages, some bigger than others
export function camp(seed, n = 2000, dup = 100) {
  const r = rng(seed), p = (a) => a[Math.floor(r() * a.length)], dig = () => String(Math.floor(r() * 10)), fam = [];
  for (let i = 0; i < n; i++) { const first = p(F); fam.push({ k: i, south: SOUTH.includes(first), name: [first, p(M), p(L)].filter(Boolean).join(" "), card: r() < 0.08 ? "" : dig() + dig() + dig() + dig(), age: 18 + Math.floor(r() * 62), mem: 1 + Math.floor(r() * 7) }); }
  const swaps = [["ksh", "x"], ["sh", "s"], ["i", "ee"], ["a", "aa"], ["v", "w"], ["th", "t"], ["u", "oo"]], ids = fam.map((_, i) => i);
  for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; }
  const again = ids.slice(0, dup).map((i) => {
    const f = fam[i]; let w = f.name.split(" "), initial = false; if (r() < 0.5) { const [a, b] = p(swaps); w = w.map((x) => (r() < 0.6 ? x.replace(a, b) : x)); }
    if (r() < 0.35 && w.length > 2) w.splice(1, 1); if (r() < 0.2) { w[0] = w[0][0]; initial = true; } if (r() < 0.2) w.reverse(); if (r() < 0.3) { const i = Math.floor(r() * w.length), j = Math.floor(r() * w[i].length); w[i] = w[i].slice(0, j) + w[i].slice(j + 1); }
    let c = f.card; if (c && r() < 0.1) c = ""; else if (c && r() < 0.1) c = c.slice(0, 3) + dig();
    return { k: f.k, south: f.south, initial, noCard: !c || !f.card, name: w.filter(Boolean).join(" ") || f.name, card: c, age: f.age + (r() < 0.3 ? Math.floor(r() * 7) - 3 : 0), mem: r() < 0.12 ? Math.max(1, f.mem + (r() < 0.5 ? -1 : 1)) : f.mem };
  });
  const rv = rng(seed + 31337), pick = () => { let x = rv(), i = 0; while (i < 11 && x > V[i]) x -= V[i++]; return "Village " + (i + 1); };      // own random stream, so the older results stay the same
  for (const f of fam) f.vil = pick(); for (const f of again) f.vil = rv() < 0.04 ? pick() : fam[f.k].vil;      // 4 of 100 give another village the second time
  return [...fam, ...again];
}
