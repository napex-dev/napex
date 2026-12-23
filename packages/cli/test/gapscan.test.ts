import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { openProject } from '@napex/project';
import { gapReport } from '../src/format.ts';
import { scanGaps } from '../src/gapscan.ts';

// The static gap scan (docs/explanation/design/language.md). Made-up members (`madeUp...`) stand for what Napex lacks, so a new stdlib method breaks no test here.

const CLASSES = 'force-app/main/default/classes';
function project(classes: Record<string, string>) {
  const dir = mkdtempSync(join(tmpdir(), 'napex-gapscan-'));
  const put = (path: string, body: string) => {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), body);
  };
  put('sfdx-project.json', JSON.stringify({ packageDirectories: [{ path: 'force-app', default: true }], sourceApiVersion: '68.0' }));
  for (const [name, body] of Object.entries(classes)) put(`${CLASSES}/${name}.cls`, body);
  return openProject(dir);
}
const body = (code: string) => ({ Svc: `public class Svc { public static void go(Object o, Account a, Id i, String s) { ${code} } }` });
const missing = (code: string) => scanGaps(project(body(code))).missing.map((m) => m.feature).sort();

describe('missing members', () => {
  it('names a static method, an instance method, a property, a constructor and a class the registry lacks', () => {
    expect(missing('System.madeUpJob(i);')).toEqual(['System.madeUpJob']);
    expect(missing('HttpRequest q; q.madeUpEscape(); a.madeUpCopy();')).toEqual(['HttpRequest.madeUpEscape', 'SObject.madeUpCopy']);
    expect(missing('HttpRequest r = new HttpRequest(); Object x = r.madeUpName;')).toEqual(['HttpRequest.madeUpName']);
    expect(missing('Object x = System.LoggingLevel.MADE_UP;')).toEqual(['LoggingLevel.MADE_UP']);
    expect(missing('Object x = new HttpRequest(1, 2, 3);')).toEqual(['new HttpRequest(3 arguments)']);
  });

  it('names the number of arguments when only that is unknown', () => {
    expect(missing('s.trim(1, 2, 3);')).toEqual(['String.trim(3 arguments)']);
  });

  it('counts one member once, whatever its case, with every place', () => {
    const [m] = scanGaps(project(body('HttpRequest q;\nq.madeUpEscape();\nq.MadeUpEscape();'))).missing;
    expect(m).toMatchObject({ feature: 'HttpRequest.madeUpEscape', count: 2 });
    expect(m!.examples.map((l) => l.line)).toEqual([2, 3]);
  });

  it('leaves out a name Apex does not have on a String or a collection: that is a compile error (docs/explanation/design/language.md)', () => {
    expect(missing('s.madeUpEscape(); new List<String>().madeUpCopy(); new Map<Id, Account>().madeUpCopy();')).toEqual([]);
  });

  it('is silent about what runs though the registry does not list it', () => {
    // An Id has a String's methods, an enum its built-in ones, an interface those of its implementer; a label is a String.
    expect(missing("Object x = i.getSObjectType(); x = LoggingLevel.ERROR.name(); x = LoggingLevel.valueOf('ERROR'); System.Callable c; x = c.call('x', null);")).toEqual([]);
    expect(missing("LoggingLevel l; Object x = l.ordinal(); x = System.Label.Nope.replace('a', 'b'); a.Name.addError('x'); x = a.clone(); x = Account.getSObjectType();")).toEqual([]);
  });

  it('is silent about a class that is an object too: `Site.Name` is a field', () => {
    expect(missing('for (Site x : [SELECT Name FROM Site]) System.debug(x.Name);')).toEqual([]);
  });

  it('counts a property of a class whose members are named by data as unresolved, not missing', () => {
    const scan = scanGaps(project(body('Database.SaveResult r; Object x = r.madeUpName;')));
    expect(scan.missing).toEqual([]);
    expect(scan.nativeUses.unresolved).toBe(1);
  });

  it('counts a call on an unknown type as unresolved, not missing', () => {
    const scan = scanGaps(project(body('System.debug([SELECT Id FROM Account].madeUp());')));
    expect(scan.missing).toEqual([]);
    expect(scan.nativeUses.unresolved).toBe(1);
  });
});

describe('ranking and scope', () => {
  const classes = {
    Near: 'public class Near { public static void go() { System.madeUpNear(); } }',
    Far: 'public class Far { public static void go() { System.madeUpFar(); System.madeUpFar(); } }',
    Middle: 'public class Middle { public static void go() { Far.go(); } }',
    Dead: 'public class Dead { public static void go() { System.madeUpDead(); } }',
    OneTest: '@IsTest class OneTest { @IsTest static void t() { Near.go(); Middle.go(); } }',
    TwoTest: '@IsTest class TwoTest { @IsTest static void t() { Near.go(); } }',
  };

  it('ranks by the test classes that use the code directly, then by those that can reach it', () => {
    const scan = scanGaps(project(classes));
    expect(scan.root).toBeNull();
    expect(scan.missing.map((m) => [m.feature, m.direct, m.reached, m.count])).toEqual([
      ['System.madeUpNear', 2, 2, 1],
      ['System.madeUpFar', 0, 1, 2],
      ['System.madeUpDead', 0, 0, 1],
    ]);
  });

  it('with a test class, keeps to what it reaches', () => {
    expect(scanGaps(project(classes), 'TwoTest').missing.map((m) => m.feature)).toEqual(['System.madeUpNear']);
  });

  it('prints the ranked list and what it cannot tell', () => {
    const text = gapReport(scanGaps(project({ ...classes, Blind: 'public class Blind { void f() { [SELECT Id FROM Account].madeUp(); } }' })), false);
    expect(text).toMatch(/System\.madeUpNear[\s\S]*System\.madeUpFar[\s\S]*System\.madeUpDead/);
    expect(text).toContain('3 features missing');
    expect(text).toContain('the checker cannot tell');
  });
});
