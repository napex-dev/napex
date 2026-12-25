// Refuses new swallowed errors and new `any` types. `npm run check:hidden`, and `-- --update` after removing some.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ratchet } from "./baseline.mjs";
import { parseSource, sourceFiles } from "./comments.mjs";
import { flag, rootOf } from "./repo-root.mjs";

const root = rootOf(process.argv);
const baselinePath = join(root, "scripts/hidden-baseline.json");
const init = flag(process.argv, "--init");
const update = flag(process.argv, "--update");

const RULES = {
  catch: {
    one: "swallowed error",
    many: "swallowed errors",
    instead: "A catch must use its error or throw. Handle the case you expect and throw the rest; what Napex cannot answer is a Gap (NotImplementedError).",
  },
  any: {
    one: "`any` type",
    many: "`any` types",
    instead: "Name the type, or take `unknown` and narrow it.",
  },
};

const isNode = (value) => typeof value?.type === "string";
const isFunction = (node) => /Function|Method/.test(node.type) && !node.type.startsWith("TS");

function childrenOf(node) {
  return Object.entries(node)
    .filter(([key]) => !/comments$/i.test(key))
    .flatMap(([, value]) => (Array.isArray(value) ? value : [value]))
    .filter(isNode);
}

function some(node, test, enter = () => true) {
  return test(node) || childrenOf(node).some((child) => enter(child) && some(child, test, enter));
}

function namesIn(node, names = new Set()) {
  if (node.type === "Identifier") names.add(node.name);
  const member = /MemberExpression$/.test(node.type) && !node.computed;
  const key = node.type === "ObjectProperty" && !node.computed && !node.shorthand;
  for (const child of childrenOf(node)) {
    if ((member && child === node.property) || (key && child === node.key)) continue;
    namesIn(child, names);
  }
  return names;
}

function swallows(parameters, body) {
  if (some(body, (node) => node.type === "ThrowStatement", (node) => !isFunction(node))) return false;
  const used = namesIn(body);
  return !parameters.some((parameter) => [...namesIn(parameter)].some((name) => used.has(name)));
}

function handlerOf(node) {
  if (!/CallExpression$/.test(node.type) || node.callee.property?.name !== "catch") return undefined;
  const [handler] = node.arguments;
  return handler && /^(ArrowFunction|Function)Expression$/.test(handler.type) ? handler : undefined;
}

function found(file, source) {
  const lines = { catch: [], any: [] };
  if (!/\b(?:catch|any)\b/.test(source)) return lines;
  const visit = (node) => {
    const handler = handlerOf(node);
    if (node.type === "CatchClause" && swallows(node.param ? [node.param] : [], node.body)) lines.catch.push(node.loc.start.line);
    if (handler && swallows(handler.params, handler.body)) lines.catch.push(handler.loc.start.line);
    if (node.type === "TSAnyKeyword") lines.any.push(node.loc.start.line);
    childrenOf(node).forEach(visit);
  };
  visit(parseSource(file, source).program);
  return lines;
}

if (init && existsSync(baselinePath)) {
  console.error("check-hidden: scripts/hidden-baseline.json exists. It only goes down: use --update.");
  process.exit(1);
}

const files = sourceFiles(root).map((file) => [file, found(file, readFileSync(join(root, file), "utf8"))]);
const baseline = init ? {} : JSON.parse(readFileSync(baselinePath, "utf8"));
const errors = [];
const next = {};
let fewer = 0;

for (const [rule, { one, many, instead }] of Object.entries(RULES)) {
  const counts = new Map(files.map(([file, lines]) => [file, lines[rule].length]));
  const result = ratchet(root, init ? Object.fromEntries(counts) : baseline[rule], counts);
  next[rule] = result.next;
  fewer += result.fewer;
  if (!result.over.length) continue;
  errors.push(instead);
  for (const { file, count, allowed } of result.over) {
    errors.push(`  ${file} has ${count} ${count === 1 ? one : many}, and may have ${allowed}:`);
    for (const line of Object.fromEntries(files)[file][rule]) errors.push(`      ${file}:${line}`);
  }
}

if (errors.length) {
  console.error("check-hidden: a change may not hide a problem.\n");
  for (const error of errors) console.error(error);
  process.exit(1);
}
if (init || update) {
  writeFileSync(baselinePath, `${JSON.stringify(next, null, 2)}\n`);
  const total = (rule) => Object.values(next[rule]).reduce((a, b) => a + b, 0);
  console.log(`check-hidden: the baseline is ${total("catch")} swallowed errors and ${total("any")} \`any\` types.`);
} else if (fewer) {
  console.error("check-hidden: there is less than the baseline allows. Lower it: npm run check:hidden -- --update");
  process.exit(1);
}
