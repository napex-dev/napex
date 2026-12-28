import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { put } from '../../../test/cli-process.ts';
import { napex as run } from '../../../test/command-run.ts';

const CLASSES = 'force-app/main/default/classes';
const TRIGGERS = 'force-app/main/default/triggers';

const testClass = (name: string, body: string) => `@IsTest class ${name} { @IsTest static void t() { ${body} } }`;
const twoMethods = (name: string) => `public class ${name} {
  public static Integer one() {
    return 1;
  }
  public static Integer two() {
    return 2;
  }
}`;

const FILES: Record<string, string> = {
  [`${CLASSES}/Invoices.cls`]: twoMethods('Invoices'),
  [`${CLASSES}/Idle.cls`]: twoMethods('Idle'),
  [`${CLASSES}/InvoicesTest.cls`]: testClass('InvoicesTest', 'System.assertEquals(1, Invoices.one());'),
  [`${CLASSES}/OtherTest.cls`]: testClass('OtherTest', 'System.assert(true);'),
  [`${CLASSES}/Contacts.cls`]: twoMethods('Contacts'),
  [`${TRIGGERS}/Contacts.trigger`]: 'trigger Contacts on Contact (before insert) {\n  Integer n = 1;\n}',
};

function projectOf(files: Record<string, string>): string {
  const dir = mkdtempSync(join(tmpdir(), 'napex-coverage-'));
  put(dir, 'sfdx-project.json', JSON.stringify({ packageDirectories: [{ path: 'force-app', default: true }], sourceApiVersion: '68.0' }));
  for (const [path, body] of Object.entries(files)) put(dir, path, body);
  return dir;
}

const napex = (cwd: string, ...args: string[]) =>
  run(cwd, ['test', ...args]);

const shared = projectOf(FILES);
const rows = (coverage: { units: { name: string; kind: string; covered: number; lines: number; uncovered: number[] }[] }) =>
  coverage.units.map((u) => [u.name, u.kind, u.covered, u.lines, u.uncovered]);

