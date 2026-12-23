// A parse cache for whole files (docs/explanation/design/language.md). Parsing is the slowest step
// of loading a project, and the AST is plain data, so a parsed file is kept as
// JSON, keyed by a hash of what the parse depends on: the source, its file
// name (locations carry it) and the parser itself.

import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, extname, join } from 'node:path';

/** Where parsed files are kept. Keys are file-name safe. */
export interface ParseCache {
  get(key: string): string | undefined;
  set(key: string, value: string): void;
}

let cache: ParseCache | undefined;
let parserVersion: string | undefined;

/** Turns the cache on (or off, with undefined) for parseTypeDecl, parseTrigger and parseAnonymous. */
export function setParseCache(next: ParseCache | undefined): void {
  cache = next;
  parsed.clear();
}

/** The package.json of an installed package (its exports may not list it): found by walking up from its entry point. */
function installedPackageJson(name: string): string {
  let dir = dirname(createRequire(import.meta.url).resolve(name));
  for (;;) {
    const file = join(dir, 'package.json');
    try {
      if ((JSON.parse(readFileSync(file, 'utf8')) as { name?: string }).name === name) return file;
    } catch {
      // not here
    }
    const up = dirname(dir);
    if (up === dir) throw new Error(`cannot find the installed ${name}`);
    dir = up;
  }
}

/**
 * A hash of the parser's own source: a change to the grammar mapping or the AST shapes invalidates every entry.
 * The mapping's modules under map/ are read from the folder, so a new module counts without a change here.
 */
function version(): string {
  if (!parserVersion) {
    const h = createHash('sha1');
    // .ts in a clone, .js in the packed package.
    const ext = extname(import.meta.url);
    const mapModules = readdirSync(new URL('./map/', import.meta.url)).filter((f) => f.endsWith(ext)).sort().map((f) => `map/${f}`);
    for (const f of [`ast${ext}`, `map${ext}`, `cache${ext}`, ...mapModules]) h.update(readFileSync(new URL(`./${f}`, import.meta.url)));
    // The grammar's own version: a different parse tree for the same source.
    h.update(readFileSync(new URL('../package.json', import.meta.url)));
    // The installed grammar's exact version, not just the range the package.json asks for.
    h.update(readFileSync(installedPackageJson('@apexdevtools/apex-parser')));
    parserVersion = h.digest('hex');
  }
  return parserVersion;
}

/** The cached parse of `source`, or the result of `parse`, which is then cached. */
export function cached<T>(kind: string, source: string, file: string, parse: () => T): T {
  if (!cache) return parse();
  // An anonymous script runs once, so its parse is not held. A held one keeps its compiled form and the classes that
  // form resolved (docs/explanation/design/language.md), which ran a conformance check out of heap.
  if (kind === 'anonymous') return stored(kind, source, file, parse);
  // A file parsed before in this process: a run of many test classes loads the same sources for each.
  // By source first: a caller passes the same string each time, whose hash is then worked out once.
  let ofSource = parsed.get(source);
  if (!ofSource) parsed.set(source, (ofSource = new Map()));
  const held = `${kind}\0${file}`;
  if (ofSource.has(held)) return ofSource.get(held) as T;
  const value = stored(kind, source, file, parse);
  ofSource.set(held, value);
  return value;
}

/** The parses this process has made or read, by source, then kind and file. The AST is read-only, so every load shares one. */
const parsed = new Map<string, Map<string, unknown>>();

/**
 * The kept form of a parse: its JSON with the file name, which every location carries, left empty. Kept whole,
 * the name is most of the text, and each location read back would hold a copy of its own.
 */
function keep(value: unknown, file: string): string {
  return JSON.stringify(value, (key, v) => (key === 'file' && v === file ? '' : v));
}

/** A kept parse read back: every location gets the one file name again. */
function readKept<T>(text: string, file: string): T {
  const value = JSON.parse(text) as T;
  const visit = (node: unknown): void => {
    if (Array.isArray(node)) {
      for (const item of node) if (item !== null && typeof item === 'object') visit(item);
      return;
    }
    const o = node as Record<string, unknown>;
    for (const key in o) {
      const v = o[key];
      if (v !== null && typeof v === 'object') visit(v);
    }
    if (o.file === '') o.file = file;
  };
  if (value !== null && typeof value === 'object') visit(value);
  return value;
}

/** The parse kept in the cache folder, or the result of `parse`, which is then kept there. */
function stored<T>(kind: string, source: string, file: string, parse: () => T): T {
  if (!cache) return parse();
  const key = createHash('sha1').update(version()).update('\0').update(kind).update('\0').update(file).update('\0').update(source).digest('hex');
  const hit = cache.get(key);
  if (hit !== undefined) {
    try {
      return readKept<T>(hit, file);
    } catch {
      // A damaged entry is a miss.
    }
  }
  const value = parse();
  try {
    cache.set(key, keep(value, file));
  } catch {
    // A cache that cannot be written is no cache.
  }
  return value;
}
