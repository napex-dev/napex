import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { NODE_FLAGS } from '../src/testpool.ts';
import { main, put } from './cli-process.ts';

// `napex test --junit <file>`: the JUnit file a CI system reads.

const CLASSES = 'force-app/main/default/classes';

const FILES: Record<string, string> = {
  [`${CLASSES}/Invoices.cls`]: `public class Invoices {
  public static Integer total() {
    return 1;
  }
}`,
  [`${CLASSES}/InvoicesTest.cls`]: `@IsTest class InvoicesTest {
  @IsTest static void adds() {
    System.assertEquals(1, Invoices.total());
  }
  @IsTest static void rounds() {
    System.assertEquals(2, Invoices.total(), 'a "rounded" <total> & \\u0001');
  }
}`,
  [`${CLASSES}/GapTest.cls`]: `@IsTest class GapTest { @IsTest static void t() { Object o = Crypto.nope(); } }`,
};

function projectOf(files: Record<string, string>): string {
  const dir = mkdtempSync(join(tmpdir(), 'napex-junit-'));
  put(dir, 'sfdx-project.json', JSON.stringify({ packageDirectories: [{ path: 'force-app', default: true }], sourceApiVersion: '68.0' }));
  for (const [path, body] of Object.entries(files)) put(dir, path, body);
  return dir;
}

const napex = (cwd: string, args: string[], env: Record<string, string> = { NAPEX_NO_RC: '1' }) =>
  spawnSync(process.execPath, ['--stack-size=4000', ...NODE_FLAGS, main, 'test', ...args], { cwd, encoding: 'utf8', env: { ...process.env, NO_COLOR: '1', ...env } });

const shared = projectOf(FILES);

/** Runs `test` with --junit and reads the file it wrote. */
function junitOf(args: string[], dir = shared) {
  const file = join(dir, 'report.xml');
  rmSync(file, { force: true });
  const r = napex(dir, [...args, '--junit', 'report.xml']);
  return { ...r, xml: existsSync(file) ? readFileSync(file, 'utf8') : '' };
}

/** What a failed method of InvoicesTest has in the file. */
const failedMethod =
  /<testcase classname="InvoicesTest" name="rounds" time="\d+\.\d{3}">\s*<failure message="System\.AssertException: Assertion Failed: a &quot;rounded&quot; &lt;total&gt; &amp; \uFFFD: Expected: 2, Actual: 1" type="System\.AssertException">[^<]*Class\.InvoicesTest\.rounds: line 6, column 1<\/failure>/;

/** A report of a run that could not start: one error that says why. */
const notStarted = (reason: string) =>
  new RegExp(`<testsuites tests="1" failures="0" errors="1" [^>]*>\\s*<testsuite name="napex" [^>]*>\\s*<testcase classname="napex" name="test run" [^>]*>\\s*<error message="[^"]*${reason}[^"]*" type="RunError">`);

/** Where the source of Napex lies: no report may name it. */
const INSTALL = fileURLToPath(new URL('../../..', import.meta.url)).replace(/[\\/]$/, '');

describe('napex test --junit of a run that cannot start', () => {
  /** A folder with an older report, which the run must not leave behind. */
  const stale = (dir: string) => {
    put(dir, 'report.xml', 'an older report');
    return (args: string[], env?: Record<string, string>) => {
      put(dir, 'report.xml', 'an older report');
      const r = napex(dir, [...args, '--junit', 'report.xml'], env);
      return { ...r, xml: readFileSync(join(dir, 'report.xml'), 'utf8') };
    };
  };
  const forms = [['InvoicesTest'], ['--all']];

  it.each(forms)('says why for a bad --seed: %s', (form) => {
    const r = stale(projectOf(FILES))([form, '--seed', 'nowhere']);
    expect(r.xml).toMatch(notStarted('nowhere'));
    expect(r.status).toBe(1);
  });

  it.each(forms)('says why without an sfdx project, and exits 2: %s', (form) => {
    const r = stale(mkdtempSync(join(tmpdir(), 'napex-none-')))([form]);
    expect(r.xml).toMatch(notStarted('sfdx-project\\.json'));
    expect(r.stderr).toContain('sfdx-project.json');
    expect(r.status).toBe(2);
  });

  it('says why for a bad value in the command line or a .napexrc', () => {
    const run = stale(projectOf({ ...FILES, '.napexrc': '--allow-gaps=no\n' }));
    const home = mkdtempSync(join(tmpdir(), 'napex-home-'));
    const rc = run(['--all'], { NAPEX_NO_RC: '', HOME: home, XDG_CONFIG_HOME: home });
    expect(rc.xml).toMatch(notStarted('on or off'));
    expect(rc.status).toBe(2);
    const jobs = run(['--all', '--jobs', 'many']);
    expect(jobs.xml).toMatch(notStarted('--jobs'));
    expect(jobs.status).toBe(2);
  });
});

