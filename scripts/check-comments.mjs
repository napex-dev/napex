// Lint rule: no comments in JavaScript and TypeScript. `npm run check:comments`, and `-- --update` after deleting some.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { ratchet } from "./baseline.mjs";
import { bannedComments, sourceFiles } from "./comments.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const baselinePath = join(root, "scripts/comment-baseline.json");
const args = process.argv.slice(2);
const init = args.includes("--init");
const update = args.includes("--update");

if (init && existsSync(baselinePath)) {
  console.error("check-comments: scripts/comment-baseline.json exists. It only goes down: use --update.");
  process.exit(1);
}
const baseline = init ? {} : JSON.parse(readFileSync(baselinePath, "utf8"));
const errors = [];
const found = new Map();
const lines = new Map();

for (const file of sourceFiles(root)) {
  const source = readFileSync(join(root, file), "utf8");
  const banned = bannedComments(file, source);
  found.set(file, banned.length);
  lines.set(file, banned.map((comment) => `    ${file}:${comment.loc.start.line}  ${source.slice(comment.start, comment.end).split("\n")[0].slice(0, 100)}`));
}

const { over, next, fewer } = ratchet(root, init ? Object.fromEntries(found) : baseline, found);
for (const { file, count, allowed } of over) errors.push(`${file} has ${count} comments, and may have ${allowed}:`, ...lines.get(file));

if (errors.length) {
  console.error("check-comments: comments are not allowed. Say it with a name, a type or a test, and put a decision in docs/explanation/design/.");
  console.error("Allowed: one `//` line at the top of a file that states its concern, the behaviour tables of packages/org/src/saving/objects/, licence notices, and directives such as @ts-expect-error.\n");
  for (const error of errors) console.error(`  ${error}`);
  process.exit(1);
}
if (init || update) {
  writeFileSync(baselinePath, `${JSON.stringify(next, null, 2)}\n`);
  console.log(`check-comments: the baseline is ${Object.values(next).reduce((a, b) => a + b, 0)} comments in ${Object.keys(next).length} files.`);
} else if (fewer) {
  console.error(`check-comments: ${fewer} files have fewer comments than the baseline. Lower it: npm run check:comments -- --update`);
  process.exit(1);
}
