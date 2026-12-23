import { describe, expect, it } from 'vitest';
import { TestRunError, createRuntime, runtimeFactory } from '@napex/runtime';
import { stdlib } from '@napex/stdlib';

// What the org does is checked by the conformance test cases (tests/*.cls);
// these cover what the org cannot show: picking methods, errors, gaps.
const runtimeWith = (...sources: string[]) => {
  const rt = createRuntime({ plugins: stdlib });
  for (const s of sources) rt.loadClass(s);
  return rt;
};

const TEST = `@IsTest
private class T {
  static Integer n = 0;
  @IsTest static void b() { n++; System.assertEquals(1, n); }
  @IsTest static void a() { n++; System.assertEquals(1, n); }
  static testMethod void c() { System.debug('c'); }
  static void helper() {}
}`;

describe('runTests', () => {
  it('runs every test method in name order, each with fresh statics', () => {
    const run = runtimeWith(TEST).runTests('t');
    expect(run.className).toBe('T');
    expect(run.methods.map((m) => [m.name, m.outcome])).toEqual([['a', 'Pass'], ['b', 'Pass'], ['c', 'Pass']]);
    expect(run.methods[2]!.debug).toEqual([{ line: 6, level: 'DEBUG', message: 'c' }]);
  });

  it('ends a test that waits by reading the clock without waiting the time out', () => {
    const [m] = runtimeWith(`@IsTest class W { @IsTest static void m() {
      Long start = System.currentTimeMillis();
      while (System.now().getTime() < start + 3600000) {}
      System.assert(Datetime.now().getTime() >= start + 3600000);
    } }`).runTests('W').methods;
    expect(m!.outcome).toBe('Pass');
    expect(m!.ms).toBeLessThan(60_000);
  });

  it('runs one source among different classes: what a name meant in one run is not kept for the next', () => {
    const make = runtimeFactory({ plugins: stdlib });
    const test = `@IsTest private class T { @IsTest static void m() { System.assertEquals('EXPECTED', new Helper().name() + Helper.count); } }`;
    const run = (helper: string, expected: string) => {
      const rt = make();
      rt.loadClass(helper, 'Helper.cls');
      rt.loadClass(test.replace('EXPECTED', expected), 'T.cls');
      return rt.runTests('T').methods.map((m) => m.message ?? m.outcome);
    };
    const a = `public class Helper { public static Integer count = 1; public String name() { return 'a'; } }`;
    const b = `public class Helper { public static Integer count = 2; public virtual class Inner {} public String name() { return 'b'; } }`;
    for (const _ of [1, 2]) {
      expect(run(a, 'a1')).toEqual(['Pass']);
      expect(run(b, 'b2')).toEqual(['Pass']);
      // The same test source over the other helper: it must see that one.
      expect(run(b, 'a1')[0]).toMatch(/Expected: a1, Actual: b2/);
    }
  });

  it('runs only the methods asked for, by any case', () => {
    expect(runtimeWith(TEST).runTests('T', ['B']).methods.map((m) => m.name)).toEqual(['b']);
  });

  it('refuses a missing class, a class without @IsTest, and a method that is not a test', () => {
    const rt = runtimeWith(TEST, 'public class Plain {}');
    expect(() => rt.runTests('Nope')).toThrow(TestRunError);
    expect(() => rt.runTests('Plain')).toThrow(/not a test class/);
    expect(() => rt.runTests('T', ['helper'])).toThrow(/no test method helper/);
  });

  it('runs SeeAllData=true on the class against the seed, empty without one', () => {
    const rt = runtimeWith(`@IsTest(SeeAllData=true) class S { @IsTest static void m() {} }`);
    const [m] = rt.runTests('S').methods;
    expect(m!.outcome).toBe('Pass');
    expect(m!.seeAllData).toBe(true);
  });

  it('reports a test class that extends another as a gap', () => {
    const rt = runtimeWith(`@IsTest public virtual class Base { @IsTest static void shared() {} }`, `@IsTest class Child extends Base { @IsTest static void own() {} }`);
    expect(rt.runTests('Child').methods[0]!.notImplemented).toMatch(/extends another/);
  });

  it('reports a gap in a test method as not implemented, not as a failure message', () => {
    const rt = runtimeWith(`@IsTest class G { @IsTest static void m() { Account a = new Account(); } }`);
    const [m] = rt.runTests('G').methods;
    expect(m!.notImplemented).toBeTruthy();
    expect(m!.message).toBeNull();
  });
});

// Async jobs (docs/explanation/design/tests.md). The org's behaviour is in tests/Tst_Future, Tst_Queueable, Tst_Batch, Tst_Schedule.
describe('async jobs', () => {
  const JOBS = `public class Jobs {
  public static Boolean ran = false;
  public static String seen;
  @future public static void go() { ran = true; }
  @future public static void boom() { Integer x = 1 / 0; }
  public class Shared implements Queueable {
    public List<Integer> a = new List<Integer>();
    public List<Integer> b;
    public void execute(QueueableContext ctx) { a.add(1); seen = String.valueOf(b); }
  }
}`;

  it('never runs a job queued by anonymous Apex, which is no test', () => {
    const r = runtimeWith(JOBS).runAnonymous('Jobs.go(); System.debug(Jobs.ran); System.debug(Test.isRunningTest());');
    expect(r.debug.map((d) => d.message)).toEqual(['false', 'false']);
  });

  it('gives a Queueable a copy that keeps shared references shared', () => {
    const rt = runtimeWith(JOBS, `@IsTest class Q { @IsTest static void m() {
      Jobs.Shared job = new Jobs.Shared();
      job.b = job.a;
      Test.startTest();
      System.enqueueJob(job);
      Test.stopTest();
      System.assertEquals('(1)', Jobs.seen, 'the copy shares its list');
      System.assertEquals(0, job.a.size(), 'the original is untouched');
    } }`);
    expect(rt.runTests('Q').methods[0]).toMatchObject({ outcome: 'Pass' });
  });

  it('runs a job @TestSetup queued when setup ends: its failure fails every method', () => {
    const rt = runtimeWith(JOBS, `@IsTest class S { @TestSetup static void setup() { Jobs.boom(); } @IsTest static void m() {} }`);
    expect(rt.runTests('S').methods[0]).toMatchObject({ outcome: 'Fail', message: 'System.MathException: Divide by 0' });
  });

  it('reports a bind variable in SOQL given as a string that is not a plain name as a gap', () => {
    const r = runtimeWith().runAnonymous(`List<String> a = new List<String>{'x'}; Database.query('SELECT Id FROM Account WHERE Name = :a[0]');`);
    expect(r.notImplemented?.toString()).toMatch(/not a plain name/);
  });
});
