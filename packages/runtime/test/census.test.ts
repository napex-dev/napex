import { describe, expect, it } from 'vitest';
import { createRuntime } from '@napex/runtime';
import { stdlib } from '@napex/stdlib';

// docs/explanation/design/tests.md: a census run goes on past a Gap and reports it, and a method that did is never a pass.
const GAP = 'Integer.valueOf of an Object that is a Ref';
const source = `@IsTest private class T {
  @IsTest static void passes() { System.assertEquals(2, 1 + 1); }
  @IsTest static void oneGap() { Integer n = Integer.valueOf((Object) new Map<String, String>()); System.assertEquals(0, n); }
  @IsTest static void twoGaps() {
    Integer a = Integer.valueOf((Object) new Map<String, String>());
    Integer b = Integer.valueOf((Object) new Set<String>());
    System.assertEquals(0, a + b);
  }
  @IsTest static void sameGapInALoop() { for (Integer i = 0; i < 5; i++) Integer.valueOf((Object) new Map<String, String>()); }
  @IsTest static void failsOnItsOwn() { Integer n = Integer.valueOf((Object) new Map<String, String>()); System.assertEquals(1, n); }
}`;

const run = (census: boolean) => {
  const runtime = createRuntime({ plugins: stdlib, census });
  runtime.loadClass(source, 'T.cls');
  return new Map(runtime.runTests('T').methods.map((m) => [m.name, m]));
};

describe('gap census', () => {
  it('stops a method at its first Gap without a census, as every other run does', () => {
    const m = run(false).get('oneGap')!;
    expect(m.outcome).toBe('Fail');
    expect(m.notImplemented).toContain(GAP);
    expect(m.census).toBeUndefined();
  });

  it('goes on past a Gap, records it, and still fails the method', () => {
    const m = run(true).get('oneGap')!;
    // The assertion held with the assumed value, and the method is not a pass for it.
    expect(m.outcome).toBe('Fail');
    expect(m.notImplemented).toContain(GAP);
    expect(m.census?.map((h) => [h.feature, h.how])).toEqual([[GAP, 'default']]);
  });

  it('records every Gap of a method, and a Gap met again is counted once at its place', () => {
    const methods = run(true);
    expect(methods.get('twoGaps')!.census).toHaveLength(2);
    const loop = methods.get('sameGapInALoop')!.census!;
    expect(loop).toHaveLength(1);
    expect(loop[0]!.count).toBe(5);
  });

  it('leaves a method that met no Gap as it ended, and a real failure behind a Gap a failure', () => {
    const methods = run(true);
    expect(methods.get('passes')).toMatchObject({ outcome: 'Pass' });
    expect(methods.get('passes')!.census).toBeUndefined();
    expect(methods.get('failsOnItsOwn')!.outcome).toBe('Fail');
    expect(methods.get('failsOnItsOwn')!.census).toHaveLength(1);
  });
});
