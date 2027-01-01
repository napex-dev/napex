// Refuses to page through output that Claude Code cut and saved under tool-results/; a search or a range of at most 100 lines passes.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const MOST_LINES = 100;
const SAVED = /\/tool-results\b/;
const PRINTS = /(?:^|[|(\s])(?:cat|head|tail|sed|less|more)\s/;
const SEARCHES = /(?:^|[|(\s])(?:grep|rg|awk|jq|wc)\s/;

function isShort(command) {
  const lines = /\b(?:head|tail)\s+(?:-n\s*)?-?(\d+)\b/.exec(command);
  if (lines) return Number(lines[1]) <= MOST_LINES;
  const range = /\bsed\s+-n\s+['"]?(\d+),(\d+)p/.exec(command);
  return range !== null && Number(range[2]) - Number(range[1]) < MOST_LINES;
}

function pagesInShell(script) {
  const saved = [...script.matchAll(/(?:^|[\s;])(\w+)=(\S*\/tool-results\b\S*)/g)].map((m) => m[1]);
  const inside = /\bcd\s+\S*\/tool-results\b/.test(script);
  const named = (command) => inside || SAVED.test(command) || saved.some((name) => new RegExp(`\\$\\{?${name}\\b`).test(command));
  return script
    .split(/;|&&|\|\||\n/)
    .some((command) => named(command) && PRINTS.test(command) && !SEARCHES.test(command) && !isShort(command));
}

export function isPaging({ tool_name: tool, tool_input: input }) {
  if (tool === 'Read') return SAVED.test(input.file_path) && input.file_path.endsWith('.txt') && !(input.limit <= MOST_LINES);
  return tool === 'Bash' && pagesInShell(input.command);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href && isPaging(JSON.parse(readFileSync(0, 'utf8')))) {
  console.error(
    `This output was cut because it is too large to read. Do not page through it: run a narrower command, or search the saved file with grep. A range of at most ${MOST_LINES} lines is allowed.`,
  );
  process.exit(2);
}
