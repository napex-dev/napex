// The ticket command: the brief of an issue, and the cases of the change in this worktree recorded, compared and checked, each as one short report.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { rootOf } from "./repo-root.mjs";

const USAGE = `npm run -s ticket -- <command>
  start <issue>     claims the issue, installs this worktree and prints the brief
  brief <issue>     the issue, its recipe, the files it names and the cases that already ask about it
  cases             the cases this worktree adds or changes
  record [flags]    records those cases in one run, then prints red; flags go to conformance record
  red               where Napex differs from the recordings of those cases
  green             red is empty, the tests of the changed code pass and so does the typecheck
  ci                follows the pull request of this branch to the end of its checks`;

const REPO = "napex-dev/napex";
const BOARD = { owner: "napex-dev", number: "1", project: "PVT_kwDOFjgnL84BxHXD", field: "PVTSSF_lADOFjgnL84BxHXDzhvA3rQ", inProgress: "47fc9ee4" };
const CASES = "packages/conformance/cases/";
const RECIPES = {
  "area:flow": ["flow.md", "scratch-org.md"],
  "area:dml": ["save.md", "scratch-org.md"],
  "area:language": ["language.md"],
  "area:apis": ["native-class.md"],
  "area:values": ["native-class.md"],
  "area:preview": ["ui-api-cases.md", "browser-probe.md"],
};
const CASE_FILE = /(\.apex|\.compile\.cls|\.uiapi\.json|\/Tst_\w+\.cls)$/;
const RECORDING = /\.(expected|coverage)\.json$/;
const DIFF_LINES = 6;
const LINE_WIDTH = 220;
const TAIL = 60;
const CHECK_WAITS = 18;

const root = rootOf([]);
const argv = process.argv.slice(2);

function refuse(message) {
  console.error(`ticket: ${message}`);
  process.exit(2);
}

function run(command, args, options = {}) {
  const done = spawnSync(command, args, { cwd: root, encoding: "utf8", maxBuffer: 256 * 1024 * 1024, env: { ...process.env, NO_COLOR: "1", FORCE_COLOR: "0" }, ...options });
  return { ok: done.status === 0, out: `${done.stdout ?? ""}${done.stderr ?? ""}` };
}

