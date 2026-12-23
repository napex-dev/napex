// Runs the conformance cases and fails on a case that is not a match and not listed in packages/conformance/known-gaps.json.
// The list is the backlog: a case leaves it when its feature is built. A case that passes but is still listed is reported, not failed.
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";

const known = new Set(JSON.parse(readFileSync("packages/conformance/known-gaps.json", "utf8")));

const run = spawnSync(
  process.execPath,
  ["--stack-size=4000", "--import", "./packages/cli/src/preload.mjs", "packages/cli/src/main.ts", "conformance", "check", "--json"],
  { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 },
);

let report;
try {
  report = JSON.parse(run.stdout);
} catch {
  console.error(`check-conformance: the conformance run printed no report\n${run.stderr || run.stdout}`);
  process.exit(1);
}

const failing = new Set(report.failures.map((f) => f.id));
const regressions = report.failures.filter((f) => !known.has(f.id));
const fixed = [...known].filter((id) => !failing.has(id));

for (const id of fixed) console.log(`check-conformance: ${id} now passes: remove it from packages/conformance/known-gaps.json`);

if (regressions.length) {
  console.error(`check-conformance: ${regressions.length} case(s) not matching the recording, and not in known-gaps.json:\n`);
  for (const f of regressions) console.error(`  ${f.status} ${f.id}\n    ${(f.feature ?? f.diff?.[0] ?? "").slice(0, 200)}`);
  console.error("\nRun `npm run napex -- conformance check <case> --verbose` to see the difference.");
  process.exit(1);
}
