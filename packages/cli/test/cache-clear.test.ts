import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { projectCacheDir } from '@napex/project';
import { NODE_FLAGS } from '../src/testpool.ts';
import { main } from './cli-process.ts';

// The CLI keeps its caches in the user cache folder (NAPEX_CACHE_DIR here), writes nothing into the project, and `cache clear` empties this project's.

const cacheRoot = mkdtempSync(join(tmpdir(), 'napex-cli-cache-'));
process.env.NAPEX_CACHE_DIR = cacheRoot;

function sfdx(): string {
  // The real path, as the CLI sees its working folder.
  const dir = realpathSync(mkdtempSync(join(tmpdir(), 'napex-cli-proj-')));
  mkdirSync(join(dir, 'force-app'));
  writeFileSync(join(dir, 'sfdx-project.json'), JSON.stringify({ packageDirectories: [{ path: 'force-app' }], sourceApiVersion: '68.0' }));
  writeFileSync(
    join(dir, 'force-app', 'WidgetTest.cls'),
    '@IsTest private class WidgetTest { @IsTest static void ok() { System.assertEquals(1, 1); } }',
  );
  return dir;
}
const files = (dir: string) => readdirSync(dir, { recursive: true }).map(String).sort();
const napex = (cwd: string, ...args: string[]) =>
  spawnSync(process.execPath, ['--stack-size=4000', ...NODE_FLAGS, main, ...args], { cwd, encoding: 'utf8', env: { ...process.env, NAPEX_CACHE_DIR: cacheRoot } });

describe('napex cache', () => {
  it('a run writes the cache to the user cache folder, none into the project, and clear removes only this project', () => {
    const a = sfdx();
    const b = sfdx();
    const before = files(a);
    expect(napex(a, 'test', 'WidgetTest', '--json').status).toBe(0);
    expect(napex(b, 'test', 'WidgetTest', '--json').status).toBe(0);
    expect(files(a)).toEqual(before);
    expect(existsSync(projectCacheDir(a))).toBe(true);

    const cleared = napex(a, 'cache', 'clear');
    expect(cleared.status).toBe(0);
    expect(existsSync(projectCacheDir(a))).toBe(false);
    expect(existsSync(projectCacheDir(b))).toBe(true);
  });
});
