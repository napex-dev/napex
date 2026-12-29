// Lint rule: which part may import which and by what way, cycles and names. `npm run check:structure`.
import { existsSync, readFileSync } from "node:fs";
import { basename, dirname, join, posix } from "node:path";
import { parseSource, sourceFiles } from "./comments.mjs";
import { packageFolders } from "./package-folders.mjs";
import { rootOf } from "./repo-root.mjs";

const ORDER = "scripts/import-order.json";
const VAGUE = ["utils", "helpers", "common", "shared", "core", "platform"];
const CODE = /^packages\/(?:[^/]+\/){1,2}?(src|test|e2e|ui)\//;
const TEST = /^packages\/(?:[^/]+\/){1,2}?(test|e2e)\/|\.test\.[cm]?[jt]sx?$/;
const EXTENSIONS = ["", ".ts", ".tsx", ".js", ".mjs", "/index.ts", "/index.tsx", "/index.js"];
const CHECKER_WALK = ["checker.ts", "walk/", "database/", "references/", "types/typing.ts", "types/conversions.ts", "types/narrowing.ts", "types/user-overloads.ts", "classes/declarations.ts", "classes/hierarchy.ts", "classes/return-types.ts"];
const RECURSIVE = [CHECKER_WALK.map((path) => `packages/apex/type-checker/src/${path}`), ["packages/apex/parser/src/map/"], ["packages/apex/interpreter/src/compile/"]];

const root = rootOf(process.argv);
const json = (path) => JSON.parse(readFileSync(join(root, path), "utf8"));

const packages = packageFolders(root).map((folder) => folder.slice("packages/".length));
const packageHolding = (path) => packages.find((name) => path === name || path.startsWith(`${name}/`));
const packageOf = (file) => packageHolding(file.slice("packages/".length));
const files = sourceFiles(root).filter((file) => CODE.test(file) && packageOf(file));
const known = new Set(files);
const manifests = new Map(packages.map((name) => [name, json(`packages/${name}/package.json`)]));
const folderOfName = new Map([...manifests].map(([folder, manifest]) => [manifest.name, folder]));
const exportsOf = (name) => {
  const exported = manifests.get(name).exports ?? "./src/index.ts";
  return typeof exported === "string" ? { ".": exported } : exported;
};
const entriesOfPackage = (name) => Object.values(exportsOf(name)).map((path) => posix.join("packages", name, path));

const order = json(ORDER);
const problems = [];
const parts = order.layers.flatMap((layer, depth) => layer.map((id) => {
  const name = packageHolding(id) ?? id;
  return { id, depth, package: name, folder: id.slice(name.length + 1) };
}));
const partById = new Map(parts.map((part) => [part.id, part]));
const inFolder = (part, file) => file.startsWith(posix.join("packages", part.package, "src", part.folder) + "/");
const partCache = new Map();
function partOf(file) {
  if (partCache.has(file)) return partCache.get(file);
  const own = parts.filter((part) => part.package === packageOf(file));
  const folders = own.filter((part) => part.folder && inFolder(part, file)).sort((a, b) => b.folder.length - a.folder.length);
  const part = folders[0] ?? own.find((part) => !part.folder) ?? own[0];
  partCache.set(file, part);
  return part;
}

for (const name of packages) {
  if (files.some((file) => packageOf(file) === name) && !parts.some((part) => part.package === name)) problems.push(`packages/${name} is not in ${ORDER}: add it to the layer it belongs in`);
}

const aliases = new Map();
function aliasRoot(folder) {
  if (folder === "." || folder === "packages") return undefined;
  if (!aliases.has(folder)) {
    const config = join(root, folder, "tsconfig.json");
    aliases.set(folder, existsSync(config) && readFileSync(config, "utf8").includes('"@/*"') ? folder : aliasRoot(posix.dirname(folder)));
  }
  return aliases.get(folder);
}

function fileAt(path) {
  return EXTENSIONS.map((extension) => path + extension).find((candidate) => known.has(candidate));
}

function resolveImport(from, specifier) {
  if (specifier.startsWith(".")) return fileAt(posix.join(posix.dirname(from), specifier));
  if (specifier.startsWith("@/")) {
    const folder = aliasRoot(posix.dirname(from));
    return folder && fileAt(posix.join(folder, specifier.slice(2)));
  }
  const [scope, name, ...path] = specifier.split("/");
  const folder = folderOfName.get(`${scope}/${name}`) ?? folderOfName.get(scope);
  if (!folder) return undefined;
  const rest = folderOfName.has(scope) ? [name, ...path].filter(Boolean) : path;
  const exported = exportsOf(folder)[[".", ...rest].join("/")];
  return fileAt(posix.join("packages", folder, ...(exported ? [exported] : rest)));
}

