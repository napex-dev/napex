// Stops a push that would publish the history of the archived private repository: git gives the pushed refs on stdin.
import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";

const LAST_COPIED_RELEASE = "740efd98";
const MOVED = "2026-12-28T13:00:00Z";
const DELETED = /^0+$/;

const known = spawnSync("git", ["cat-file", "-e", `${LAST_COPIED_RELEASE}^{commit}`], { stdio: "ignore" }).status === 0;
const published = known ? ["--not", LAST_COPIED_RELEASE] : [];
const refs = readFileSync(0, "utf8").split("\n").filter(Boolean).map((line) => line.split(" "));

for (const [name, commit] of refs) {
  if (DELETED.test(commit)) continue;
  const count = Number(execFileSync("git", ["rev-list", "--count", `--before=${MOVED}`, commit, ...published], { encoding: "utf8" }));
  if (!count) continue;
  console.error(`${name} holds ${count} commits from before Napex moved to this repository, and pushing it would publish them. Put the work on a new branch from main as new commits.`);
  process.exitCode = 1;
}
