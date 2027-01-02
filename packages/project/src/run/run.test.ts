// The run of a project, assembled once and asked for runtimes: what the test and run commands both see.

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { assembleRun, openProject, readOrgData } from '@napex/project';

const root = mkdtempSync(join(tmpdir(), 'napex-run-'));
afterAll(() => rmSync(root, { recursive: true, force: true }));

function write(path: string, text: string): void {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), text);
}

write('sfdx-project.json', JSON.stringify({ packageDirectories: [{ path: 'force-app' }] }));
write('force-app/classes/Greeter.cls', `public class Greeter { public static String greet() { return System.Label.Greeting; } }`);
write('force-app/labels/CustomLabels.labels-meta.xml', `<?xml version="1.0" encoding="UTF-8"?><CustomLabels xmlns="http://soap.sforce.com/2006/04/metadata"><labels><fullName>Greeting</fullName><value>Hi</value></labels></CustomLabels>`);
write(
  'force-app/classes/GreeterTest.cls',
  `@IsTest public class GreeterTest {
    @IsTest static void unseeded() { System.assertEquals('Hi', Greeter.greet()); System.assertEquals(0, [SELECT COUNT() FROM Account]); }
    @IsTest(SeeAllData=true) static void seeded() { System.assertEquals(1, [SELECT COUNT() FROM Account]); }
  }`,
);
write('seed/Account.csv', 'Name\nAcme\n');

const project = openProject(root);
const seed = readOrgData(project, join(root, 'seed')).records;

describe('assembleRun', () => {
  it('loads what a test class reaches, with the labels and the seed behind SeeAllData', () => {
    const run = assembleRun(project, { seed });
    expect(run.orgData.map((r) => r.sobject)).toEqual(['Account']);
    const result = run.forClass('GreeterTest', () => {}).runTests('GreeterTest');
    expect(result.methods.map((m) => [m.name, m.message])).toEqual([
      ['seeded', null],
      ['unseeded', null],
    ]);
  });

  it('stops on Map.putAll(List) of aggregate rows whose Id is a number', () => {
    const script = `new Map<String, SObject>().putAll([SELECT COUNT(Name) Id FROM Account]);`;
    expect(assembleRun(project, { seed }).forScript(script, () => {}).runAnonymous(script).notImplemented).toContain('Map<String, X>.putAll(List) with a row whose Id is of type Integer');
  });

  it('loads what a script reaches, and gives each call a runtime of its own', () => {
    const run = assembleRun(project, { seed });
    const script = `insert new Account(Name = Greeter.greet()); System.debug([SELECT COUNT() FROM Account]);`;
    for (let i = 0; i < 2; i++) expect(run.forScript(script, () => {}).runAnonymous(script).debug.map((d) => d.message)).toEqual(['2']);
  });
});