describe('napex test --junit of a class that is not there', () => {
  it.each([[['Nope']], [['Nope', 'GapTest']]])('names the class plainly, with no stack trace and no path of the install: %s', (args) => {
    const r = junitOf(args);
    expect(r.status).toBe(1);
    expect(r.stdout + r.stderr).toContain('no class Nope in the project');
    expect(r.stdout + r.stderr).not.toMatch(/^\s+at /m);
    expect(r.xml).toContain('no class Nope in the project');
    expect(r.xml).not.toMatch(/^at /m);
    expect(r.xml).not.toContain(INSTALL);
  });
});

describe('napex test --junit', () => {
  it('writes one class with the message, stack trace and time of a failed method, and keeps the normal output', () => {
    const r = junitOf(['InvoicesTest']);
    expect(r.xml).toContain('<testsuite name="InvoicesTest" tests="2" failures="1" errors="0"');
    expect(r.xml).toMatch(/<testcase classname="InvoicesTest" name="adds" time="\d+\.\d{3}"\/>/);
    expect(r.xml).toMatch(failedMethod);
    expect(r.stdout).toContain('1 pass');
    expect(r.stdout).toContain('wrote report.xml');
    expect(r.status).toBe(1);
  });

  it.each(['1', '2'])('writes the same for several classes on %s worker(s), with a Gap as an error', (jobs) => {
    const r = junitOf(['--all', '--jobs', jobs]);
    expect(r.xml).toMatch(failedMethod);
    expect(r.xml).toContain('<testsuite name="GapTest" tests="1" failures="0" errors="1"');
    expect(r.xml).toMatch(/<error message="not implemented: [^"]*nope[^"]*" type="Gap">/);
    expect(r.xml).toMatch(/<testsuites tests="3" failures="1" errors="1" time="\d+\.\d{3}">/);
    expect(r.status).toBe(1);
  });

  it('writes the file for chosen methods and for --covering', () => {
    expect(junitOf(['InvoicesTest.adds']).xml).toContain('<testsuite name="InvoicesTest" tests="1" failures="0" errors="0"');
    expect(junitOf(['--covering', 'Invoices']).xml).toMatch(failedMethod);
  });

  it('writes one error for a class that does not compile or parse, run alone or with others', () => {
    const dir = projectOf({ ...FILES, [`${CLASSES}/BadTest.cls`]: "@IsTest class BadTest { @IsTest static void t() { Integer n = 'one'; } }", [`${CLASSES}/BrokenTest.cls`]: '@IsTest class BrokenTest {' });
    for (const name of ['BadTest', 'BrokenTest']) {
      const error = new RegExp(`<testsuite name="${name}" tests="1" failures="0" errors="1" [^>]*>\\s*<testcase classname="${name}" name="${name}" [^>]*>\\s*<error message="[^"]+" type="CompileError"`);
      expect(junitOf([name], dir).xml).toMatch(error);
      expect(junitOf(['--all'], dir).xml).toMatch(error);
    }
  });

  it('writes an error for a class that is not there', () => {
    const r = junitOf(['NoSuchTest']);
    expect(r.xml).toMatch(/<testsuite name="NoSuchTest" tests="1" failures="0" errors="1"[\s\S]*no class NoSuchTest in the project/);
    expect(r.stderr).toContain('no class NoSuchTest in the project');
    expect(r.status).toBe(1);
  });

  it('creates missing folders, and writes --lcov from the same run', () => {
    napex(shared, ['--all', '--junit', 'out/reports/junit.xml', '--lcov', 'out/reports/lcov.info']);
    expect(readFileSync(join(shared, 'out/reports/junit.xml'), 'utf8')).toContain('<testsuites');
    expect(readFileSync(join(shared, 'out/reports/lcov.info'), 'utf8')).toContain('SF:');
  });

  it('keeps stdout JSON with --json and names the file on stderr', () => {
    for (const args of [['InvoicesTest'], ['InvoicesTest', 'GapTest']]) {
      const r = junitOf([...args, '--json']);
      expect(() => JSON.parse(r.stdout)).not.toThrow();
      expect(r.stderr).toContain('wrote report.xml');
      expect(r.xml).toMatch(failedMethod);
    }
  });

  it('fails the run when the file cannot be written', () => {
    const r = napex(shared, ['InvoicesTest.adds', '--junit', CLASSES]);
    expect(r.stderr).toContain('--junit:');
    expect(r.status).toBe(1);
  });

  it('does not go with --census, and needs a file', () => {
    const r = napex(shared, ['--all', '--census', '--junit', 'report.xml']);
    expect(r.stderr).toContain('--junit does not go with --census');
    expect(r.status).toBe(2);
    expect(napex(shared, ['--all', '--junit=']).status).toBe(2);
  });

  it('is not read from a .napexrc', () => {
    const dir = projectOf({ ...FILES, '.napexrc': '--junit report.xml\n' });
    const home = mkdtempSync(join(tmpdir(), 'napex-home-'));
    const r = napex(dir, ['InvoicesTest'], { NAPEX_NO_RC: '', HOME: home, XDG_CONFIG_HOME: home });
    expect(r.stdout).toContain('1 pass');
    expect(existsSync(join(dir, 'report.xml'))).toBe(false);
  });
});
