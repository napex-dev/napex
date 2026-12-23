import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { cliArgs, put } from './cli-process.ts';

// `napex test --allow-gaps` (docs/adr/0057): a team chooses whether a Gap fails its run.

const CLASSES = 'force-app/main/default/classes';

const FILES: Record<string, string> = {
  [`${CLASSES}/PassTest.cls`]: '@IsTest class PassTest { @IsTest static void t() { System.assert(true); } }',
  [`${CLASSES}/GapTest.cls`]: `@IsTest class GapTest {
  @IsTest static void gap() { Object o = Crypto.nope(); }
  @IsTest static void works() { System.assert(true); }
}`,
};

function projectOf(files: Record<string, string>): string {
  const dir = mkdtempSync(join(tmpdir(), 'napex-gaps-'));
  put(dir, 'sfdx-project.json', JSON.stringify({ packageDirectories: [{ path: 'force-app', default: true }], sourceApiVersion: '68.0' }));
  for (const [path, body] of Object.entries(files)) put(dir, path, body);
  return dir;
}

const napex = (cwd: string, args: string[], env: Record<string, string> = { NAPEX_NO_RC: '1' }) =>
  spawnSync(process.execPath, [...cliArgs(), ...args],{ cwd, encoding: 'utf8', env: { ...process.env, NO_COLOR: '1', ...env } });

/** An environment that reads the project's .napexrc and no file of the machine's own. */
function rcEnv(): Record<string, string> {
  const home = mkdtempSync(join(tmpdir(), 'napex-home-'));
  return { NAPEX_NO_RC: '', HOME: home, XDG_CONFIG_HOME: home };
}

const shared = projectOf(FILES);
const test = (args: string[], dir = shared, env?: Record<string, string>) => napex(dir, ['test', ...args], env);

/** What a run printed, without the times, which differ from run to run. */
const untimed = (text: string) => text.replace(/<?\d+(\.\d+)? (ms|s)\b/g, '- ms').replace(/"ms": \d+(\.\d+)?/g, '"ms": -');

