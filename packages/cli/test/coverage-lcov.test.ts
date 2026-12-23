import { describe, expect, it } from 'vitest';
import { coverageReport } from '../src/coveragereport.ts';
import { lcovText } from '../src/lcov.ts';

const unit = (name: string, lines: number[]) => ({ name, kind: 'class' as const, file: `/work/app/classes/${name}.cls`, lines });
const [a, b] = [unit('A', [4, 2, 9]), unit('B', [1])];

describe('lcovText', () => {
  it('holds a record for each unit of the report, a line counted once for each test class that ran it', () => {
    const coverage = coverageReport({
      root: '/work/app',
      units: [b, a],
      hits: [{ [a.file]: [2, 2, 4], '/work/app/classes/A_Test.cls': [1] }, { [a.file]: [2], [b.file]: [1] }],
      asked: { kind: 'all' },
      stoppedAtGap: 0,
      crashedOrNotCompiled: 0,
    });
    expect(lcovText(coverage)).toBe(
      ['TN:', 'SF:classes/A.cls', 'DA:2,2', 'DA:4,1', 'DA:9,0', 'LF:3', 'LH:2', 'end_of_record', 'TN:', 'SF:classes/B.cls', 'DA:1,1', 'LF:1', 'LH:1', 'end_of_record', ''].join('\n'),
    );
  });

  it('is empty without units', () => {
    expect(lcovText(coverageReport({ root: '/work/app', units: [], hits: [], asked: { kind: 'all' }, stoppedAtGap: 0, crashedOrNotCompiled: 0 }))).toBe('');
  });
});
