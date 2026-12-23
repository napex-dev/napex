import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import * as runtime from '@napex/runtime';
import { runTargets } from '../src/testpool.ts';
import { featureOf, isTestClass, openSession, summarize, type ClassResult } from '../src/testrun.ts';

vi.mock('@napex/runtime', async (original) => ({ ...(await original<typeof import('@napex/runtime')>()), runtimeFactory: vi.fn((await original<typeof import('@napex/runtime')>()).runtimeFactory) }));

const dir = mkdtempSync(join(tmpdir(), 'napex-testrun-'));
const classes = join(dir, 'force-app', 'main', 'default', 'classes');
const cls = (name: string, body: string) => writeFileSync(join(classes, `${name}.cls`), body);

beforeAll(() => {
  mkdirSync(classes, { recursive: true });
  writeFileSync(join(dir, 'sfdx-project.json'), JSON.stringify({ packageDirectories: [{ path: 'force-app', default: true }], sourceApiVersion: '68.0' }));
  cls('Counter', 'public class Counter { public static Integer n = 0; }');
  cls('Job', 'public class Job implements Queueable { public void execute(QueueableContext c) { Counter.n = 9; } }');
  // Both classes assert a fresh start, then dirty everything a class can leave behind.
  const dirty = (name: string) => `@IsTest
private class ${name} {
  @IsTest static void startsFresh() {
    System.assertEquals(0, Counter.n, 'static variable');
    System.assertEquals(0, Limits.getQueueableJobs(), 'limits and async queue');
    Counter.n = 5;
    System.enqueueJob(new Job());
  }
}`;
  cls('FirstTest', dirty('FirstTest'));
  cls('SecondTest', dirty('SecondTest'));
  cls('NotImplementedTest', `@IsTest private class NotImplementedTest { @IsTest static void a() { Object o = Crypto.nope(); } @IsTest static void b() { System.assert(true); } }`);
  cls('FailingTest', `@IsTest private class FailingTest { @IsTest static void a() { System.assert(false, 'no'); } }`);
});

const opts = { folder: dir };

/** A result without its times, which differ from run to run. */
const untimed = (r: ClassResult): ClassResult => ({ ...r, ms: 0, methods: r.methods.map((m) => ({ ...m, ms: 0 })) });

describe('test discovery', () => {
  it('finds @IsTest classes only', () => {
    expect(isTestClass('@IsTest\nprivate class A {}')).toBe(true);
    expect(isTestClass('// @IsTest\npublic class A {}')).toBe(false);
    expect(openSession(opts).discover()).toEqual(['FailingTest', 'FirstTest', 'NotImplementedTest', 'SecondTest']);
  });
});

describe('isolation', () => {
  it('starts every class from a fresh state, however many ran before it, in any order', () => {
    const s = openSession(opts);
    for (const order of [['FirstTest', 'SecondTest', 'FirstTest'], ['SecondTest', 'FirstTest']]) {
      for (const t of order) expect(s.run(t).methods).toEqual([{ name: 'startsFresh', outcome: 'Pass', message: null, stackTrace: null, ms: expect.any(Number) }]);
    }
  });

  it('gives the same results in one session as in a session per class', () => {
    const shared = openSession(opts);
    const names = shared.discover();
    const together = names.map((n) => shared.run(n));
    const apart = names.map((n) => openSession(opts).run(n));
    expect(together.map(untimed)).toEqual(apart.map(untimed));
  });

  it('gives the same results on worker threads as in this process', async () => {
    const names = openSession(opts).discover();
    const serial = await runTargets(opts, names, 1, () => {});
    const parallel = await runTargets(opts, names, 3, () => {});
    const sorted = (rs: typeof serial) => rs.map(untimed).sort((a, b) => a.className.localeCompare(b.className));
    expect(sorted(parallel)).toEqual(sorted(serial));
  }, 60_000);
});

describe('crash containment', () => {
  it('reports an internal error as that class\'s error and goes on', async () => {
    const real = vi.mocked(runtime.runtimeFactory).getMockImplementation()!;
    // The first runtime the run makes fails; the ones after it are real.
    vi.mocked(runtime.runtimeFactory).mockImplementationOnce((options) => {
      const make = real(options);
      let first = true;
      return (warn) => {
        if (!first) return make(warn);
        first = false;
        throw new RangeError('Maximum call stack size exceeded');
      };
    });
    const seen: string[] = [];
    const results = await runTargets(opts, ['FirstTest', 'SecondTest'], 1, (r) => seen.push(`${r.className}:${r.status}`));
    expect(seen).toEqual(['FirstTest:crash', 'SecondTest:pass']);
    expect(results[0]!.error?.message).toBe('RangeError: Maximum call stack size exceeded');
    expect(results[0]!.error?.frames.length).toBeGreaterThan(0);
  });

  it('reports a class that is not there, and one that is not a test class, without throwing', () => {
    const s = openSession(opts);
    expect(s.run('Missing').status).toBe('crash');
    expect(s.run('Counter').error?.message).toMatch(/not a test class/);
  });
});

describe('results and summary', () => {
  it('sorts classes into passing, failing and blocked, and ranks gaps by classes blocked', () => {
    const s = openSession(opts);
    const results = s.discover().map((n) => s.run(n));
    const by = Object.fromEntries(results.map((r) => [r.className, r.status]));
    expect(by).toEqual({ FailingTest: 'fail', FirstTest: 'pass', NotImplementedTest: 'not-implemented', SecondTest: 'pass' });
    const sum = summarize(results);
    expect(sum).toMatchObject({ classes: 4, passing: 2, failing: 1, notImplemented: 1, methods: { total: 5, pass: 3, fail: 1, notImplemented: 1 } });
    expect(sum.gaps).toHaveLength(1);
    expect(sum.gaps[0]!.classes).toBe(1);
  });

  it('names a feature without its location or Id literals', () => {
    expect(featureOf("not implemented: an Id field set to 'a1B000000000002', which is no 18-character Id (/x/Foo.cls:12:3)")).toBe("an Id field set to '<id>', which is no 18-character Id");
  });
});
