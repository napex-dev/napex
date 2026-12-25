// Says whether a change altered a result or made Napex slower than another checkout, running the two in turn: `npm run yardstick -- <folder of the NebulaLogger and npsp clones> --against <checkout> [--root <checkout>]`; exit 1 for a lost result (a pass, or a class that ran) or a time over its limit, 2 when it cannot judge.
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { rootOf } from "./repo-root.mjs";

const PROJECTS = ["NebulaLogger", "npsp"];
const SAMPLES = { cold: 2, warm: 5, script: 9 };
const LIMITS = { cold: 1.1, warm: 1.05, script: 1.05 };

const argv = process.argv.slice(2);
const root = rootOf(argv);
const named = argv.includes("--against") ? argv[argv.indexOf("--against") + 1] : undefined;
const folder = argv.find((a, i) => !a.startsWith("--") && !["--root", "--against"].includes(argv[i - 1]));

function cannotJudge(message) {
  console.error(`yardstick: ${message}`);
  process.exit(2);
}
if (!folder || !named) cannotJudge(`usage: npm run yardstick -- <folder that holds the ${PROJECTS.join(" and ")} clones> --against <checkout>`);
const checkouts = { against: resolve(named), now: resolve(root) };
for (const checkout of Object.values(checkouts)) if (!existsSync(join(checkout, "bin/napex"))) cannotJudge(`no bin/napex in ${checkout}`);
const clones = Object.fromEntries(PROJECTS.map((name) => [name, resolve(folder, name)]));
for (const [name, cwd] of Object.entries(clones)) if (!existsSync(join(cwd, "sfdx-project.json"))) cannotJudge(`no ${name} clone at ${cwd}`);

const temporary = mkdtempSync(join(tmpdir(), "napex-yardstick-"));
process.on("exit", () => rmSync(temporary, { recursive: true, force: true }));
const script = join(temporary, "one-line.apex");
writeFileSync(script, "System.debug(1);\n");
let caches = 0;
const newCache = () => join(temporary, `cache-${++caches}`);

function napex(side, args, cwd, cache) {
  const start = performance.now();
  const run = spawnSync(join(checkouts[side], "bin/napex"), args, { cwd, encoding: "utf8", maxBuffer: 1 << 28, env: { ...process.env, NAPEX_NO_RC: "1", ...(cache && { NAPEX_CACHE_DIR: cache }) } });
  return { ms: performance.now() - start, ...run };
}

function report(run, what) {
  try {
    return JSON.parse(run.stdout);
  } catch (error) {
    throw new Error(`${what} printed no report: ${error.message}\n${run.stdout}${run.stderr}`);
  }
}

const ran = ({ status, methods }) => status !== "compile-error" && status !== "crash" && !(status === "not-implemented" && !methods.length);

function resultsOf(side, name, { classes }) {
  const portable = (text) => text.replaceAll(clones[name], "<project>").replaceAll(checkouts[side], "<napex>");
  const line = (status, detail) => (detail ? `${status}: ${portable(detail)}` : status);
  return Object.fromEntries(
    classes.flatMap((c) => [
      [c.className, { runs: ran(c), line: line(c.status, c.compileProblem ?? c.error?.message) }],
      ...c.methods.map((m) => [`${c.className}.${m.name}`, { passes: m.outcome === "Pass", line: line(m.outcome, m.notImplemented ?? m.message) }]),
    ]),
  );
}

const passedInText = (side) => [...napex(side, ["conformance", "check"], checkouts[side]).stdout.matchAll(/^\s*✓ (\S+\.(?:apex|cls|json))/gm)].map((m) => m[1]);

function casesOf(side) {
  const { passed = passedInText(side), failures } = report(napex(side, ["conformance", "check", "--json"], checkouts[side]), `napex conformance check in ${checkouts[side]}`);
  return Object.fromEntries([...passed.map((id) => [id, { passes: true, line: "pass" }]), ...failures.map((f) => [f.id, { line: f.feature ? `${f.status}: ${f.feature}` : f.status }])]);
}

