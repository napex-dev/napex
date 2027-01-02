import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { put } from '../../../test/cli-process.ts';
import { napex as run } from '../../../test/command-run.ts';

const CLASSES = 'force-app/main/default/classes';

const dir = mkdtempSync(join(tmpdir(), 'napex-timeout-'));
put(dir, 'sfdx-project.json', JSON.stringify({ packageDirectories: [{ path: 'force-app', default: true }], sourceApiVersion: '68.0' }));
put(dir, `${CLASSES}/LoopTest.cls`, '@IsTest class LoopTest {\n@IsTest static void endless() {\nwhile (true) {}\n}\n@IsTest static void short() {}\n}');
put(dir, `${CLASSES}/OtherTest.cls`, '@IsTest class OtherTest { @IsTest static void t() {} }');

const napex = (...args: string[]) => run(dir, args, { NAPEX_NO_RC: '1' });
const STOPPED = 'Napex stopped this test after 0.2 s';

describe('--timeout', () => {
  it.each([[['LoopTest']], [['--all']]])('names the stopped test and its line, and fails the run of %j', async (words) => {
    const { stdout, status } = await napex('test', ...words, '--timeout', '0.2', '--allow-gaps');
    expect(status).toBe(1);
    expect(stdout).toMatch(/✗ (LoopTest › )?endless/);
    expect(stdout).toContain(STOPPED);
    expect(stdout).toContain(`${CLASSES}/LoopTest.cls:3`);
    expect(stdout).toMatch(/1 failed · \d passed/);
  });

  it('is in --json and --junit', async () => {
    const { stdout, status } = await napex('test', '--all', '--timeout', '0.2', '--json', '--junit', 'out.xml');
    expect(status).toBe(1);
    const report = JSON.parse(stdout);
    expect(report.summary.methods).toMatchObject({ total: 3, pass: 2, fail: 1 });
    expect(report.classes[0].methods[0]).toMatchObject({ name: 'endless', outcome: 'Fail', timedOut: true, message: expect.stringContaining(STOPPED), stackTrace: 'Class.LoopTest.endless: line 3, column 1' });
    const junit = readFileSync(join(dir, 'out.xml'), 'utf8');
    expect(junit).toContain('tests="3" failures="0" errors="1"');
    expect(junit).toMatch(new RegExp(`<testcase classname="LoopTest" name="endless"[^>]*>\\n\\s*<error message="${STOPPED}[^"]*" type="Timeout">`));
  });

  it('may stand in a .napexrc and be turned off', async () => {
    put(dir, '.napexrc', '--timeout 0.2\n');
    const empty = mkdtempSync(join(tmpdir(), 'napex-home-'));
    const withFile = (...args: string[]) => run(dir, args, { HOME: empty, USERPROFILE: empty, XDG_CONFIG_HOME: empty, NAPEX_NO_RC: '' });
    expect((await withFile('test', 'LoopTest')).stdout).toContain(STOPPED);
    expect((await withFile('test', 'OtherTest', '--timeout', 'off')).status).toBe(0);
  });

  it.each(['0', '-1', 'soon', '1e3'])('refuses %s', async (value) => {
    const refused = await napex('test', 'LoopTest', `--timeout=${value}`);
    expect(refused.status).toBe(2);
    expect(refused.stderr).toContain(`--timeout needs a number of seconds above 0, or off, got ${value}`);
  });
});
