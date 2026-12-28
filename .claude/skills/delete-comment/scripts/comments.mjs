// The steps of /delete-comment that need no judgment: `inventory`, `validate` and `apply`. See ../SKILL.md.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { isDeepStrictEqual } from "node:util";
import { bannedComments, parseSource, sourceFiles } from "../../../../scripts/comments.mjs";

const root = fileURLToPath(new URL("../../../../", import.meta.url));
const ADR_DIR = join(root, "docs/agents/adr");
const CHUNK_SIZE = 600;
const [command, workArg, ...rest] = process.argv.slice(2);
const work = workArg && resolve(workArg);
const readJson = (path, fallback) => (existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : fallback);
const fail = (errors) => {
  console.error(`${errors.slice(0, 40).join("\n")}\n${errors.length} problems`);
  process.exit(1);
};
const adrFiles = () => (existsSync(ADR_DIR) ? readdirSync(ADR_DIR).filter((name) => /^\d{4}-.*\.md$/.test(name)).sort() : []);
const adrOf = (slug) => adrFiles().find((name) => name.slice(5, -3) === slug);

function inventory(paths) {
  const all = [];
  for (const file of sourceFiles(root).filter((name) => !paths.length || paths.some((path) => name.startsWith(path)))) {
    const source = readFileSync(join(root, file), "utf8");
    const lines = source.split("\n");
    let last;
    const ast = parseSource(file, source);
    const banned = bannedComments(file, source, ast);
    const [first, second] = ast.comments;
    const wrapped = first && second && first !== banned[0] && second === banned[0] && first.type === "CommentLine" && first.loc.start.line === 1 && second.type === "CommentLine" && second.loc.start.line === 2;
    for (const comment of wrapped ? [first, ...banned] : banned) {
      const { start, end } = comment.loc;
      const own = !lines[start.line - 1].slice(0, start.column).trim();
      const line = comment.type === "CommentLine";
      if (last?.own && own && last.lineComment && line && last.end + 1 === start.line) {
        Object.assign(last, { end: end.line, stop: comment.end, text: source.slice(last.start, comment.end) });
        continue;
      }
      last = { id: all.length, f: file, line: start.line, end: end.line, start: comment.start, stop: comment.end, own, lineComment: line, text: source.slice(comment.start, comment.end) };
      if (start.line === 1) last.header = true;
      all.push(last);
    }
  }
  mkdirSync(join(work, "chunks"), { recursive: true });
  mkdirSync(join(work, "out"), { recursive: true });
  writeFileSync(join(work, "inventory.json"), JSON.stringify(all));
  const chunks = [];
  for (const comment of all) {
    if (!chunks.length || (chunks.at(-1).length >= CHUNK_SIZE && chunks.at(-1).at(-1).f !== comment.f)) chunks.push([]);
    chunks.at(-1).push(comment);
  }
  chunks.forEach((chunk, i) => {
    let text = "";
    let file;
    for (const comment of chunk) {
      const lines = readFileSync(join(root, comment.f), "utf8").split("\n");
      if (comment.f !== file) text += `\n##### ${(file = comment.f)}\n(line 1: ${lines[0].slice(0, 200)})\n`;
      const code = comment.own ? lines.slice(comment.end, comment.end + 3) : [lines[comment.line - 1].replace(comment.text, "")];
      text += `[${comment.id}] L${comment.line}${comment.header ? " HEADER" : ""} ${comment.text.replace(/\n\s*/g, "\n    ")}\n${code.map((line) => `    | ${line.trim().slice(0, 140)}`).join("\n")}\n`;
    }
    writeFileSync(join(work, "chunks", `${i + 1}.txt`), text);
  });
  console.log(`${all.length} comments in ${chunks.length} chunks: ${join(work, "chunks")}`);
}