describe('napex test --coverage', () => {
  it('counts every class and trigger of the project with --all, from worker threads too, and keeps the hits out of the classes', async () => {
    const r = await napex(shared, '--all', '--coverage', '--jobs', '2', '--json');
    const json = JSON.parse(r.stdout);
    expect(rows(json.coverage)).toEqual([
      ['Contacts', 'class', 0, 4, [2, 3, 5, 6]],
      ['Idle', 'class', 0, 4, [2, 3, 5, 6]],
      ['Invoices', 'class', 2, 4, [5, 6]],
      ['Contacts', 'trigger', 0, 1, [2]],
    ]);
    expect(json.coverage.total).toEqual({ percent: 15.3, covered: 2, lines: 13 });
    expect(json.classes.map((c: object) => Object.keys(c).includes('coverage'))).toEqual([false, false]);
    expect(r.status).toBe(0);
  });

  it('shows what one test class ran, without a total', async () => {
    const json = JSON.parse((await napex(shared, 'InvoicesTest', '--coverage', '--json')).stdout);
    expect(rows(json.coverage)).toEqual([['Invoices', 'class', 2, 4, [5, 6]]]);
    expect(json.coverage.total).toBeUndefined();
    const text = (await napex(join(shared, CLASSES), 'InvoicesTest.t', '--coverage')).stdout;
    expect(text).toMatch(/coverage\n\s+50\.0%\s+2\/4\s+Invoices\s+Invoices\.cls\n\s+uncovered 5-6[\s\S]*1 test passed/);
  });

  it('holds the file a --covering path names, not the class of the same name', async () => {
    const json = JSON.parse((await napex(shared, '--covering', `${CLASSES}/Invoices.cls`, `${TRIGGERS}/Contacts.trigger`, '--coverage', '--json')).stdout);
    expect(json.coverage.units.map((u: { name: string; kind: string }) => [u.name, u.kind])).toEqual([['Invoices', 'class'], ['Contacts', 'trigger']]);
  });

  it('fails below the minimum, though every test passed, and writes the LCOV file', async () => {
    const r = await napex(shared, '--covering', 'Invoices', '--min-coverage', '75', '--lcov', 'out/cov/lcov.info');
    expect(r.stdout).toContain('coverage 50.0% is below the minimum of 75%: cover 1 more line');
    expect(r.stdout).toContain('out/cov/lcov.info');
    expect(readFileSync(join(shared, 'out/cov/lcov.info'), 'utf8')).toContain(`SF:${CLASSES}/Invoices.cls\nDA:2,1\nDA:3,1\nDA:5,0\n`);
    expect(r.status).toBe(1);
  });

  it('prints only JSON on stdout with --json, and says what it wrote and missed on stderr', async () => {
    const r = await napex(shared, '--covering', 'Invoices', '--min-coverage', '75', '--lcov', 'lcov.info', '--json');
    expect(JSON.parse(r.stdout).coverage.total.percent).toBe(50);
    expect(r.stderr).toContain('below the minimum');
    expect(r.stderr).toContain('lcov.info');
    expect(r.status).toBe(1);
    expect((await napex(shared, '--covering', 'Invoices', '--min-coverage', '50', '--json')).status).toBe(0);
  });

  it('names a class that does not parse, and counts the methods that stopped at a Gap', async () => {
    const dir = projectOf({
      ...FILES,
      [`${CLASSES}/Broken.cls`]: 'public class Broken {',
      [`${CLASSES}/GapTest.cls`]: testClass('GapTest', 'Object o = Crypto.nope();'),
    });
    const r = await napex(dir, '--all', '--coverage');
    expect(r.stderr).toMatch(/coverage leaves out .*Broken\.cls/);
    expect(r.stdout).toContain('1 method stopped at a Gap');
    expect(r.stdout).toContain('Invoices');
  });

  it('fails a minimum when a class cannot be counted, and names it; without a minimum it only warns', async () => {
    const dir = projectOf({ ...FILES, [`${CLASSES}/Broken.cls`]: 'public class Broken {' });
    expect((await napex(dir, '--all', '--coverage')).status).toBe(0);
    const r = await napex(dir, '--all', '--min-coverage', '10');
    expect(r.stdout).toMatch(/minimum of 10%.*Broken\.cls/);
    expect(r.stdout).not.toContain('meets the minimum');
    expect(r.status).toBe(1);
  });

  it('says a minimum was not checked when there are no lines to cover, and exits as the tests did', async () => {
    const none = {
      [`${CLASSES}/Shape.cls`]: 'public interface Shape {}',
      [`${CLASSES}/ShapeTest.cls`]: testClass('ShapeTest', 'System.assert(true);'),
    };
    const r = await napex(projectOf(none), '--all', '--min-coverage', '75');
    expect(r.stdout).toContain('no lines to cover, so the minimum of 75% was not checked');
    expect(r.stdout).not.toContain('meets the minimum');
    expect(r.status).toBe(0);
    expect((await napex(projectOf({ ...none, [`${CLASSES}/RedTest.cls`]: testClass('RedTest', 'System.assert(false);') }), '--all', '--min-coverage', '75')).status).toBe(1);
  });

  it('counts the test classes that crashed or did not compile, as coverage reads lower for them too', async () => {
    const dir = projectOf({ ...FILES, [`${CLASSES}/BadTest.cls`]: testClass('BadTest', "Integer n = 'one';") });
    const report = async (...args: string[]) => JSON.parse((await napex(dir, ...args, '--coverage', '--json')).stdout).coverage;
    expect(await report('--all')).toMatchObject({ stoppedAtGap: 0, crashedOrNotCompiled: 1 });
    expect(await report('BadTest')).toMatchObject({ crashedOrNotCompiled: 1 });
    expect(await report('InvoicesTest')).toMatchObject({ crashedOrNotCompiled: 0 });
    expect((await napex(dir, '--all', '--coverage')).stdout).toContain('1 test class crashed or did not compile: coverage reads lower than it is');
  });

  it("leaves out namespaced source without --include-packages and a package's fakes always, and takes the later of two classes of one name", async () => {
    const dir = projectOf({
      ...FILES,
      'sfdx-project.json': JSON.stringify({ packageDirectories: [{ path: 'force-app', default: true }, { path: 'override' }], sourceApiVersion: '68.0' }),
      'override/classes/Invoices.cls': 'public class Invoices {\n  public static Integer one() {\n    return 1;\n  }\n}',
      'lib/classes/Helper.cls': twoMethods('Helper'),
      'fakes/pkg/Gateway.cls': 'global class Gateway {\n  global static Integer send() {\n    return 1;\n  }\n}',
      'pkg.json': JSON.stringify({ namespace: 'pkg', classes: [] }),
    });
    const units = async (...args: string[]) => {
      const r = await napex(dir, '--all', '--coverage', '--json', '--jobs', '1', '--source', 'lib=lib', '--package', 'pkg.json', '--fakes', 'fakes', ...args);
      return JSON.parse(r.stdout).coverage.units.map((u: { name: string; file: string; lines: number }) => `${u.name} ${u.file} ${u.lines}`);
    };
    const own = await units();
    expect(own).toContain('Invoices override/classes/Invoices.cls 2');
    expect(own.filter((u: string) => /Helper|Gateway|force-app.*Invoices/.test(u))).toEqual([]);
    const all = await units('--include-packages');
    expect(all).toContain('lib.Helper lib/classes/Helper.cls 4');
    expect(all.filter((u: string) => u.includes('Gateway'))).toEqual([]);
  });

  it('refuses a census, a minimum with no total, and a minimum that is no percentage, before any work', async () => {
    const nowhere = mkdtempSync(join(tmpdir(), 'napex-no-project-'));
    const refused = async (...args: string[]) => {
      const r = await napex(nowhere, ...args);
      expect(r.status).toBe(2);
      return r.stderr;
    };
    expect(await refused('--all', '--census', '--coverage')).toContain('--census');
    expect(await refused('InvoicesTest', '--min-coverage', '75')).toContain('--all or --covering');
    expect(await refused('--all', '--min-coverage', '101')).toContain('0 to 100');
    expect(await refused('--all', '--min-coverage=')).toContain('0 to 100');
    expect(await refused('--all', '--lcov=')).toContain('--lcov needs a file');
  });
});
