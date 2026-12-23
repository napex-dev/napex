// What conformance cannot see of a coverage run (docs/explanation/design/coverage.md): whose hits a run returns, and which runs have none. Which lines count is recorded (cases coverage/*).
import { describe, expect, it } from 'vitest';
import { linesThatCount, runtimeFactory } from '@napex/runtime';
import { stdlib } from '@napex/stdlib';

const CODE = `public class Code {
  public static Integer total { get; set; }
  public static Integer one() {
    return 1;
  }
  public static Integer two() {
    return 2;
  }
}`;

const load = (make: ReturnType<typeof runtimeFactory>) => {
  const runtime = make();
  runtime.loadClass(CODE, 'Code.cls');
  runtime.loadClass('@IsTest private class OneTest { @IsTest static void t() { Code.one(); Code.total = 1; } }', 'OneTest.cls');
  runtime.loadClass('@IsTest private class TwoTest { @IsTest static void t() { Code.two(); } }', 'TwoTest.cls');
  return runtime;
};

const hitsOf = (runtime: ReturnType<typeof load>, test: string) => runtime.runTests(test).coverage?.['Code.cls'];

describe('a coverage run', () => {
  it('counts the lines of a file, run or not, and none of a test class', () => {
    expect(linesThatCount('class', CODE, 'Code.cls')).toEqual([2, 3, 4, 6, 7]);
    expect(linesThatCount('class', '@IsTest private class T {\n static void m() {\n }\n}', 'T.cls')).toEqual([]);
  });

  it("returns each runTests call's own hits, also between runtimes of one factory", () => {
    const make = runtimeFactory({ plugins: stdlib, coverage: true });
    const first = load(make);
    expect(hitsOf(first, 'OneTest')).toEqual([2, 3, 4]);
    expect(hitsOf(first, 'TwoTest')).toEqual([6, 7]);
    expect(hitsOf(load(make), 'TwoTest')).toEqual([6, 7]);
  });

  it('has probes also after an anonymous script ran the code without them', () => {
    const runtime = load(runtimeFactory({ plugins: stdlib, coverage: true }));
    runtime.runAnonymous('Code.one();');
    expect(hitsOf(runtime, 'OneTest')).toEqual([2, 3, 4]);
  });

  it('is only a coverage run when asked, and never a census run', () => {
    expect(load(runtimeFactory({ plugins: stdlib })).runTests('OneTest').coverage).toBeUndefined();
    expect(load(runtimeFactory({ plugins: stdlib, coverage: true, census: true })).runTests('OneTest').coverage).toBeUndefined();
  });
});