function readChunk(name) {
  const errors = [];
  const text = readFileSync(join(work, "chunks", `${name}.txt`), "utf8");
  const wanted = new Map([...text.matchAll(/^\[(\d+)\] L\d+( HEADER)?/gm)].map(([, id, header]) => [Number(id), Boolean(header)]));
  const out = (kind) => readJson(join(work, "out", `${name}.${kind}.json`), {});
  const [adrs, issues, headers] = [out("adrs"), out("issues"), out("headers")];
  const verdicts = new Map();
  const table = join(work, "out", `${name}.tsv`);
  for (const row of existsSync(table) ? readFileSync(table, "utf8").split("\n").filter(Boolean) : []) {
    const [id, verdict, slug = ""] = row.split("\t");
    if (!wanted.has(Number(id)) || verdicts.has(Number(id))) errors.push(`${name}: unknown or repeated id ${id}`);
    if (!/^[TSEDK]$/.test(verdict)) errors.push(`${name}: no such verdict: ${row}`);
    if (verdict === "D" && !adrs[slug] && !adrOf(slug)) errors.push(`${name}: ${id} names no ADR: "${slug}"`);
    if (verdict === "E" && !issues[slug]) errors.push(`${name}: ${id} names no issue: "${slug}"`);
    verdicts.set(Number(id), { verdict, slug });
  }
  for (const [id, header] of wanted) {
    if (!verdicts.has(id)) errors.push(`${name}: ${id} has no verdict`);
    if (header && !(id in headers)) errors.push(`${name}: ${id} has no header line`);
  }
  for (const [id, line] of Object.entries(headers)) if (line !== null && !/^\/\/ .{1,217}$/.test(line)) errors.push(`${name}: header ${id} is not one short line`);
  for (const [slug, adr] of Object.entries(adrs)) for (const key of ["title", "context", "decision", "consequences"]) if (!adr[key]) errors.push(`${name}: ADR ${slug} lacks its ${key}`);
  return { errors, verdicts, adrs, issues, headers };
}

const isEmptyJsx = (node) => (node?.type === "JSXExpressionContainer" && node.expression.type === "JSXEmptyExpression") || (node?.type === "JSXText" && !node.value.trim());
const POSITION = new Set(["start", "end", "loc", "range", "extra", "comments", "leadingComments", "trailingComments", "innerComments", "errors", "tokens"]);
function shapeOf(node) {
  if (Array.isArray(node)) return node.filter((child) => !isEmptyJsx(child)).map(shapeOf);
  if (!node || typeof node !== "object") return node;
  const shape = Object.fromEntries(Object.entries(node).filter(([key]) => !POSITION.has(key)).map(([key, value]) => [key, shapeOf(value)]));
  if (node.extra?.raw !== undefined) shape.raw = node.extra.raw;
  return shape;
}

const nameOf = (node) => {
  const key = node.key ?? node.id ?? (node.type === "TSParameterProperty" ? node.parameter : undefined);
  return key?.name ?? key?.value ?? key?.id?.name;
};
function namedNodes(ast) {
  const found = [];
  const visit = (node) => {
    if (Array.isArray(node)) return node.forEach(visit);
    if (!node || typeof node.type !== "string") return;
    const name = nameOf(node);
    if (name && !node.type.includes("TypeParameter")) found.push({ name: String(name), start: node.start, end: node.end });
    for (const [key, value] of Object.entries(node)) if (!POSITION.has(key) && value && typeof value === "object") visit(value);
  };
  visit(ast.program);
  return found;
}
function symbolOf(named, source, comment) {
  const next = comment.stop + /^\s*(?:export\s+(?:default\s+)?)?(?:const\s+|let\s+)?/.exec(source.slice(comment.stop))[0].length;
  const path = named.filter((node) => node.start <= comment.start && node.end >= comment.stop);
  const below = comment.own && named.find((node) => node.start === next);
  return [...path, ...(below ? [below] : [])].map((node) => node.name).filter((name, i, names) => name !== names[i - 1]).slice(-3).join(".");
}