const lines = (text) => text.split("\n").filter((line) => line.trim());
const git = (...args) => lines(run("git", args).out);
const short = (text) => (text.length > LINE_WIDTH ? `${text.slice(0, LINE_WIDTH)}…` : text);
const tail = (text) => lines(text).slice(-TAIL).map(short).join("\n");
const plain = (text) => text.replace(/\u001b\[[0-9;]*m/g, "");

function logFile(name) {
  const branch = git("rev-parse", "--abbrev-ref", "HEAD")[0] ?? "detached";
  const folder = join(process.env.NAPEX_CACHE_DIR ?? join(homedir(), ".cache", "napex"), "tickets", branch.replaceAll("/", "-"));
  mkdirSync(folder, { recursive: true });
  return join(folder, name);
}

const base = () => git("merge-base", "HEAD", "origin/main")[0] ?? "origin/main";

const recordingOf = (file) => {
  const stem = file.replace(/(\.apex|\.compile\.cls|\.uiapi\.json|\.cls)$/, "");
  return [`${stem}.expected.json`, `${stem}.coverage.json`].find((path) => existsSync(join(root, path))) ?? `${stem}.expected.json`;
};

function caseOfRecording(file) {
  const stem = file.replace(RECORDING, "");
  return [".apex", ".compile.cls", ".uiapi.json", ".cls"].map((suffix) => `${stem}${suffix}`).find((path) => existsSync(join(root, path)));
}

function changedCases() {
  const changed = [...git("diff", "--name-only", base()), ...git("ls-files", "--others", "--exclude-standard")];
  const found = changed.filter((file) => file.startsWith(CASES) && !file.includes("/classes/")).map((file) => (RECORDING.test(file) ? caseOfRecording(file) : file));
  return [...new Set(found)].filter((file) => file && CASE_FILE.test(file) && existsSync(join(root, file))).sort();
}

const idOf = (file) => file.slice(CASES.length);

function wantedCases() {
  const cases = changedCases();
  if (!cases.length) refuse("this worktree adds or changes no case: write one with `npm run -s napex -- conformance new <area> <slug>`");
  return cases;
}

function issueOf(number) {
  if (!/^\d+$/.test(number ?? "")) refuse(`an issue number is needed\n${USAGE}`);
  const { ok, out } = run("gh", ["issue", "view", number, "-R", REPO, "--json", "number,title,body,labels,milestone,state"]);
  if (!ok) refuse(`gh could not read issue ${number}: ${out.trim()}`);
  return JSON.parse(out);
}

const namedFiles = (body) => [...new Set([...body.matchAll(/`((?:packages|docs|scripts|website)\/[\w./-]+)`/g)].map((m) => m[1]))];

const namedTerms = (body) => [...new Set([...body.matchAll(/`([^`\n]+)`/g)].map((m) => m[1]))].filter((term) => term.length >= 4 && !term.includes("/") && !term.includes(" "));

function casesAsking(terms) {
  const hits = new Map();
  for (const term of terms) {
    for (const file of git("grep", "-l", "-F", "-e", term, "--", CASES, ":!*.json")) hits.set(file, [...(hits.get(file) ?? []), term]);
  }
  return [...hits].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0])).slice(0, 8);
}

function designNotes(files) {
  const sources = files.filter((file) => file.startsWith("packages/"));
  if (!sources.length) return [];
  return git("grep", "-n", "-F", ...sources.flatMap((file) => ["-e", file]), "--", "docs/explanation/design", "docs/agents/adr").slice(0, 8).map(short);
}

function flowQuestions(number) {
  const { ok, out } = run("npm", ["run", "-s", "flow-hunt", "--", "compare", number]);
  return ok ? out.trim() : `None yet. Write them by docs/agents/recipes/flow.md, "Ask in bulk".`;
}

function brief(number) {
  const issue = issueOf(number);
  const labels = issue.labels.map((label) => label.name);
  const recipes = ["cases.md", ...new Set(labels.flatMap((label) => RECIPES[label] ?? []))];
  const files = namedFiles(issue.body);
  const out = [`# ${issue.number} ${issue.title}`, `${labels.join(" · ")}${issue.milestone ? ` · ${issue.milestone.title}` : ""}${issue.state === "OPEN" ? "" : ` · ${issue.state}`}`, "", issue.body.trim(), "", "## Recipes to read", "docs/agents/recipes.md, then:"];
  for (const recipe of recipes) out.push(`- docs/agents/recipes/${recipe}`);
  out.push("", "## Files the issue names");
  for (const file of files) out.push(existsSync(join(root, file)) ? `- ${file} (${statSync(join(root, file)).isDirectory() ? "folder" : `${lines(readFileSync(join(root, file), "utf8")).length} lines`})` : `- ${file} (not in this checkout)`);
  if (!files.length) out.push("- none: find the place with `git grep -n \"<word>\" -- packages ':!packages/conformance'`");
  const notes = designNotes(files);
  if (notes.length) out.push("", "## Design notes that name them", ...notes.map((note) => `- ${note}`));
  const asking = casesAsking(namedTerms(issue.body));
  if (asking.length) out.push("", "## Cases that already ask about it", ...asking.map(([file, terms]) => `- ${file} (${terms.join(", ")})`));
  if (labels.includes("area:flow")) out.push("", "## Flow questions already asked", flowQuestions(number));
  console.log(out.join("\n"));
}

function claim(number) {
  const steps = [
    ["issue", "edit", number, "-R", REPO, "--add-assignee", "@me"],
    ["project", "item-add", BOARD.number, "--owner", BOARD.owner, "--url", `https://github.com/${REPO}/issues/${number}`, "--format", "json", "--jq", ".id"],
  ];
  const [assigned, added] = steps.map((args) => run("gh", args));
  const item = added.out.trim();
  const moved = added.ok && run("gh", ["project", "item-edit", "--id", item, "--project-id", BOARD.project, "--field-id", BOARD.field, "--single-select-option-id", BOARD.inProgress]).ok;
  return assigned.ok && moved ? `claimed: issue ${number} is assigned and In Progress` : `NOT claimed: ${[assigned, added].filter((step) => !step.ok).map((step) => step.out.trim()).join("; ") || "the board did not take the status"}`;
}

function start(number) {
  issueOf(number);
  const installed = run("npm", ["ci", "--ignore-scripts", "--prefer-offline"]);
  if (!installed.ok) refuse(`npm ci failed:\n${tail(installed.out)}`);
  const hooks = run("npx", ["husky"]);
  console.log([claim(number), hooks.ok ? "installed: packages linked to this worktree, git hooks on" : `git hooks NOT on: ${hooks.out.trim()}`, ""].join("\n"));
  brief(number);
}

function red(cases) {
  const { out } = run("npm", ["run", "-s", "napex", "--", "conformance", "check", ...cases.map(idOf), "--json"]);
  if (!out.includes('"failures"')) {
    console.log(`the check gave no report:\n${tail(out)}`);
    return { red: cases.length, passed: [] };
  }
  const report = JSON.parse(out.slice(out.indexOf("{")));
  for (const failure of report.failures) {
    console.log(`✗ ${failure.id}  ${failure.status}`);
    const detail = failure.status === "unrecorded" ? ["no recording: run `npm run -s ticket -- record`"] : (failure.diff ?? [failure.feature ?? "no detail"]);
    for (const line of detail.slice(0, DIFF_LINES)) console.log(`    ${short(line)}`);
    if (detail.length > DIFF_LINES) console.log(`    … ${detail.length - DIFF_LINES} more: npm run -s napex -- conformance check ${failure.id}`);
  }
  console.log(`${report.failures.length} red, ${report.passed.length} match, of ${cases.length} cases`);
  return { red: report.failures.length, passed: report.passed };
}

function record(flags) {
  const cases = wantedCases();
  const began = Date.now();
  const log = logFile("record.log");
  const { out } = run("npm", ["run", "-s", "napex", "--", "conformance", "record", ...cases.map(idOf), ...flags]);
  writeFileSync(log, plain(out));
  const said = lines(plain(out));
  for (const file of cases) {
    const recording = join(root, recordingOf(file));
    const fresh = existsSync(recording) && statSync(recording).mtimeMs >= began - 1000;
    const recorded = fresh ? JSON.parse(readFileSync(recording, "utf8")) : undefined;
    if (!fresh) console.log(`✗ ${idOf(file)}  NOT recorded: ${short(said.filter((line) => line.includes(idOf(file))).join(" | ") || tail(out).split("\n").pop() || "no output")}`);
    else if (recorded.compiled === false) console.log(`✗ ${idOf(file)}  recorded, but it did not compile in the org: ${short(String(recorded.compileProblem))}`);
    else console.log(`● ${idOf(file)}  recorded`);
  }
  console.log(`full output: ${log}\n`);
  red(cases);
}

function green() {
  const cases = changedCases();
  const problems = [];
  if (cases.length) {
    const checked = red(cases);
    if (checked.red) problems.push(`${checked.red} cases red`);
    const gaps = JSON.parse(readFileSync(join(root, "packages/conformance/known-gaps.json"), "utf8"));
    const listed = checked.passed.filter((id) => id in gaps);
    if (listed.length) problems.push(`take off packages/conformance/known-gaps.json: ${listed.join(", ")}`);
  }
  const typecheck = run("npm", ["run", "-s", "typecheck"]);
  if (!typecheck.ok) (problems.push("typecheck fails"), console.log(tail(typecheck.out)));
  const tests = run("npx", ["vitest", "run", "--changed", base(), "--passWithNoTests", "--reporter=dot"]);
  if (!tests.ok) (problems.push("tests of the changed code fail"), console.log(tail(tests.out)));
  console.log(problems.length ? `NOT green: ${problems.join("; ")}` : `green: ${cases.length} cases match, the typecheck and the tests of the changed code pass`);
  process.exitCode = problems.length ? 1 : 0;
}

function ci() {
  const watch = () => run("gh", ["pr", "checks", "--watch", "--interval", "20"]);
  let watched = watch();
  for (let waits = 0; waits < CHECK_WAITS && watched.out.includes("no checks reported"); waits++) {
    run("sleep", ["10"]);
    watched = watch();
  }
  if (watched.ok) return console.log("CI passed");
  const branch = git("rev-parse", "--abbrev-ref", "HEAD")[0];
  const failed = JSON.parse(run("gh", ["run", "list", "--branch", branch, "--limit", "10", "--json", "databaseId,conclusion"]).out || "[]").find((one) => one.conclusion === "failure");
  console.log(`CI failed:\n${tail(watched.out)}`);
  if (failed) console.log(tail(run("gh", ["run", "view", String(failed.databaseId), "--log-failed"]).out));
  process.exitCode = 1;
}

const commands = {
  start: () => start(argv[1]),
  brief: () => brief(argv[1]),
  cases: () => console.log(changedCases().join("\n") || "none"),
  record: () => record(argv.slice(1)),
  red: () => red(wantedCases()),
  green,
  ci,
};

(commands[argv[0]] ?? (() => refuse(`unknown command\n${USAGE}`)))();