function specifiersOf(file) {
  const found = [];
  const visit = (node) => {
    if (Array.isArray(node)) return node.forEach(visit);
    if (!node || typeof node.type !== "string") return;
    const source =
      node.type === "ImportDeclaration" || node.type === "ExportNamedDeclaration" || node.type === "ExportAllDeclaration" || node.type === "ImportExpression" ? node.source
      : node.type === "TSImportType" ? node.argument?.literal ?? node.argument ?? node.source
      : node.type === "CallExpression" && node.callee.type === "Import" ? node.arguments[0]
      : undefined;
    if (typeof source?.value === "string") found.push(source.value);
    for (const key in node) if (key !== "leadingComments" && key !== "trailingComments" && typeof node[key] === "object") visit(node[key]);
  };
  visit(parseSource(file, readFileSync(join(root, file), "utf8")).program);
  return found;
}

const imports = new Map(files.map((file) => [file, [...new Set(specifiersOf(file).map((specifier) => resolveImport(file, specifier)).filter((target) => target && target !== file))].sort()]));

const entryOf = (part) => (part.folder ? posix.join("packages", part.package, "src", part.folder, "index.ts") : entriesOfPackage(part.package)[0]);
const isEntry = (file, part) => file === entryOf(part) || entriesOfPackage(part.package).includes(file);

for (const [from, targets] of imports) {
  for (const to of targets) {
    const own = partOf(from);
    const other = partOf(to);
    if (!own || !other || own === other) continue;
    const test = TEST.test(from);
    if (test && own.package === other.package) continue;
    if (!test && !TEST.test(to) && other.depth <= own.depth) {
      problems.push(`wrong way: ${from} imports ${to}. ${own.id} may not import ${other.id}, which is above or beside it in ${ORDER}. Move what both need into a part below, or declare a port in ${own.id} that project connects.`);
    }
    if (TEST.test(to) || !isEntry(to, other)) {
      problems.push(`around the entry: ${from} imports ${to}. Import ${other.id} through ${entryOf(other)}, and export from there what other parts need.`);
    }
  }
}

for (const [from, targets] of imports) {
  if (TEST.test(from)) continue;
  const manifest = manifests.get(packageOf(from));
  const listed = { ...manifest?.dependencies, ...manifest?.optionalDependencies, ...manifest?.peerDependencies };
  for (const name of new Set(targets.map(packageOf))) {
    const needed = manifests.get(name)?.name;
    if (needed && name !== packageOf(from) && !(needed in listed)) problems.push(`not listed: ${from} imports ${needed}, which packages/${packageOf(from)}/package.json does not list in its dependencies.`);
  }
}

const source = new Map([...imports].filter(([file]) => !TEST.test(file)).map(([file, targets]) => [file, targets.filter((target) => !TEST.test(target))]));

function stronglyConnected(graph) {
  const index = new Map();
  const low = new Map();
  const stack = [];
  const component = new Map();
  const visit = (node) => {
    index.set(node, index.size);
    low.set(node, index.get(node));
    stack.push(node);
    for (const next of graph.get(node) ?? []) {
      if (!index.has(next)) visit(next);
      if (!component.has(next)) low.set(node, Math.min(low.get(node), low.get(next)));
    }
    if (low.get(node) !== index.get(node)) return;
    let member;
    do {
      member = stack.pop();
      component.set(member, node);
    } while (member !== node);
  };
  for (const node of graph.keys()) if (!index.has(node)) visit(node);
  return component;
}

function wayBack(from, to) {
  const before = new Map([[from, undefined]]);
  for (const node of before.keys()) {
    for (const next of source.get(node) ?? []) if (!before.has(next)) before.set(next, node);
    if (before.has(to)) break;
  }
  const way = [];
  for (let node = to; node; node = before.get(node)) way.unshift(node);
  return way.join(" > ");
}

const component = stronglyConnected(source);
for (const [from, targets] of source) {
  for (const to of targets) {
    if (component.get(from) !== component.get(to)) continue;
    if (RECURSIVE.some((walk) => [from, to].every((file) => walk.some((prefix) => file.startsWith(prefix))))) continue;
    problems.push(`cycle: ${from} imports ${to}, which imports it back (${wayBack(to, from)}). Move what both need into a file that imports neither, or pass it in.`);
  }
}

const byName = Map.groupBy(files.filter((file) => !basename(file).startsWith("index.")), (file) => `${packageOf(file)}/${basename(file)}`);
for (const same of byName.values()) {
  if (same.length < 2) continue;
  for (const file of same) problems.push(`two files named ${basename(file)} in packages/${packageOf(file)}: ${file}. Name each for what sets it apart.`);
}

const vague = new Set();
for (const file of files) {
  const names = dirname(file).split("/");
  for (const [at, name] of names.entries()) {
    if (at < 2 || !VAGUE.includes(name)) continue;
    const folder = names.slice(0, at + 1).join("/");
    vague.add(`${folder}: a folder named ${name} says nothing: name it for what the org does (docs/agents/glossary.md).`);
  }
}

problems.push(...vague);

if (problems.length) {
  console.error("check-structure: the parts of Napex and their order are broken:\n");
  for (const problem of problems) console.error(`  ${problem}`);
  process.exit(1);
}
