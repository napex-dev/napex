// Builds and packs `@napex/cli`, the one package Napex is published as (docs/explanation/design/distribution.md): `npm run build:package`.
// The CLI and every workspace package it depends on are copied in the layout of the repo, so code finds the files next
// to it as it does in a clone. Their TypeScript becomes JavaScript by erasing the types, as Node does when it runs a clone.
// The tarball's path is the last line printed.

import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, rmSync, statSync, writeFileSync } from "node:fs";
import { builtinModules, stripTypeScriptTypes } from "node:module";
import { dirname, isAbsolute, join, posix, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { init, parse } from "es-module-lexer";
import { buildInterface } from "../packages/preview/src/interface.ts";

/** The published package has the name of the workspace package it is built from. */
const NAME = "@napex/cli";
const ENTRY = NAME;
/** The maintainer's packages, which the package does not hold; the CLI leaves their commands out when they are missing. */
const LEFT_OUT = new Set(["@napex/conformance"]);
/** Files of the CLI that only serve those commands. */
const LEFT_OUT_FILES = new Set(["packages/cli/src/commands/conformance.ts"]);
/** What a package needs at run time besides src/. A folder named here is copied as it is. */
const DATA = {
  cli: ["bin"],
  formula: ["LICENSE", "VENDORED.md"],
  mirror: ["standard"],
  preview: ["dist"],
  project: ["default-rules"],
};

const root = fileURLToPath(new URL("..", import.meta.url));
const { values } = parseArgs({ options: { out: { type: "string", default: join(root, "dist") } } });
const out = resolve(values.out);
const stage = join(out, "package");
/** What npm calls the tarball: the name without `@`, its `/` as `-`. */
const TARBALL = "napex-cli-";
/** Stands in an --out folder this script made, so that a later build may replace it. */
const MARKER = ".napex-build";

const readJson = (path) => JSON.parse(readFileSync(path, "utf8"));
const writeText = (path, text) => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
};
const folderOf = (name) => `packages/${name.slice("@napex/".length)}`;

const sorted = (dependencies) => Object.fromEntries(Object.entries(dependencies).sort(([a], [b]) => a.localeCompare(b)));

/** The workspace packages the CLI needs, itself first, and the third-party dependencies they declare. */
function dependencyTree() {
  const workspaces = [ENTRY];
  const required = {};
  const optional = {};
  for (const name of workspaces) {
    const { dependencies = {}, optionalDependencies = {} } = readJson(join(root, folderOf(name), "package.json"));
    for (const [dep, range] of Object.entries(dependencies)) {
      if (!dep.startsWith("@napex/")) required[dep] = range;
      else if (!LEFT_OUT.has(dep) && !workspaces.includes(dep)) workspaces.push(dep);
    }
    Object.assign(optional, optionalDependencies);
  }
  // What one package needs and another can do without is needed.
  for (const dep of Object.keys(required)) delete optional[dep];
  return { workspaces, required: sorted(required), optional: sorted(optional) };
}

/** Why --out, which is deleted before the build, is not this script's to delete; undefined when it is. */
function refusalOfOut() {
  if (!existsSync(out)) return undefined;
  const folder = realpathSync(out);
  if (!statSync(folder).isDirectory()) return "is not a folder";
  const toRepo = relative(folder, realpathSync(root));
  if (!isAbsolute(toRepo) && toRepo.split(sep)[0] !== "..") return "holds the repository";
  const entries = readdirSync(folder).filter((entry) => entry !== ".DS_Store");
  if (!entries.length) return undefined;
  const manifest = join(folder, "package", "package.json");
  const built = entries.includes(MARKER) || (existsSync(manifest) && readJson(manifest).name === NAME);
  const only = entries.every((entry) => entry === MARKER || entry === "package" || (entry.startsWith(TARBALL) && entry.endsWith(".tgz")));
  return built && only ? undefined : "is not empty and is not an earlier build";
}

const refusal = refusalOfOut();
if (refusal) {
  console.error(`build-package: ${out} ${refusal}, and --out is deleted before the build. Name an empty folder, or one of an earlier build.`);
  process.exit(1);
}

