// Runs the checks of the pre-commit hook side by side: typecheck and every check:* script but conformance.
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { rootOf } from "./repo-root.mjs";

const SLOW = ["check:conformance"];

const root = rootOf(process.argv);
const { scripts } = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const checks = Object.keys(scripts).filter((name) => name === "typecheck" || (name.startsWith("check:") && !SLOW.includes(name)));

const run = (name) =>
  new Promise((done) => {
    const child = spawn("npm", ["run", "--silent", name], { cwd: root, shell: process.platform === "win32" });
    let output = "";
    child.stdout.on("data", (chunk) => (output += chunk));
    child.stderr.on("data", (chunk) => (output += chunk));
    child.on("close", (status) => done({ name, status, output }));
  });

for (const { name, status, output } of await Promise.all(checks.map(run))) {
  if (status === 0) continue;
  console.error(`npm run ${name} failed:\n${output}`);
  process.exitCode = 1;
}
