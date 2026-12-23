import { describe, expect, it } from 'vitest';
import { censusReport, kindOf } from '../src/censusreport.ts';
import type { ClassResult } from '../src/testrun.ts';

// docs/explanation/design/tests.md: the ranked list, the Gaps a method is alone with, and missing project data apart from the platform's Gaps.
const hit = (feature: string, at = 'A.cls:1') => ({ feature, at, how: 'default' as const, count: 1 });
const method = (name: string, ...features: string[]) => ({ name, outcome: 'Fail' as const, message: null, stackTrace: null, ms: 0, ...(features.length ? { notImplemented: `not implemented: ${features[0]}`, census: features.map((f) => hit(f)) } : {}) });
const cls = (className: string, methods: ReturnType<typeof method>[], extra: Partial<ClassResult> = {}): ClassResult => ({ target: className, className, status: 'not-implemented', methods, compileProblem: null, error: null, ms: 0, ...extra });

describe('censusReport', () => {
  const report = censusReport([
    cls('A', [method('a1', 'String.unescapeJava()'), method('a2', 'String.unescapeJava()', 'Limits.getHeapSize'), method('a3', 'the describe of Activity, which the schema lacks')]),
    cls('B', [method('b1', 'Limits.getHeapSize', 'String.unescapeJava()'), method('b2')]),
    cls('C', [], { status: 'compile-error', compileProblem: 'Invalid type: Thing__c (/p/C.cls:3)' }),
  ]);

  it('ranks Gaps by the methods that met them, then by the methods they block alone', () => {
    expect(report.gaps.map((g) => [g.feature, g.methods, g.only])).toEqual([
      ['String.unescapeJava()', 3, 1],
      ['Limits.getHeapSize', 2, 0],
    ]);
  });

  it('counts the methods that ran, and those that met a Gap', () => {
    expect([report.methods, report.blocked]).toEqual([5, 4]);
  });

  it('keeps missing project data apart from the platform, and lists classes that did not compile', () => {
    expect(report.projectData.map((g) => [g.feature, g.methods, g.only])).toEqual([['the describe of Activity, which the schema lacks', 1, 1]]);
    expect(report.compileErrors).toEqual([{ problem: 'Invalid type: Thing__c', classes: 1 }]);
  });

  it('takes a Gap for the platform unless it names data of the project', () => {
    expect(kindOf('System.Limits.getAsyncCalls()')).toBe('platform');
    expect(kindOf("org setting enhancedEmail is not read in this run (the schema carries no value)")).toBe('project-data');
    expect(kindOf("flow X.Y: Apex class Z has no @InvocableMethod in the project's source")).toBe('project-data');
  });
});
