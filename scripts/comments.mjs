// Finds the comments in the repo's JavaScript and TypeScript that the comment rule does not allow.
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { parse } from "@babel/parser";

const VENDORED = ["packages/lightning/preview/src/recipes/"];
const CHECKED_TABLES = "packages/org/src/saving/objects/";
const DIRECTIVE = /^(?:\/\/|\/\*)\s*(?:@ts-(?:expect-error|ignore|nocheck)\b|eslint-(?:disable|enable)|@vite-ignore\b|[@#]__PURE__|\/\s*<reference\b)/;
const LICENCE = /SPDX-License-Identifier|Redistributions? (?:of source code|and use)|Copyright (?:\(c\)|©)|@license\b/i;

export function sourceFiles(root) {
  const listed = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard", "*.ts", "*.tsx", "*.js", "*.mjs", "*.cjs"], { cwd: root, encoding: "utf8", maxBuffer: 1 << 26 });
  return [...new Set(listed.split("\n").filter(Boolean))].filter((file) => !VENDORED.some((dir) => file.startsWith(dir)) && existsSync(join(root, file))).sort();
}

export function parseSource(file, source) {
  const typescript = /\.[cm]?tsx?$/.test(file);
  const jsx = !typescript || file.endsWith("x");
  return parse(source, { sourceType: "unambiguous", errorRecovery: true, plugins: [...(typescript ? ["typescript"] : []), ...(jsx ? ["jsx"] : []), "decorators"] });
}

const isConcernLine = (comment) => comment.type === "CommentLine" && comment.loc.start.line === 1;

function tableEnd(file, comments) {
  let end = 0;
  if (file.startsWith(CHECKED_TABLES)) while (comments[end]?.type === "CommentLine" && comments[end].loc.start.line === end + 1) end++;
  return end;
}

export function bannedComments(file, source, ast = parseSource(file, source)) {
  return ast.comments.slice(tableEnd(file, ast.comments)).filter((comment) => {
    const text = source.slice(comment.start, comment.end);
    return !isConcernLine(comment) && !DIRECTIVE.test(text) && !LICENCE.test(text);
  });
}
