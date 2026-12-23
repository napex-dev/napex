// Measures how much of Apex Napex matches the org, records it in docs/coverage-history.json and regenerates docs/coverage.md and the README's numbers.
//
// usage: node scripts/coverage.mjs [--conformance <check.json>] [--suite <name> <url> <run.json>]...
//
//   --suite        a public codebase's `napex test --all --json`, with its repository's URL. No org result to compare with: only what passes locally.
//   --conformance  a saved `napex conformance check --json`; without it the check runs now
import { execFileSync, spawnSync } from "node:child_process";
import { readdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const root = new URL("..", import.meta.url).pathname;
const casesDir = join(root, "packages/conformance/cases");
const historyPath = join(root, "docs/coverage-history.json");
const coveragePath = join(root, "docs/coverage.md");
const readmePath = join(root, "README.md");
const conformanceDocPath = join(root, "docs/conformance.md");

const args = process.argv.slice(2);
let conformanceFile = null;
const suiteArgs = [];
for (let i = 0; i < args.length; i++) {
  if (args[i] === "--conformance") conformanceFile = args[++i];
  else if (args[i] === "--suite") suiteArgs.push({ name: args[++i], url: args[++i], run: args[++i] });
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

function areaCounts(check) {
  const areas = {};
  for (const area of readdirSync(casesDir).sort()) {
    const dir = join(casesDir, area);
    const cases = readdirSync(dir).filter((f) => f.endsWith(".expected.json")).length;
    if (cases) areas[area] = { cases, fail: 0, notImplemented: 0 };
  }
  for (const f of check.failures) {
    const a = areas[f.id.split("/")[0]];
    if (!a) continue;
    if (f.status === "not-implemented") a.notImplemented++;
    else a.fail++;
  }
  return areas;
}

function openCases(check) {
  return check.failures.map((f) => ({
    id: f.id,
    status: f.status,
    feature: f.feature ? f.feature.replace(/^not implemented: /, "").replace(/ \([^()]*:\d+:\d+\)$/, "") : null,
  }));
}

function suiteCounts({ url, run }) {
  const { total, pass, fail, notImplemented } = JSON.parse(readFileSync(run, "utf8")).summary.methods;
  return { url, methods: total, pass, fail, notImplemented };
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
  suites: Object.fromEntries(suiteArgs.map((s) => [s.name, suiteCounts(s)])),
};
delete entry.conformance.unrecorded;

const history = existsSync(historyPath) ? JSON.parse(readFileSync(historyPath, "utf8")) : [];
const last = history.at(-1);
if (last && last.commit === entry.commit) {
  entry.suites = { ...last.suites, ...entry.suites };
  history[history.length - 1] = entry;
} else history.push(entry);
writeFileSync(historyPath, JSON.stringify(history, null, 2) + "\n");

// --- render --------------------------------------------------------------

const n = (x) => x.toLocaleString("en-US");
const pct = (a, b) => (b ? ((100 * a) / b).toFixed(1) : "0.0");
const c = entry.conformance;
// The latest run of each public suite; a later entry of the same name wins.
const suites = Object.assign({}, ...history.map((h) => h.suites ?? {}));

function summaryTable() {
  const rows = [
    "| Measure | Now | Since |",
    "| --- | --- | --- |",
    `| Conformance cases that match the org | **${n(c.pass)} of ${n(c.cases)}** (${pct(c.pass, c.cases)}%) | ${n(history.find((h) => h.conformance?.cases)?.conformance.cases ?? c.cases)} cases on ${history[0].at.slice(0, 10)} |`,
  ];
  const all = Object.values(suites);
  if (all.length) {
    const pass = all.reduce((sum, s) => sum + s.pass, 0), methods = all.reduce((sum, s) => sum + s.methods, 0);
    rows.push(`| ${all.length} public codebases: test methods that pass locally | **${n(pass)} of ${n(methods)}** (${pct(pass, methods)}%) | |`);
  }
  return rows.join("\n");
}

function suiteTable() {
  const rows = ["| Codebase | Test methods | Pass | Fail | Not implemented |", "| --- | --- | --- | --- | --- |"];
  for (const [name, s] of Object.entries(suites).sort(([, a], [, b]) => b.pass / b.methods - a.pass / a.methods)) {
    rows.push(`| [${name}](${s.url}) | ${n(s.methods)} | ${n(s.pass)} (${pct(s.pass, s.methods)}%) | ${s.fail || ""} | ${s.notImplemented || ""} |`);
  }
  return rows.join("\n");
}

function historyTable() {
  const rows = ["| When | Commit | Conformance cases | Match the org |", "| --- | --- | --- | --- |"];
  for (const h of [...history].reverse()) {
    const conf = h.conformance?.pass != null ? `${n(h.conformance.pass)} (${pct(h.conformance.pass, h.conformance.cases)}%)` : "";
    rows.push(`| ${h.at.replace("T", " ")} | ${h.commit ? `\`${h.commit}\`` : ""} | ${h.conformance?.cases ? n(h.conformance.cases) : ""} | ${conf} |`);
  }
  return rows.join("\n");
}

function areaTable() {
  const rows = ["| Area | Cases | Match | Not built | Differ |", "| --- | --- | --- | --- | --- |"];
  for (const [area, a] of Object.entries(areaCounts(check))) {
    rows.push(`| \`${area}\` | ${a.cases} | ${a.cases - a.fail - a.notImplemented} | ${a.notImplemented || ""} | ${a.fail || ""} |`);
  }
  return rows.join("\n");
}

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
  summary: summaryTable(),
  suites: suiteTable(),
  history: historyTable(),
  areas: areaTable(),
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
// The `napex conformance check` example output in a doc: the summary line after the command.
const checkExample = /(\$ napex conformance check\n(?:.*\n){0,3}? )[\d,]+ pass · [\d,]+ fail · [\d,]+ not implemented/;
let readme = readFileSync(readmePath, "utf8");
readme = fill(readme, "summary", generated.summary);
readme = readme.replace(/<img alt="Conformance:[^>]*>/, badge("conformance", `${c.pass} / ${c.cases}`, `Conformance: ${c.pass} of ${c.cases} cases`));
readme = readme.replace(checkExample, `$1${checkLine}`);
writeFileSync(readmePath, readme);

const conformanceDoc = readFileSync(conformanceDocPath, "utf8").replace(checkExample, `$1${checkLine}`);
writeFileSync(conformanceDocPath, conformanceDoc);

console.log(`conformance  ${checkLine}`);
console.log(`wrote docs/coverage-history.json, docs/coverage.md, README.md`);
