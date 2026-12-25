import { existsSync, mkdirSync, mkdtempSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { openProject, parseCacheDir } from '@napex/project';

const CLS = 'public class Widget { public Integer one() { return 1; } }';

function setup(source: string) {
  const dir = mkdtempSync(join(tmpdir(), 'napex-cache-'));
  writeFileSync(join(dir, 'sfdx-project.json'), JSON.stringify({ packageDirectories: [{ path: 'src' }], sourceApiVersion: '68.0' }));
  mkdirSync(join(dir, 'src'));
  writeFileSync(join(dir, 'src', 'Widget.cls'), source);
  return dir;
}
const entries = (dir: string) => readdirSync(parseCacheDir(dir)).filter((f) => !f.startsWith('.'));
const methodReturns = (dir: string) => JSON.stringify(openProject(dir).classes.get('widget')!.decl);

beforeEach(() => {
  process.env.NAPEX_CACHE_DIR = mkdtempSync(join(tmpdir(), 'napex-cache-root-'));
});
afterEach(() => {
  delete process.env.NAPEX_CACHE_DIR;
  delete process.env.NAPEX_NO_CACHE;
});

describe('the parse cache', () => {
  it('parses nothing until a class is used, and writes an entry when it is', () => {
    const dir = setup(CLS);
    const p = openProject(dir);
    expect(existsSync(parseCacheDir(dir))).toBe(false);
    expect(p.classes.get('widget')!.decl?.kind).toBe('Class');
    expect(entries(dir)).toHaveLength(1);
  });

  it('gives the same tree from the cache as from a parse', () => {
    const dir = setup(CLS);
    const fresh = methodReturns(dir);
    expect(entries(dir)).toHaveLength(1);
    expect(methodReturns(dir)).toBe(fresh);
    expect(entries(dir)).toHaveLength(1);
  });

  it('misses when the source changes, so an edit is never served stale', () => {
    const dir = setup(CLS);
    methodReturns(dir);
    writeFileSync(join(dir, 'src', 'Widget.cls'), 'public class Widget { public Integer two() { return 2; } }');
    expect(methodReturns(dir)).toContain('"two"');
    expect(entries(dir)).toHaveLength(2);
  });

  it('treats a damaged entry as a miss', () => {
    const dir = setup(CLS);
    const fresh = methodReturns(dir);
    writeFileSync(join(parseCacheDir(dir), entries(dir)[0]!), '{not json');
    expect(methodReturns(dir)).toBe(fresh);
  });

  it('is off with NAPEX_NO_CACHE', () => {
    const dir = setup(CLS);
    process.env.NAPEX_NO_CACHE = '1';
    methodReturns(dir);
    expect(existsSync(parseCacheDir(dir))).toBe(false);
  });

  it('keeps a syntax error as a parse error, not an entry', () => {
    const dir = setup('public class Widget {');
    const p = openProject(dir);
    expect(p.classes.get('widget')!.parseError).toBeTruthy();
    expect(existsSync(parseCacheDir(dir)) ? entries(dir) : []).toHaveLength(0);
  });
});