describe('napex test --allow-gaps', () => {
  it.each([
    ['one class', ['GapTest']],
    ['several classes', ['GapTest', 'PassTest']],
    ['all classes on 2 workers', ['--all', '--jobs', '2']],
  ])('exits 0 when the only problems are Gaps, for %s', (_, args) => {
    expect(test(args).status).toBe(1);
    expect(test([...args, '--allow-gaps']).status).toBe(0);
  });

  it.each([
    ['a failed test', 'BadTest', "@IsTest class BadTest { @IsTest static void t() { System.assert(false); } @IsTest static void gap() { Object o = Crypto.nope(); } }"],
    ['a compile error', 'BadTest', "@IsTest class BadTest { @IsTest static void t() { Integer n = 'one'; } }"],
    ['a parse error', 'BadTest', '@IsTest class BadTest {'],
  ])('still fails on %s, alone or with others', (_, name, body) => {
    const dir = projectOf({ ...FILES, [`${CLASSES}/${name}.cls`]: body });
    expect(test([name, '--allow-gaps'], dir).status).toBe(1);
    expect(test(['--all', '--allow-gaps'], dir).status).toBe(1);
  });

  it('still fails on a class that is not there', () => {
    expect(test(['NoSuchTest', '--allow-gaps']).status).toBe(1);
    expect(test(['GapTest', 'NoSuchTest', '--allow-gaps']).status).toBe(1);
  });

  it('gives a class without test methods the same verdict alone and with others', () => {
    const dir = projectOf({ ...FILES, [`${CLASSES}/EmptyTest.cls`]: '@IsTest class EmptyTest {}' });
    expect(test(['EmptyTest'], dir).status).toBe(1);
    expect(test(['EmptyTest', 'PassTest'], dir).status).toBe(1);
  });

  it('still fails on a missed --min-coverage', () => {
    const dir = projectOf({ ...FILES, [`${CLASSES}/Unused.cls`]: 'public class Unused {\n  public static Integer one() {\n    return 1;\n  }\n}' });
    const r = test(['--all', '--allow-gaps', '--min-coverage', '75'], dir);
    expect(r.stdout).toContain('75%');
    expect(r.status).toBe(1);
  });

  it('shows a Gap as skipped in the JUnit file, and as an error without the flag', () => {
    for (const args of [['GapTest'], ['GapTest', 'PassTest']]) {
      const xmlOf = (flags: string[]) => {
        test([...args, ...flags, '--junit', 'report.xml']);
        return readFileSync(join(shared, 'report.xml'), 'utf8');
      };
      expect(xmlOf([])).toMatch(/<error message="not implemented: [^"]*nope[^"]*" type="Gap">/);
      const allowed = xmlOf(['--allow-gaps']);
      expect(allowed).toMatch(/<skipped message="not implemented: [^"]*nope[^"]*" type="Gap">/);
      expect(allowed).toMatch(/<testsuite name="GapTest" tests="2" failures="0" errors="0" skipped="1"/);
    }
  });

  it('prints the same counts with and without the flag', () => {
    // One worker: with more, the class lines come in the order the classes finish.
    for (const args of [['GapTest'], ['GapTest', 'PassTest', '--jobs', '1']]) {
      for (const output of [[], ['--json']]) {
        const without = untimed(test([...args, ...output]).stdout);
        expect(without).toMatch(/not implemented|notImplemented/);
        expect(untimed(test([...args, ...output, '--allow-gaps']).stdout)).toBe(without);
      }
    }
  });

  it('is on with =on or =true, and off with =off or =false', () => {
    for (const on of ['--allow-gaps=on', '--allow-gaps=true']) expect(test(['GapTest', on]).status).toBe(0);
    for (const off of ['--allow-gaps=off', '--allow-gaps=false']) {
      expect(test(['GapTest', off]).status).toBe(1);
      expect(test(['GapTest', 'PassTest', off]).status).toBe(1);
    }
  });

  it('can be turned off in a .napexrc, and the command line overrides the file either way', () => {
    const env = rcEnv();
    for (const line of ['--allow-gaps=off', '--allow-gaps off', '--allow-gaps=false']) {
      const dir = projectOf({ ...FILES, '.napexrc': `${line}\n` });
      expect(test(['GapTest'], dir, env).status).toBe(1);
      expect(test(['GapTest', '--allow-gaps'], dir, env).status).toBe(0);
    }
    const on = projectOf({ ...FILES, '.napexrc': '--allow-gaps=on\n' });
    expect(test(['GapTest'], on, env).status).toBe(0);
    expect(test(['GapTest', '--allow-gaps=off'], on, env).status).toBe(1);
  });

  it('refuses a value that is neither on nor off, on the command line and in a .napexrc', () => {
    const line = test(['GapTest', '--allow-gaps=no']);
    const file = test(['GapTest'], projectOf({ ...FILES, '.napexrc': '--allow-gaps=no\n' }), rcEnv());
    for (const r of [line, file, test(['PassTest', '--all=maybe'])]) {
      expect(r.stderr).toMatch(/on or off, got (no|maybe)/);
      expect(r.status).toBe(2);
    }
    // A switch of the project follows the same rule.
    expect(test(['PassTest', '--middle-names=maybe']).status).toBe(2);
  });

  it('is read from a .napexrc, and ignored there by a command that does not take it', () => {
    const dir = projectOf({ ...FILES, '.napexrc': '--allow-gaps\n', 'hello.apex': "System.debug('hello');" });
    const env = rcEnv();
    for (const args of [['GapTest'], ['GapTest', 'PassTest']]) expect(test([...args, '--junit', 'report.xml'], dir, env).status).toBe(0);
    expect(readFileSync(join(dir, 'report.xml'), 'utf8')).toContain('<skipped');
    const run = napex(dir, ['run', 'hello.apex'], env);
    expect(run.stdout).toContain('hello');
    expect(run.status).toBe(0);
  });
});
