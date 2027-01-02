// Refuses a document that names a path of this repo that is not there. `npm run check:paths`.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, posix } from "node:path";
import { rootOf } from "./repo-root.mjs";

const NOT_OURS = ["packages/conformance/cases/", "packages/formula/", "packages/lightning/preview/src/recipes/", "packages/lightning/preview/ui/components/ui/"];
const CODE = /[^./]\.(ts|tsx|mjs|cjs)$/;
const FILE = /\.(ts|tsx|mjs|cjs|js|json|md|apex|cls|ya?ml)$/;
const TOP = /^(packages|scripts|docs|website|bin|examples|\.github)\//;
const PATTERN = /[*<>{}$~…\s]|NNN|^@|^[a-z]+:/;

const root = rootOf(process.argv);
const tracked = execFileSync("git", ["ls-files"], { cwd: root, encoding: "utf8", maxBuffer: 1 << 26 }).split("\n").filter((file) => file && existsSync(join(root, file)));
const known = new Set(tracked);
for (const file of tracked) for (let folder = dirname(file); folder !== "."; folder = dirname(folder)) known.add(folder);
const endings = new Set();
for (const path of known) {
  const parts = path.split("/");
  for (let i = 0; i < parts.length; i++) endings.add(parts.slice(i).join("/"));
}

function there(doc, path, link) {
  if (known.has(posix.join(posix.dirname(doc), path))) return true;
  if (link) return false;
  if (existsSync(join(root, path))) return true;
  return !path.startsWith(".") && endings.has(path);
}

function namesOfPath(path) {
  if (PATTERN.test(path)) return false;
  if (TOP.test(path)) return true;
  if (CODE.test(path)) return true;
  return path.includes("/") && FILE.test(path) && known.has(path.split("/")[0]);
}

const missing = [];
for (const doc of tracked.filter((file) => file.endsWith(".md") && !NOT_OURS.some((dir) => file.startsWith(dir)))) {
  for (const [index, line] of readFileSync(join(root, doc), "utf8").split("\n").entries()) {
    const spans = [...line.matchAll(/`([^`]+)`/g)].map(([, text]) => ({ text, link: false }));
    const links = [...line.replace(/`[^`]*`/g, "").matchAll(/\]\(([^)\s]+)\)/g)].map(([, text]) => ({ text, link: true }));
    for (const { text, link } of [...spans, ...links]) {
      const path = text.replace(/#.*$/, "").replace(/(:\d+)+$/, "").replace(/\/$/, "");
      const named = link ? path && !PATTERN.test(path) && !path.startsWith("/") : namesOfPath(path);
      if (named && !there(doc, path, link)) missing.push(`${doc}:${index + 1}  ${text}`);
    }
  }
}

if (missing.length) {
  console.error("check-paths: a document names a path that is not there. Name where it is now, or delete what speaks of it:\n");
  for (const problem of missing) console.error(`  ${problem}`);
  process.exit(1);
}