const changes = new Map();
const tallies = [];
function compare(group, before, samples) {
  const passes = (results) => Object.values(results).filter((r) => r.passes).length;
  const found = { LOST: new Set(), gained: new Set() };
  for (const now of samples) {
    for (const key of [...new Set([...Object.keys(before), ...Object.keys(now)])].sort()) {
      const [was, is] = [before[key], now[key]];
      if (was?.line === is?.line) continue;
      const kind = (was?.passes && !is?.passes) || (was?.runs && !is?.runs) ? "LOST" : is?.passes && !was?.passes ? "gained" : "changed";
      found[kind]?.add(key);
      const [from, to] = [was, is].map((r) => r?.line.split("\n")[0] ?? "(none)");
      changes.set(`${kind.padEnd(7)} ${group} ${key}: ${from} -> ${to}`, kind);
    }
  }
  tallies.push(`${group}: passes ${passes(before)} -> ${passes(samples[0])}, lost ${found.LOST.size}, gained ${found.gained.size}`);
}

const cases = { against: casesOf("against"), now: casesOf("now") };

const results = { against: {}, now: {} };
const warmCache = { against: {}, now: {} };

function sample(key, side) {
  const [name, kind] = key.split(" ");
  if (name === "script") {
    if (!warmCache[side].script) napex(side, ["run", script], clones[PROJECTS[0]], (warmCache[side].script = newCache()));
    const run = napex(side, ["run", script], clones[PROJECTS[0]], warmCache[side].script);
    if (run.status !== 0) throw new Error(`napex run of one line failed in ${checkouts[side]}\n${run.stdout}${run.stderr}`);
    return run.ms;
  }
  if (kind === "cold") warmCache[side][name] = newCache();
  const run = napex(side, ["test", "--all", "--json"], clones[name], warmCache[side][name]);
  (results[side][name] ??= []).push(resultsOf(side, name, report(run, `napex test --all in ${name}`)));
  return run.ms;
}

const measures = [...PROJECTS.flatMap((name) => [`${name} cold`, `${name} warm`]), "script"];
const times = Object.fromEntries(measures.map((key) => [key, { against: [], now: [] }]));
const samplesOf = (key) => SAMPLES[key.split(" ").at(-1)];

function measure(keys, rounds) {
  for (let i = 0; keys.some((key) => times[key].now.length < rounds(key)); i += 1) {
    for (const key of keys.filter((k) => times[k].now.length < rounds(k))) {
      for (const side of i % 2 ? ["now", "against"] : ["against", "now"]) times[key][side].push(sample(key, side));
    }
  }
}
measure(measures, samplesOf);

const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b);
  const half = sorted.length >> 1;
  return sorted.length % 2 ? sorted[half] : (sorted[half - 1] + sorted[half]) / 2;
};
const ratio = (key) => median(times[key].now) / median(times[key].against);
const over = () => measures.filter((key) => ratio(key) > LIMITS[key.split(" ").at(-1)]);
if (over().length) measure(over(), (key) => samplesOf(key) * 2);

compare("cases", cases.against, [cases.now]);
for (const name of PROJECTS) compare(name, results.against[name][0], results.now[name]);
const order = ["changed", "gained", "LOST"];
for (const [line] of [...changes].sort(([, a], [, b]) => order.indexOf(a) - order.indexOf(b))) console.log(line);
for (const tally of tallies) console.log(tally);
const lost = [...changes.values()].filter((kind) => kind === "LOST").length;
console.log(lost ? `FAILED: ${lost} results lost` : "No result lost. Changed and gained results do not fail.");

const seconds = (ms) => `${(ms / 1000).toFixed(2)} s`;
const percent = (r) => `${r < 1 ? "-" : "+"}${Math.abs((r - 1) * 100).toFixed(1)}%`;
const failed = over();
for (const key of measures) {
  const { against, now } = times[key];
  const rounds = now.map((ms, i) => ms / against[i]);
  const slower = rounds.filter((r) => r > 1).length;
  const sure = `${percent(ratio(key))} (rounds ${percent(Math.min(...rounds))} to ${percent(Math.max(...rounds))}, slower in ${slower} of ${rounds.length})`;
  console.log(`${key.padEnd(20)} ${seconds(median(now))}  against ${seconds(median(against))}  ${sure}  limit ${percent(LIMITS[key.split(" ").at(-1)])}  ${failed.includes(key) ? "OVER THE LIMIT" : "ok"}`);
}
console.log("A difference is sure when every round falls on the same side; rounds on both sides of zero are noise.");
process.exitCode = lost || failed.length ? 1 : 0;