const { workspaces, required, optional } = dependencyTree();
const thirdParty = { ...required, ...optional };

/** The package an import specifier names: `a`, or `@scope/a`. */
const packageNameOf = (specifier) => specifier.split("/").slice(0, specifier.startsWith("@") ? 2 : 1).join("/");

/** What a specifier of the file at `path` (from the root) becomes in the package. */
function specifierIn(path, specifier) {
  if (specifier.startsWith(".")) return specifier.replace(/\.ts$/, ".js");
  if (workspaces.includes(specifier)) {
    const target = posix.relative(posix.dirname(path), `${folderOf(specifier)}/src/index.js`);
    return target.startsWith(".") ? target : `./${target}`;
  }
  const name = packageNameOf(specifier);
  if (specifier.startsWith("node:") || builtinModules.includes(name) || name in thirdParty) return specifier;
  throw new Error(`${path} imports ${specifier}, which the package does not hold and does not depend on`);
}

/** The JavaScript of a source file: its types erased, and its imports pointing at the files of the package. */
function compile(path) {
  const code = stripTypeScriptTypes(readFileSync(join(root, path), "utf8"));
  const [imports] = parse(code);
  let result = "";
  let done = 0;
  for (const { n, s, e, d } of imports) {
    // `import.meta`, and an `import()` of a specifier worked out at run time, have no name.
    if (n === undefined) continue;
    const quoted = d > -1;
    result += code.slice(done, quoted ? s + 1 : s) + specifierIn(path, n);
    done = quoted ? e - 1 : e;
  }
  return result + code.slice(done);
}

function copySources(folder) {
  for (const entry of readdirSync(join(root, folder), { withFileTypes: true })) {
    const path = `${folder}/${entry.name}`;
    if (entry.isDirectory()) {
      if (entry.name !== "__tests__") copySources(path);
    } else if (LEFT_OUT_FILES.has(path) || entry.name.endsWith(".test.ts")) continue;
    else if (entry.name.endsWith(".ts")) writeText(join(stage, path.replace(/\.ts$/, ".js")), compile(path));
    else cpSync(join(root, path), join(stage, path));
  }
}

await init;
await buildInterface();
rmSync(out, { recursive: true, force: true });
writeText(join(out, MARKER), "");
for (const name of workspaces) {
  const folder = folderOf(name);
  mkdirSync(join(stage, folder, "src"), { recursive: true });
  cpSync(join(root, folder, "package.json"), join(stage, folder, "package.json"));
  copySources(`${folder}/src`);
  for (const data of DATA[folder.slice("packages/".length)] ?? []) cpSync(join(root, folder, data), join(stage, folder, data), { recursive: true });
}
// The preview's page shows the logo.
cpSync(join(root, "docs/assets"), join(stage, "docs/assets"), { recursive: true });
cpSync(join(root, "LICENSE"), join(stage, "LICENSE"));

const { version, description, keywords, homepage, bugs, license, repository, engines } = readJson(join(root, "package.json"));

/** The README is also the package's page on npm, where a relative link leads nowhere: each points at the version's tag instead. */
function readmeOfPackage(readme) {
  const repo = repository.url.replace(/^git\+/, "").replace(/\.git$/, "");
  const absolute = (target) => `${repo}/${/\.(svg|png|jpg|gif)$/.test(target) ? "raw" : "blob"}/v${version}/${target}`;
  return readme.replace(/(\]\(|(?:href|src|srcset)=")(?![a-z]+:|#)([^)"\s]+)/g, (_, opening, target) => opening + absolute(target));
}
writeText(join(stage, "README.md"), readmeOfPackage(readFileSync(join(root, "README.md"), "utf8")));

const manifest = { name: NAME, version, description, keywords, homepage, bugs, license, repository, type: "module", bin: { napex: "packages/cli/bin/napex.js" }, engines, dependencies: required, optionalDependencies: optional };
writeText(join(stage, "package.json"), `${JSON.stringify(manifest, null, 2)}\n`);

const [packed] = JSON.parse(execFileSync("npm", ["pack", "--json", "--pack-destination", out], { cwd: stage, encoding: "utf8", shell: process.platform === "win32" }));
console.log(join(out, packed.filename));
