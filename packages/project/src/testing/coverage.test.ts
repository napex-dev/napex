import { describe, expect, it } from 'vitest';
import { coverageReport, type Asked, type CoverageUnit } from './coverage.ts';

const root = '/work/app';
const fileOf = (name: string) => `${root}/force-app/main/default/classes/${name}.cls`;
const unit = (name: string, lines: number[], kind: CoverageUnit['kind'] = 'class'): CoverageUnit => ({ name, kind, file: fileOf(name), lines });
const report = (units: CoverageUnit[], hits: Record<string, number[]>[], asked: Asked = { kind: 'all' }, stoppedAtGap = 0) => coverageReport({ root, units, hits, asked, stoppedAtGap, crashedOrNotCompiled: 0 });

describe('coverageReport', () => {
  const units = [unit('Full', [1, 2]), unit('Half', [3, 4, 8, 9]), unit('Beta', [1, 2]), unit('Alpha', [5, 6]), unit('Marker', [])];
  const hits = [{ [fileOf('Full')]: [1], [fileOf('Half')]: [3], [fileOf('Some_Test')]: [1, 2] }, { [fileOf('Full')]: [1, 2], [fileOf('Half')]: [3, 4] }];
  const all = report(units, hits, { kind: 'all' }, 2).report;

  it('adds up the hits of the test classes, and puts the units with the most uncovered lines first, then by name', () => {
    expect(all.units.map((u) => [u.name, u.covered, u.lines, u.uncovered])).toEqual([
      ['Alpha', 0, 2, [5, 6]],
      ['Beta', 0, 2, [1, 2]],
      ['Half', 2, 4, [8, 9]],
      ['Full', 2, 2, []],
    ]);
  });

  it('gives the total, the methods that stopped at a Gap, and each file from the project root', () => {
    expect(all.total).toEqual({ percent: 40, covered: 4, lines: 10 });
    expect(all.stoppedAtGap).toBe(2);
    expect(all.units[3]).toMatchObject({ kind: 'class', file: 'force-app/main/default/classes/Full.cls', percent: 100 });
  });

  it('holds only the units --covering names, and their total', () => {
    const covering = report(units, hits, { kind: 'covering', units: ['half'] }).report;
    expect(covering.units.map((u) => u.name)).toEqual(['Half']);
    expect(covering.total).toEqual({ percent: 50, covered: 2, lines: 4 });
  });

  it('holds what chosen tests ran a line of, with no total', () => {
    const chosen = report(units, hits, { kind: 'tests' }).report;
    expect(chosen.units.map((u) => u.name)).toEqual(['Half', 'Full']);
    expect('total' in chosen).toBe(false);
  });

  it('rounds a percentage down, so 100.0% means every line', () => {
    const lines = Array.from({ length: 2500 }, (_, i) => i + 1);
    const big = report([unit('Big', lines)], [{ [fileOf('Big')]: lines.slice(1) }]).report;
    expect(big.total?.percent).toBe(99.9);
    expect(big.units[0]?.percent).toBe(99.9);
  });

  it('takes no lines for nothing left to cover', () => {
    expect(report([], []).report).toEqual({ total: { percent: 100, covered: 0, lines: 0 }, stoppedAtGap: 0, crashedOrNotCompiled: 0, units: [] });
    expect(report([unit('Marker', [])], []).report.units).toEqual([]);
  });

  it('names the lines of an increment that ran as lines it cannot tell apart', () => {
    const steps = { ...unit('Steps', [3, 4, 5, 6]), unnamed: [[3, 4], [5, 6]] as const };
    const [found] = report([steps], [{ [fileOf('Steps')]: [3] }]).report.units;
    expect(found?.unnamed).toEqual([[3, 4]]);
  });
});
