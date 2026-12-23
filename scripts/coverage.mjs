// Measures how much of Apex Napex matches the org, records it in packages/conformance/coverage-history.json and regenerates docs/reference/compatibility.md
// and the README's badge. How fast Napex is, and how many tests of public projects pass, is measured by scripts/benchmark.mjs.
//
// usage: node scripts/coverage.mjs [--conformance <check.json>]
//
//   --conformance  a saved `napex conformance check --json`; without it the check runs now
import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const root = new URL("..", import.meta.url).pathname;
const historyPath = join(root, "packages/conformance/coverage-history.json");
const coveragePath = join(root, "docs/reference/compatibility.md");
const readmePath = join(root, "README.md");

const args = process.argv.slice(2);
let conformanceFile = null;
for (let i = 0; i < args.length; i++) {
  if (args[i] === "--conformance") conformanceFile = args[++i];
  else {
    console.error(`unknown argument: ${args[i]}`);
    process.exit(2);
  }
}

// --- measure -------------------------------------------------------------

function conformanceCheck() {
  if (conformanceFile) return JSON.parse(readFileSync(conformanceFile, "utf8"));
  const out = spawnSync(join(root, "bin/napex"), ["conformance", "check", "--json"], { cwd: root, encoding: "utf8", maxBuffer: 64 << 20 });
  if (!out.stdout.trim()) throw new Error(`conformance check printed nothing:\n${out.stderr}`);
  return JSON.parse(out.stdout);
}

function openCases(check) {
  return check.failures.map((f) => ({
    id: f.id,
    status: f.status,
    feature: f.feature ? f.feature.replace(/^not implemented: /, "").replace(/ \([^()]*:\d+:\d+\)$/, "") : null,
  }));
}

// --- record --------------------------------------------------------------

function localTime(d) {
  const p = (x) => String(x).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

const check = conformanceCheck();
const commit = execFileSync("git", ["rev-parse", "--short", "HEAD"], { cwd: root, encoding: "utf8" }).trim();
const entry = {
  at: localTime(new Date()),
  commit,
  conformance: { cases: check.summary.pass + check.summary.fail + check.summary.notImplemented, ...check.summary },
};
delete entry.conformance.unrecorded;

const history = existsSync(historyPath) ? JSON.parse(readFileSync(historyPath, "utf8")) : [];
const last = history.at(-1);
if (last && last.commit === entry.commit) history[history.length - 1] = entry;
else history.push(entry);
writeFileSync(historyPath, JSON.stringify(history, null, 2) + "\n");

// --- render --------------------------------------------------------------

const n = (x) => x.toLocaleString("en-US");
const pct = (a, b) => (b ? ((100 * a) / b).toFixed(1) : "0.0");
const c = entry.conformance;
const summary = `**${n(c.pass)} of ${n(c.cases)}** recorded behaviours match the org (${pct(c.pass, c.cases)}%).`;

function openList() {
  const open = openCases(check);
  if (!open.length) return "Every recorded case matches the org.";
  const rows = ["| Case | State | Feature |", "| --- | --- | --- |"];
  for (const o of open) {
    const feature = o.feature ? `\`${o.feature.replaceAll("`", "'").replaceAll("|", "\\|")}\`` : "";
    rows.push(`| \`${o.id}\` | ${o.status === "not-implemented" ? "Not built" : "Differs"} | ${feature} |`);
  }
  return rows.join("\n");
}

const generated = {
  summary,
  open: openList(),
};

function fill(text, key, body) {
  const re = new RegExp(`(<!-- coverage:${key} -->)[\\s\\S]*?(<!-- /coverage:${key} -->)`);
  if (!re.test(text)) throw new Error(`missing <!-- coverage:${key} --> markers`);
  return text.replace(re, `$1\n${body}\n$2`);
}

let doc = readFileSync(coveragePath, "utf8");
for (const [key, body] of Object.entries(generated)) doc = fill(doc, key, body);
writeFileSync(coveragePath, doc);

const checkLine = `${n(c.pass)} pass · ${n(c.fail)} fail · ${n(c.notImplemented)} not implemented`;
const shield = (text) => encodeURIComponent(text.replaceAll("-", "--").replaceAll("_", "__"));
const badge = (label, value, alt) => `<img alt="${alt}" src="https://img.shields.io/badge/${shield(label)}-${shield(value)}-25744A?style=flat-square">`;
const readme = readFileSync(readmePath, "utf8");
writeFileSync(readmePath, readme.replace(/<img alt="Conformance:[^>]*>/, badge("conformance", `${c.pass} / ${c.cases}`, `Conformance: ${c.pass} of ${c.cases} cases`)));

console.log(`conformance  ${checkLine}`);
console.log("wrote packages/conformance/coverage-history.json, docs/reference/compatibility.md, README.md");
