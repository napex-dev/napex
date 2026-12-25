// A parse cache for whole files, keyed by a hash of everything the parse depends on.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, extname, join } from 'node:path';

export interface ParseCache {
  get(key: string): string | undefined;
  set(key: string, value: string): void;
}

let cache: ParseCache | undefined;
let parserVersion: string | undefined;

export function setParseCache(next: ParseCache | undefined): void {
  cache = next;
  parsed.clear();
}

function installedPackageJson(name: string): string {
  let dir = dirname(createRequire(import.meta.url).resolve(name));
  for (;;) {
    const file = join(dir, 'package.json');
    try {
      if ((JSON.parse(readFileSync(file, 'utf8')) as { name?: string }).name === name) return file;
    } catch {
    }
    const up = dirname(dir);
    if (up === dir) throw new Error(`cannot find the installed ${name}`);
    dir = up;
  }
}

function version(): string {
  if (!parserVersion) {
    const h = createHash('sha1');
    const ext = extname(import.meta.url);
    const mapModules = readdirSync(new URL('./map/', import.meta.url)).filter((f) => f.endsWith(ext)).sort().map((f) => `map/${f}`);
    for (const f of [`ast${ext}`, `map${ext}`, `cache${ext}`, ...mapModules]) h.update(readFileSync(new URL(`./${f}`, import.meta.url)));
    h.update(readFileSync(new URL('../package.json', import.meta.url)));
    h.update(readFileSync(installedPackageJson('@apexdevtools/apex-parser')));
    parserVersion = h.digest('hex');
  }
  return parserVersion;
}

export function cached<T>(kind: string, source: string, file: string, parse: () => T): T {
  if (!cache) return parse();
  if (kind === 'anonymous') return stored(kind, source, file, parse);
  let ofSource = parsed.get(source);
  if (!ofSource) parsed.set(source, (ofSource = new Map()));
  const held = `${kind}\0${file}`;
  if (ofSource.has(held)) return ofSource.get(held) as T;
  const value = stored(kind, source, file, parse);
  ofSource.set(held, value);
  return value;
}

const parsed = new Map<string, Map<string, unknown>>();

function keep(value: unknown, file: string): string {
  return JSON.stringify(value, (key, v) => (key === 'file' && v === file ? '' : v));
}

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

function stored<T>(kind: string, source: string, file: string, parse: () => T): T {
  if (!cache) return parse();
  const key = createHash('sha1').update(version()).update('\0').update(kind).update('\0').update(file).update('\0').update(source).digest('hex');
  const hit = cache.get(key);
  if (hit !== undefined) {
    try {
      return readKept<T>(hit, file);
    } catch {
    }
  }
  const value = parse();
  try {
    cache.set(key, keep(value, file));
  } catch {
  }
  return value;
}
