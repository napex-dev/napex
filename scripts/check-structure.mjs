// Checks the "Where code goes" rules in CLAUDE.md that a script can check: module concern lines and module size.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const MAX_LINES = 400;

// `concern` is how the first line starts. In stdlib it is a plain comment; the files in `tooBig` were over the limit
// when the folder joined the check. They may not grow, and they leave the list when a split brings them under it.
const moduleDirs = [
  { dir: "packages/runtime/src/interpreter", concern: "// Interpreter: " },
  { dir: "packages/types/src/checker", concern: "// Checker: " },
  { dir: "packages/parser/src/map", concern: "// Mapper: " },
  { dir: "packages/cli/src/commands", concern: "// " },
  {
    dir: "packages/stdlib/src",
    concern: "// ",
    tooBig: {
      "async.ts": 501,
      "collections.ts": 673,
      "soql.ts": 489,
    },
  },
];

const errors = [];

for (const { dir, concern, tooBig = {} } of moduleDirs) {
  for (const name of readdirSync(dir)) {
    if (!name.endsWith(".ts")) continue;
    const path = join(dir, name);
    const lines = readFileSync(path, "utf8").split("\n");
    if (!lines[0].startsWith(concern)) {
      errors.push(`${path}:1 first line must state the module's concern: "${concern}<concern>"`);
    }
    const count = lines.length - (lines.at(-1) === "" ? 1 : 0);
    const limit = Math.max(MAX_LINES, tooBig[name] ?? 0);
    if (count > limit) {
      errors.push(`${path} has ${count} lines (limit ${limit}): split it, and give the new module its own first-line concern`);
    }
    if (tooBig[name] && count <= MAX_LINES) {
      errors.push(`${path} is down to ${count} lines: remove it from tooBig in scripts/check-structure.mjs`);
    }
  }
}

if (errors.length) {
  console.error("check-structure: CLAUDE.md \"Where code goes\" rules broken:\n");
  for (const e of errors) console.error(`  ${e}`);
  process.exit(1);
}
