// A copied slip, when the thief uses all 3 tries. First with the two questions the app asks now, then with a third one: the last 4 digits of the ration card.
// The third question is NOT in the app. This file makes a temporary copy of the app's rules, adds the question there, and runs t-app-rule.mjs on both.
// usage: node t-copied.mjs [seeds] [at the same time]   Seeds start at 701, 400 camps each. results-copied.json is the total of 20 seeds (about 3 minutes with 10 at the same time).
// We guess that 80 of 100 families give their card digits. The thief always says there is no card, because guessing 4 digits is harder.
import { execFile } from "node:child_process"; import { promisify } from "node:util"; import { mkdtempSync, mkdirSync, readdirSync, copyFileSync, readFileSync, writeFileSync, rmSync } from "node:fs"; import { tmpdir } from "node:os"; import { join, dirname } from "node:path"; import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url)), app = join(here, "..", "app"), seeds = +process.argv[2] || 4, side = +process.argv[3] || 4, run = promisify(execFile), dir = mkdtempSync(join(tmpdir(), "copied-slip-"));
const change = [
  ["const slipText = (camp, no, n, age, mem) => `slip|${camp}|${no}${n}|${age}|${mem}`;", "const slipText = (camp, no, n, age, mem, card = \"\") => `slip|${camp}|${no}${n}|${age}|${mem}` + (card ? `|${card}` : \"\");"],
  ["const myLetters = async (s, no, n, age, mem) =>", "const myLetters = async (s, no, n, age, mem, card) =>"],
  ["slipText(s.meta.camp, no, n, age, mem));\nexport async function slip", "slipText(s.meta.camp, no, n, age, mem, card));\nexport async function slip"],
  ["await myLetters(s, no, n, f.age, f.mem)", "await myLetters(s, no, n, f.age, f.mem, f.card)"],
  ["const fits = async (age, mem) =>", "const fits = async (age, mem, card = \"\") =>"],
  ["slipText(s.meta.camp, no, n, age, mem))))).includes", "slipText(s.meta.camp, no, n, age, mem, card))))).includes"],
  ["fam.age === age && fam.mem === mem)", "fam.age === age && fam.mem === mem && fam.card === card)"],
  ["await fits(fam.age, fam.mem))", "await fits(fam.age, fam.mem, fam.card))"],
  ["await fits(ask.age + x, ask.mem)", "await fits(ask.age + x, ask.mem, ask.card)"],
];
try {
  mkdirSync(join(dir, "app")); mkdirSync(join(dir, "test-code")); for (const f of readdirSync(app)) if (f.endsWith(".js")) copyFileSync(join(app, f), join(dir, "app", f)); for (const f of ["engine.js", "package.json", "t-app-rule.mjs"]) copyFileSync(join(here, f), join(dir, "test-code", f));
  let core = readFileSync(join(app, "core.js"), "utf8").replace(/\r\n/g, "\n"); for (const [a, b] of change) { if (core.split(a).length !== 2) throw new Error("the app has changed, so this test must be updated: " + a); core = core.replace(a, () => b); } writeFileSync(join(dir, "app", "core.js"), core);
  const jobs = ["twoQuestions", "withCard"].flatMap((k) => Array.from({ length: seeds }, (_, i) => [k, 701 + i])), out = { twoQuestions: {}, withCard: {} };
  const keep = ["camps", "copiedSlipsTried", "copiedSlipsPaid", "copiedWithCard", "copiedWithCardPaid", "honestSlipsAsked", "honestRefused", "honestRefusedSameKitsTwice", "promisedOver", "overStock", "kitsOver", "falseSlipsAccepted", "usedSlipsAccepted", "extraSlipsPaid", "takeOverCountWrong", "notSame"];
  const work = async () => { for (let j; (j = jobs.shift()); ) { const at = join(j[0] === "withCard" ? dir : join(here, ".."), "test-code"), { stdout } = await run(process.execPath, ["t-app-rule.mjs", String(j[1]), "400"], { cwd: at, env: { ...process.env, TRY: "3", CARD: j[0] === "withCard" ? "0.8" : "0" }, maxBuffer: 1e8 }), d = JSON.parse(stdout.trim().split("\n").at(-1)); for (const k of keep) out[j[0]][k] = (out[j[0]][k] || 0) + d[k]; } };
  await Promise.all(Array.from({ length: side }, work)); console.log(JSON.stringify(out, null, 1));
  if (Object.values(out).some((o) => o.promisedOver || o.overStock || o.honestRefused) || out.withCard.copiedWithCardPaid) { console.error("LOOK AT THIS"); process.exitCode = 1; }
} finally { rmSync(dir, { recursive: true, force: true }); }
