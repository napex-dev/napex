// Times `napex test --all` on real projects, for the Benchmarks page of the website: `npm run benchmark -- <folder>`.
// Every subfolder is a git clone of a project, with a .napexrc when it needs one. NPSP and EDA do: `--source` lines for the packages they build on and for the record types under their unpackaged/pre. A first run has an empty cache; the others are the median of three.
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { cpus, totalmem } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const folder = process.argv[2] && resolve(process.argv[2]);
if (!folder) {
  console.error("usage: npm run benchmark -- <folder of project clones>");
  process.exit(2);
}
const napex = join(root, "bin/napex");

function run(cwd) {
  const start = performance.now();
  const { stdout } = spawnSync(napex, ["test", "--all"], { cwd, encoding: "utf8", maxBuffer: 1 << 28 });
  const ms = Math.round(performance.now() - start);
  const counts = stdout.match(/^ methods: (\d+) pass · (\d+) fail · (\d+) not implemented/m);
  if (!counts) throw new Error(`${cwd}: napex test printed no summary\n${stdout.slice(-500)}`);
  return { ms, pass: +counts[1], fail: +counts[2], gaps: +counts[3] };
}

const projects = readdirSync(folder).filter((name) => existsSync(join(folder, name, "sfdx-project.json"))).map((name) => {
  const cwd = join(folder, name);
  const git = (...args) => execFileSync("git", args, { cwd, encoding: "utf8" }).trim();
  spawnSync(napex, ["cache", "clear"], { cwd });
  const first = run(cwd);
  const again = [run(cwd), run(cwd), run(cwd)].sort((a, b) => a.ms - b.ms)[1];
  const result = { name, url: git("remote", "get-url", "origin").replace(/\.git$/, ""), commit: git("rev-parse", "HEAD").slice(0, 7), first: first.ms, ...again };
  console.log(name, JSON.stringify(result));
  return result;
});
const { version } = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const machine = { cpu: cpus()[0].model, cores: cpus().length, memory: Math.round(totalmem() / 2 ** 30), node: process.version };
writeFileSync(join(root, "website/src/data/benchmarks.json"), `${JSON.stringify({ date: new Date().toISOString().slice(0, 10), version, machine, projects: projects.sort((a, b) => b.pass - a.pass) }, null, 2)}\n`);
