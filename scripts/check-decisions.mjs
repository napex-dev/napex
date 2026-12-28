// Refuses a decision record that admits a guess without naming its Gap.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { rootOf } from "./repo-root.mjs";

const RECORDS = "docs/agents/adr";
const ADMITS = /\b(?:not (?:yet )?(?:recorded|verified)|no recording|unrecorded|unverified|made[- ]up|guess(?:ed|es)?|assum(?:ed|es|ption)|judg(?:e)?ment)\b/i;
const GAP = /\bGaps?:? `[^`]+`|`[^`]+` Gaps?\b/;
const CENSUS_VALUES = /\bassumed values?\b/gi;

const root = rootOf(process.argv);

function blocksOf(text) {
  const blocks = [];
  let open;
  for (const [index, line] of text.split("\n").entries()) {
    if (!line.trim()) open = undefined;
    else if (open && !/^\s*(?:[-*]|\d+\.|#)\s/.test(line)) open.text += ` ${line.trim()}`;
    else blocks.push((open = { line: index + 1, text: line.trim() }));
  }
  return blocks;
}

function unnamed({ text }) {
  const bare = text.replace(/`[^`]*`/g, "``");
  const prose = /census/i.test(text) ? bare.replace(CENSUS_VALUES, "") : bare;
  return ADMITS.test(prose) && !GAP.test(text);
}

const records = readdirSync(join(root, RECORDS)).filter((name) => name.endsWith(".md") && name !== "README.md").sort();
const errors = records.flatMap((name) =>
  blocksOf(readFileSync(join(root, RECORDS, name), "utf8"))
    .filter(unnamed)
    .map((block) => `${RECORDS}/${name}:${block.line}  ${block.text.slice(0, 120)}`),
);

if (errors.length) {
  console.error("check-decisions: a decision record may not admit a guess. Record the behaviour, or name the Gap it raises (Gap `feature`).\n");
  for (const error of errors) console.error(`  ${error}`);
  process.exit(1);
}
