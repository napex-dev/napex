import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { napex } from './command-run.ts';
import { put } from './cli-process.ts';

const project = () => {
  const dir = mkdtempSync(join(tmpdir(), 'napex-refusals-'));
  put(dir, 'sfdx-project.json', JSON.stringify({ packageDirectories: [{ path: 'force-app', default: true }], sourceApiVersion: '68.0' }));
  put(dir, 'force-app/main/default/classes/Ok.cls', 'public class Ok {}');
  put(dir, 's.apex', 'System.debug(1);');
  return dir;
};

const refused = async (args: string[], message: string) => {
  const r = await napex(project(), args);
  expect([r.status, r.stderr.trim()], args.join(' ')).toEqual([2, expect.stringContaining(message)]);
};

describe('a mistyped path or name', () => {
  it('is refused with a message and exit 2', async () => {
    await refused(['run', '.'], 'cannot read the script .');
    await refused(['run', 'nope.apex'], 'cannot read the script nope.apex');
    await refused(['run', 's.apex', '--package', 'sfdx-project.json'], 'is not a package signatures file');
    await refused(['conformance', 'new', 'nope', 'x'], 'no area "nope"');
    await refused(['conformance', 'new', 'dml', 'Bad_Name'], 'lower-case words joined by dashes');
  });
});

describe('the command line', () => {
  it('prints usage and the version with exit 0 when asked', async () => {
    for (const args of [['--help'], ['help'], ['test', '--help'], ['-h'], ['--version']]) expect((await napex(project(), args)).status, args.join(' ')).toBe(0);
    expect((await napex(project(), ['test', '--help'])).stdout).not.toContain('napex run <script.apex>');
    expect((await napex(project(), ['--version'])).stdout.trim()).toBe((JSON.parse(readFileSync(new URL('../../../package.json', import.meta.url), 'utf8')) as { version: string }).version);
  });

  it('refuses words and flags it would otherwise leave out', async () => {
    await refused(['run', 's.apex', 'extra.apex'], 'extra.apex is one too many');
    await refused(['run', 's.apex', '-v'], 'unknown flag -v');
    await refused(['gaps', 'Ok', 'extra'], 'extra is one too many');
    await refused(['cache', 'clear', 'extra'], 'extra is one too many');
    await refused(['check', '--recursive'], '--recursive goes with --fetch-missing');
    await refused(['check', '--target-org', 'x'], '--target-org goes with --fetch-missing');
    await refused(['preview', '--width', '5'], 'from 100 to 65535, got 5');
    await refused(['preview', '--port', '99999'], 'from 0 to 65535, got 99999');
  });
});
