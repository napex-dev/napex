import { spawnSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { NODE_FLAGS } from '../src/testpool.ts';
import { main, put } from './cli-process.ts';

const CLASSES = 'force-app/main/default/classes';
const TRIGGERS = 'force-app/main/default/triggers';

const testClass = (name: string, body: string) => `@IsTest class ${name} { @IsTest static void t() { ${body} } }`;

const FILES: Record<string, string> = {
  [`${CLASSES}/Invoices.cls`]: 'public class Invoices { public static Integer total() { return 3; } }',
  [`${CLASSES}/Orders.cls`]: 'public class Orders { public static Integer total() { return Invoices.total(); } }',
  [`${CLASSES}/Lonely.cls`]: 'public class Lonely { }',
  [`${CLASSES}/InvoicesTest.cls`]: testClass('InvoicesTest', 'System.assertEquals(3, Invoices.total());'),
  [`${CLASSES}/InvoiceBatchTest.cls`]: testClass('InvoiceBatchTest', 'System.assertEquals(3, Invoices.total());'),
  [`${CLASSES}/ByNameTest.cls`]: testClass('ByNameTest', "System.assertNotEquals(null, Type.forName('Invoices'));"),
  // Reaches Invoices through Orders, and names it only in a comment.
  [`${CLASSES}/OrdersTest.cls`]: testClass('OrdersTest', '/* Invoices */ System.assertEquals(3, Orders.total());'),
  [`${CLASSES}/ContactTest.cls`]: testClass('ContactTest', "insert new Contact(LastName = 'x');"),
  [`${TRIGGERS}/ContactTrigger.trigger`]: 'trigger ContactTrigger on Contact (before insert) { }',
};

function projectOf(files: Record<string, string> = {}): string {
  const dir = mkdtempSync(join(tmpdir(), 'napex-covering-'));
  put(dir, 'sfdx-project.json', JSON.stringify({ packageDirectories: [{ path: 'force-app', default: true }], sourceApiVersion: '68.0' }));
  for (const [path, body] of Object.entries({ ...FILES, ...files })) put(dir, path, body);
  return dir;
}

const napex = (cwd: string, ...args: string[]) =>
  spawnSync(process.execPath, ['--stack-size=4000', ...NODE_FLAGS, main, 'test', ...args], { cwd, encoding: 'utf8', env: { ...process.env, NAPEX_NO_RC: '1', NO_COLOR: '1' } });

const ran = (stdout: string): string[] => JSON.parse(stdout).classes.map((c: { className: string }) => c.className);

const shared = projectOf();

describe('napex test --covering', () => {
  it('runs the test classes that name the class, in code or in a string, and not those that only reach it', () => {
    const r = napex(shared, '--covering', 'invoices', '--json');
    expect(ran(r.stdout)).toEqual(['ByNameTest', 'InvoiceBatchTest', 'InvoicesTest']);
    expect(JSON.parse(r.stdout).covering).toEqual({ units: ['Invoices'], uncovered: [] });
    expect(r.status).toBe(0);
  });

  it('takes several classes, and a file path relative to the working folder', () => {
    const r = napex(join(shared, CLASSES), '--covering', 'Orders.cls', 'InvoicesTest', '--json');
    expect(ran(r.stdout)).toEqual(['InvoicesTest', 'OrdersTest']);
  });

  it('runs the tests that name the object of a trigger', () => {
    const r = napex(shared, '--covering', `${TRIGGERS}/ContactTrigger.trigger`, '--json');
    expect(ran(r.stdout)).toEqual(['ContactTest']);
  });

  it('exits 1 and says so when no test class names the class', () => {
    const r = napex(shared, '--covering', 'Lonely');
    expect(r.stdout).toContain('No test class names Lonely');
    expect(r.stdout).toContain('napex test --all');
    expect(r.status).toBe(1);
    const json = napex(shared, '--covering', 'Lonely', '--json');
    expect(JSON.parse(json.stdout)).toMatchObject({ covering: { units: ['Lonely'], uncovered: ['Lonely'] }, classes: [] });
    expect(json.status).toBe(1);
  });

  it('names a class no test names next to the ones that ran, and says the selection is partial', () => {
    const r = napex(shared, '--covering', 'Orders', 'Lonely');
    expect(r.stdout).toContain('No test class names Lonely');
    expect(r.stdout).toContain('Only the test classes that name Orders ran');
    expect(r.status).toBe(0);
  });

  it('prints a compile error once, with the test classes it stops', () => {
    const dir = projectOf({ [`${CLASSES}/Invoices.cls`]: 'public class Invoices { public static Integer total() { return missing; } }' });
    const r = napex(dir, '--covering', 'Invoices');
    expect(r.stdout.match(/Variable does not exist: missing/g)).toHaveLength(1);
    expect(r.stdout).toMatch(/stops \d+ test classes?: .*InvoiceBatchTest, InvoicesTest/);
    expect(r.status).toBe(1);
  });

  it('refuses what it cannot select tests for', () => {
    const message = (...args: string[]) => {
      const r = napex(shared, '--covering', ...args);
      expect(r.status).toBe(2);
      return r.stderr;
    };
    expect(message('force-app/main/default/objects/Account/fields/Tier__c.field-meta.xml')).toContain('napex test --all');
    expect(message('Nope')).toContain('no class or trigger Nope');
    expect(message('Invoices', '--all')).toContain('--covering');
    expect(message()).toContain('usage');
  });
});
