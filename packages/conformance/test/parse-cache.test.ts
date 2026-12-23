import { mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cacheCaseParses, checkCase, listCases } from '@napex/conformance';
import { setParseCache } from '@napex/parser';

let dir: string;
const entries = () => {
  try {
    return readdirSync(join(dir, 'conformance', 'parse')).filter((f) => !f.startsWith('.'));
  } catch {
    return [];
  }
};
const check = () => {
  const { ms, ...o } = checkCase(listCases('assert/001-passing')[0]!);
  return o;
};

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'napex-case-cache-'));
  vi.stubEnv('NAPEX_CACHE_DIR', dir);
  vi.stubEnv('NAPEX_NO_CACHE', '');
});
afterEach(() => {
  setParseCache(undefined);
  vi.unstubAllEnvs();
  rmSync(dir, { recursive: true, force: true });
});

describe('cacheCaseParses', () => {
  it('gives a case the same outcome uncached, on a first run and from the kept parses', () => {
    const uncached = check();
    expect(uncached.status).toBe('pass');
    cacheCaseParses();
    expect(check()).toEqual(uncached);
    expect(entries().length).toBeGreaterThan(0);
    // Setting the cache again drops what this process holds, so the parses come from the folder.
    cacheCaseParses();
    expect(check()).toEqual(uncached);
  });

  it('parses again when a kept entry is damaged', () => {
    cacheCaseParses();
    const first = check();
    for (const f of entries()) writeFileSync(join(dir, 'conformance', 'parse', f), '{not json');
    cacheCaseParses();
    expect(check()).toEqual(first);
  });

  it('keeps nothing with NAPEX_NO_CACHE', () => {
    vi.stubEnv('NAPEX_NO_CACHE', '1');
    cacheCaseParses();
    check();
    expect(entries()).toEqual([]);
  });
});
