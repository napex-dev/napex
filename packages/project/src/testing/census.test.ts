import { describe, expect, it } from 'vitest';
import { censusReport } from './census.ts';
import type { ClassResult } from './results.ts';

const hit = (feature: string, at = 'A.cls:1') => ({ feature, at, how: 'default' as const, kind: feature.includes('the describe of') ? ('project-data' as const) : ('platform' as const), count: 1 });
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

  it('takes the kind from the Gap, however its message is worded', () => {
    const worded = censusReport([
      cls('D', [{ ...method('d1'), census: [{ ...hit('the org was never asked'), kind: 'project-data' }, hit('a platform method, which the schema lacks')] }]),
    ]);
    expect(worded.projectData.map((g) => g.feature)).toEqual(['the org was never asked']);
    expect(worded.gaps.map((g) => g.feature)).toEqual(['a platform method, which the schema lacks']);
  });
});
