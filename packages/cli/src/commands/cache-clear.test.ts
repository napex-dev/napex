import { existsSync, mkdirSync, mkdtempSync, readdirSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { projectCacheDir } from '@napex/project';
import { napex as run } from '../../test/command-run.ts';

const cacheRoot = mkdtempSync(join(tmpdir(), 'napex-cli-cache-'));
process.env.NAPEX_CACHE_DIR = cacheRoot;

function sfdx(): string {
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
const napex = (cwd: string, ...args: string[]) => run(cwd, args);

describe('napex cache', () => {
  it('a run writes the cache to the user cache folder, none into the project, and clear removes only this project', async () => {
    const a = sfdx();
    const b = sfdx();
    const before = files(a);
    expect((await napex(a, 'test', 'WidgetTest', '--json')).status).toBe(0);
    expect((await napex(b, 'test', 'WidgetTest', '--json')).status).toBe(0);
    expect(files(a)).toEqual(before);
    expect(existsSync(projectCacheDir(a))).toBe(true);

    const cleared = await napex(a, 'cache', 'clear');
    expect(cleared.status).toBe(0);
    expect(existsSync(projectCacheDir(a))).toBe(false);
    expect(existsSync(projectCacheDir(b))).toBe(true);
  });
});