function wordsOf(text) {
  const lines = text.split("\n").map((line) => line.trim().replace(/^\/\*\*?\s?|^\/\/\s?|^\*(?!\/)\s?/, "").replace(/\s*\*\/$/, "").trimEnd());
  while (lines.length && !lines[0]) lines.shift();
  while (lines.length && !lines.at(-1)) lines.pop();
  return lines;
}
function detailOf({ file, symbol, text }) {
  const lines = wordsOf(text);
  const where = `- \`${file}\`${symbol ? `, \`${symbol}\`` : ""}:`;
  if (lines.some((line) => /^\s*(?:[-*|]|\d+\.)\s?/.test(line))) return `${where}\n\n  \`\`\`text\n${lines.map((line) => `  ${line}`.trimEnd()).join("\n")}\n  \`\`\``;
  const prose = lines.filter(Boolean).join(" ").split(/(`[^`]*`)/).map((part, i) => (i % 2 ? part : part.replace(/([<[\]])/g, "\\$1"))).join("");
  return `${where} ${prose}`;
}

function strip(source, comments, header) {
  let text = source;
  for (const comment of [...comments].sort((a, b) => b.start - a.start)) {
    let { start, stop } = comment;
    const lineStart = text.lastIndexOf("\n", start - 1) + 1;
    const lineEnd = text.indexOf("\n", stop) < 0 ? text.length : text.indexOf("\n", stop);
    const jsx = /\{\s*$/.exec(text.slice(lineStart, start));
    if (jsx && comment.jsx) {
      start -= jsx[0].length;
      stop += /^\s*\}/.exec(text.slice(stop))[0].length;
    }
    const before = text.slice(lineStart, start);
    const after = text.slice(stop, lineEnd);
    if (!before.trim() && !after.trim()) {
      let head = text.slice(0, lineStart);
      let tail = text.slice(Math.min(lineEnd + 1, text.length));
      if (/(?:^|\n|[{([]\n)\n?$/.test(head) && /(?:^|\n\n|[{([]\n)$/.test(head)) tail = tail.replace(/^(?:[ \t]*\n)+/, "");
      if (/^[ \t]*[})\]]/.test(tail)) head = head.replace(/\n(?:[ \t]*\n)+$/, "\n");
      text = head + tail;
    } else if (!after.trim()) text = text.slice(0, start).trimEnd() + text.slice(lineEnd);
    else text = text.slice(0, start) + text.slice(stop).replace(/^[ \t]+/, /[\s([{]$/.test(before) || !before ? "" : " ");
  }
  return header ? `${header}\n${/^(?:import|\n)/.test(text) ? "" : "\n"}${text}` : text;
}

function writeAdrs(adrs, details) {
  mkdirSync(ADR_DIR, { recursive: true });
  let number = Math.max(60, ...adrFiles().map((name) => Number(name.slice(0, 4))));
  for (const [slug, entries] of [...details].sort(([a], [b]) => a.localeCompare(b))) {
    const list = `${entries.map(detailOf).join("\n")}\n`;
    const existing = adrOf(slug);
    if (existing) {
      const path = join(ADR_DIR, existing);
      writeFileSync(path, `${readFileSync(path, "utf8").trimEnd()}\n${list}`);
      continue;
    }
    const adr = adrs[slug];
    const name = `${String(++number).padStart(4, "0")}-${slug}.md`;
    writeFileSync(join(ADR_DIR, name), `# ${adr.title}\n\n## Context\n\n${adr.context}\n\n## Decision\n\n${adr.decision}\n\n## Consequences\n\n${adr.consequences}\n\n## In the code\n\n${list}`);
  }
  const rows = adrFiles().map((name) => `| [${name.slice(0, 4)}](${name}) | ${readFileSync(join(ADR_DIR, name), "utf8").split("\n")[0].slice(2)} |`);
  const intro = "# Decision records\n\nWhat the code cannot say itself: one decision per record, with the places it holds under \"In the code\". `grep -rn <symbol or file> docs/agents/adr` finds the records of the code you are about to change. Numbers start at 0061, because 0001 to 0060 were the records that `docs/explanation/design/` replaced.\n\nAn issue number in a record written before development moved to this repository, right after version 0.4.0, refers to the archived private one.\n";
  writeFileSync(join(ADR_DIR, "README.md"), `${intro}\n| # | Decision |\n| --- | --- |\n${rows.join("\n")}\n`);
}

