import { existsSync, mkdirSync, mkdtempSync, readdirSync, realpathSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { clearProjectCache, openProject, projectCacheDir } from '@napex/project';

const CLS = 'public class Widget { public Integer one() { return 1; } }';
let cacheRoot: string;

function sfdx(): string {
  const dir = mkdtempSync(join(tmpdir(), 'napex-loc-'));
  mkdirSync(join(dir, 'force-app'));
  writeFileSync(join(dir, 'sfdx-project.json'), JSON.stringify({ packageDirectories: [{ path: 'force-app' }], sourceApiVersion: '68.0' }));
  writeFileSync(join(dir, 'force-app', 'Widget.cls'), CLS);
  return dir;
}
const files = (dir: string): string[] => readdirSync(dir, { recursive: true }).map(String);

beforeEach(() => {
  cacheRoot = mkdtempSync(join(tmpdir(), 'napex-cache-root-'));
  process.env.NAPEX_CACHE_DIR = cacheRoot;
});
afterEach(() => {
  delete process.env.NAPEX_CACHE_DIR;
  delete process.env.NAPEX_NO_CACHE;
});

describe('where the caches live', () => {
  it('a run writes the parse cache to the user cache folder and nothing under the project', () => {
    const dir = sfdx();
    const before = files(dir);
    openProject(dir).classes.get('widget')!.decl;
    expect(files(dir)).toEqual(before);
    expect(readdirSync(join(projectCacheDir(dir), 'parse')).filter((f) => !f.startsWith('.'))).toHaveLength(1);
  });

  it('keeps one folder per project', () => {
    expect(projectCacheDir(sfdx())).not.toBe(projectCacheDir(sfdx()));
  });

  it('a link to the project and the project itself share one cache folder (macOS /var is /private/var)', () => {
    const dir = sfdx();
    const link = join(mkdtempSync(join(tmpdir(), 'napex-link-')), 'linked');
    symlinkSync(realpathSync(dir), link);
    expect(projectCacheDir(link)).toBe(projectCacheDir(realpathSync(dir)));
  });

  it('clearing removes this project cache only', () => {
    const a = sfdx();
    const b = sfdx();
    openProject(a).classes.get('widget')!.decl;
    openProject(b).classes.get('widget')!.decl;
    clearProjectCache(a);
    expect(existsSync(projectCacheDir(a))).toBe(false);
    expect(existsSync(projectCacheDir(b))).toBe(true);
  });

  it('NAPEX_NO_CACHE writes no parse cache', () => {
    const dir = sfdx();
    process.env.NAPEX_NO_CACHE = '1';
    openProject(dir).classes.get('widget')!.decl;
    expect(existsSync(join(projectCacheDir(dir), 'parse'))).toBe(false);
  });
});
