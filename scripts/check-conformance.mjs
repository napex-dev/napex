// Runs the conformance cases and fails when one differs from packages/conformance/known-gaps.json: it lists each case that is not a match, and how.
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { rootOf } from "./repo-root.mjs";

const LIST = "packages/conformance/known-gaps.json";
const root = rootOf(process.argv);
const known = JSON.parse(readFileSync(join(root, LIST), "utf8"));

const run = spawnSync(
  process.execPath,
  ["--stack-size=4000", "--disable-warning=ExperimentalWarning", "--import", "./packages/cli/src/preload.mjs", "packages/cli/src/main.ts", "conformance", "check", "--json"],
  { cwd: root, encoding: "utf8", maxBuffer: 64 * 1024 * 1024, stdio: ["ignore", "pipe", "inherit"] },
);

let report;
try {
  report = JSON.parse(run.stdout);
} catch {
  console.error(`check-conformance: the conformance run printed no report\n${run.stdout}`);
  process.exit(1);
}

const statusOf = (f) => (f.feature ? `${f.status}: ${f.feature}` : f.diff?.[0]?.startsWith("crashed:") ? "crashed" : f.status);
const now = Object.fromEntries(report.failures.map((f) => [f.id, statusOf(f)]));
const worse = report.failures.filter((f) => known[f.id] !== statusOf(f));
const passing = Object.keys(known).filter((id) => !(id in now));

for (const f of worse) {
  const listed = known[f.id] ? `listed in ${LIST} as "${known[f.id]}"` : `not in ${LIST}`;
  console.error(`check-conformance: ${f.id} is "${statusOf(f)}", ${listed}\n    ${(f.diff?.[0] ?? "").slice(0, 200)}`);
}
for (const id of passing) console.error(`check-conformance: ${id} now passes or is gone: remove it from ${LIST}`);
if (worse.length) console.error("\nRun `npm run napex -- conformance check <case> --verbose` to see the difference.");
process.exitCode = worse.length || passing.length ? 1 : 0;