function apply() {
  const comments = readJson(join(work, "inventory.json"));
  const errors = [];
  const verdicts = new Map();
  const [adrs, issues, headers] = [{}, {}, {}];
  for (const name of readdirSync(join(work, "chunks")).map((file) => file.replace(/\.txt$/, ""))) {
    const chunk = readChunk(name);
    errors.push(...chunk.errors);
    for (const [id, verdict] of chunk.verdicts) verdicts.set(id, verdict);
    for (const [slug, adr] of Object.entries(chunk.adrs)) {
      if (adrs[slug]) errors.push(`two chunks name the ADR ${slug}: merge them or rename one`);
      adrs[slug] = adr;
    }
    for (const [slug, issue] of Object.entries(chunk.issues)) issues[`${name}/${slug}`] = issue;
    Object.assign(headers, chunk.headers);
  }
  if (errors.length) fail(errors);

  const byFile = Map.groupBy(comments.filter((comment) => verdicts.has(comment.id)), (comment) => comment.f);
  const details = new Map();
  const writes = [];
  const counts = {};
  let linesBefore = 0;
  let linesAfter = 0;
  for (const [file, list] of byFile) {
    const source = readFileSync(join(root, file), "utf8");
    const ast = parseSource(file, source);
    const named = namedNodes(ast);
    const containers = new Set();
    JSON.stringify(ast.program, (key, value) => {
      if (value?.type === "JSXEmptyExpression") containers.add(value.start);
      return value;
    });
    const banned = bannedComments(file, source, ast);
    const gone = [];
    let header;
    for (const comment of list) {
      if (source.slice(comment.start, comment.stop) !== comment.text) errors.push(`${file}:${comment.line} changed since the inventory`);
      const { verdict, slug } = verdicts.get(comment.id);
      counts[verdict] = (counts[verdict] ?? 0) + 1;
      if (verdict === "D") details.set(slug, [...(details.get(slug) ?? []), { file, symbol: symbolOf(named, source, comment), text: comment.text }]);
      const allowed = !banned.some((one) => one.start >= comment.start && one.end <= comment.stop);
      if (allowed || verdict === "K") continue;
      if (comment.header) header = headers[comment.id];
      gone.push({ ...comment, jsx: [...containers].some((at) => at <= comment.start && !source.slice(at, comment.start).trim()) });
    }
    const next = strip(source, gone, header);
    if (!isDeepStrictEqual(shapeOf(ast.program), shapeOf(parseSource(file, next).program))) errors.push(`${file}: the code would change`);
    linesBefore += source.split("\n").length;
    linesAfter += next.split("\n").length;
    writes.push([file, next]);
  }
  if (errors.length) fail(errors);
  if (rest.includes("--dry-run")) return console.log("Nothing written.", counts, { files: writes.length, lines: linesBefore - linesAfter, adrs: details.size, issues: Object.keys(issues).length });
  for (const [file, text] of writes) writeFileSync(join(root, file), text);
  writeAdrs(adrs, details);
  writeFileSync(join(work, "issues.json"), JSON.stringify(issues, null, 2));
  console.log(counts, { files: writes.length, lines: linesBefore - linesAfter, adrs: details.size, issues: Object.keys(issues).length });
}

if (command === "inventory" && work) inventory(rest);
else if (command === "validate" && work && rest[0]) {
  const { errors, verdicts } = readChunk(rest[0]);
  if (errors.length) fail(errors);
  console.log(`OK: ${verdicts.size} verdicts`);
} else if (command === "apply" && work) apply();
else fail(["usage: comments.mjs inventory <work folder> [path...] | validate <work folder> <chunk> | apply <work folder> [--dry-run]"]);
