import { stripVTControlCharacters } from 'node:util';
import { describe, expect, it } from 'vitest';
import { coverageReport, coverageVerdict, type Asked } from '@napex/project/testing';
import { coverageText, verdictLine, type CoverageTextOptions } from './coveragetext.ts';

const root = '/work/app';
const fileOf = (name: string) => `${root}/force-app/main/default/classes/${name}.cls`;
const some = (name: string, count: number, missed: number, from = 1) => {
  const lines = Array.from({ length: count }, (_, i) => from + i);
  return { name, lines, ran: lines.slice(0, count - missed) };
};
type Made = ReturnType<typeof some>;
const made = (units: Made[], asked: Asked = { kind: 'all' }, stoppedAtGap = 0) =>
  coverageReport({
    root,
    units: units.map((u) => ({ name: u.name, kind: 'class' as const, file: fileOf(u.name), lines: u.lines })),
    hits: [Object.fromEntries(units.map((u) => [fileOf(u.name), u.ran]))],
    asked,
    stoppedAtGap,
    crashedOrNotCompiled: 0,
  });
const text = (coverage: ReturnType<typeof made>, options?: CoverageTextOptions) => stripVTControlCharacters(coverageText(coverage, options));

describe('coverageText', () => {
  const job = { name: 'InvoiceJob', lines: [3, 4, 5, 6, 7, 8, 61], ran: [] };
  const service = { name: 'InvoiceService', lines: [10, 12, 13, 15, 20, 22, 30, 40, 51], ran: [10, 20, 30] };

  it('prints the total, then a row for each unit with its uncovered lines, in columns', () => {
    expect(text(made([job, service]), { columns: 100 })).toBe(
      [
        ' coverage  18.7% of lines (3 of 16) in 2 classes and triggers',
        '   0.0%    0/7  InvoiceJob      force-app/main/default/classes/InvoiceJob.cls',
        '                uncovered 3-61',
        '  33.3%    3/9  InvoiceService  force-app/main/default/classes/InvoiceService.cls',
        '                uncovered 12-15, 22, 40-51',
      ].join('\n'),
    );
  });

  it('puts each path on a line of its own when the rows would not fit, at 80 columns unless told', () => {
    expect(text(made([job, service]))).toBe(
      [
        ' coverage  18.7% of lines (3 of 16) in 2 classes and triggers',
        '   0.0%    0/7  InvoiceJob',
        '                force-app/main/default/classes/InvoiceJob.cls',
        '                uncovered 3-61',
        '  33.3%    3/9  InvoiceService',
        '                force-app/main/default/classes/InvoiceService.cls',
        '                uncovered 12-15, 22, 40-51',
      ].join('\n'),
    );
  });

  it('prints a path as the caller says it is reached from here', () => {
    expect(text(made([job]), { pathOf: (file) => `../${file}` })).toContain(' ../force-app/main/default/classes/InvoiceJob.cls');
  });

  it('breaks a range at a covered line only', () => {
    const gappy = { name: 'A', lines: [1, 5, 9, 12, 14], ran: [9] };
    expect(text(made([gappy]))).toContain('uncovered 1-5, 12-14');
  });

  const many = [...Array.from({ length: 17 }, (_, i) => some(`C${String(i).padStart(2, '0')}`, 40, 30 - i)), some('Done', 3, 0), some('Other', 5, 0)];

  it('lists the 15 units with the most uncovered lines under --all, and counts the rest', () => {
    const out = text(made(many), { columns: 120 }).split('\n');
    expect(out.filter((l) => l.includes('.cls'))).toHaveLength(15);
    expect(out.at(-1)).toBe('  ... 2 more with uncovered lines, 2 fully covered (--verbose lists all)');
  });

  it('lists every unit when verbose', () => {
    const out = text(made(many), { columns: 120, verbose: true });
    expect(out.split('\n').filter((l) => l.includes('.cls'))).toHaveLength(19);
    expect(out).toContain('100.0%    3/3  Done');
    expect(out).not.toContain('--verbose');
  });

  it('counts the fully covered units when nothing else is left to list', () => {
    expect(text(made([some('Done', 3, 0)]))).toBe([' coverage  100.0% of lines (3 of 3) in 1 class or trigger', '  1 fully covered (--verbose lists all)'].join('\n'));
  });

  it('lists what --covering named, covered or not, with a total only when there is more than one', () => {
    const one = text(made([some('Done', 3, 0)], { kind: 'covering', units: ['Done'] }), { columns: 100 });
    expect(one).toBe([' coverage', ' 100.0%    3/3  Done  force-app/main/default/classes/Done.cls'].join('\n'));
    expect(text(made([job, service], { kind: 'covering', units: [job.name, service.name] }))).toMatch(/^ coverage {2}18\.7% of lines \(3 of 16\)/);
  });

  it('gives chosen tests no total', () => {
    expect(text(made([service, some('Done', 3, 0)], { kind: 'tests' })).split('\n')[0]).toBe(' coverage');
  });

  const striped = { name: 'Striped', lines: Array.from({ length: 40 }, (_, i) => 100 + i), ran: Array.from({ length: 20 }, (_, i) => 101 + i * 2) };

  it('cuts a long list of ranges to the line, with a count of the rest', () => {
    const line = text(made([striped])).split('\n').find((l) => l.includes('uncovered'));
    expect(line).toBe('                uncovered 100, 102, 104, 106, 108, 110, 112, 114, 116, +11 more');
    expect(line!.length).toBeLessThanOrEqual(80);
  });

  it('wraps the whole list under itself when verbose', () => {
    const out = text(made([striped]), { verbose: true }).split('\n').slice(2);
    expect(out).toEqual([
      '                uncovered 100, 102, 104, 106, 108, 110, 112, 114, 116, 118, 120,',
      '                          122, 124, 126, 128, 130, 132, 134, 136, 138',
    ]);
  });

  it('widens the count column for large classes, and keeps the lines under the name', () => {
    const out = text(made([some('Large', 1200, 1100), some('Small', 3, 1)]), { columns: 100 }).split('\n');
    expect(out[1]).toBe('   8.3%  100/1200  Large  force-app/main/default/classes/Large.cls');
    expect(out[2]).toBe('                   uncovered 101-1200');
    expect(out[3]).toBe('  66.6%       2/3  Small  force-app/main/default/classes/Small.cls');
  });

  it('says so when there is no line to cover, and when the tests ran none', () => {
    expect(text(made([]))).toBe(' coverage  no lines to cover');
    expect(text(made([job], { kind: 'tests' }))).toBe(' coverage  the tests ran no line of a class or trigger');
  });

  it('warns that methods stopped at a Gap make the coverage too low', () => {
    expect(text(made([job], { kind: 'all' }, 1)).split('\n').at(-1)).toBe(' ◆ 1 method stopped at a Gap: coverage reads lower than it is');
    expect(text(made([job], { kind: 'all' }, 3))).toContain('3 methods stopped at a Gap');
  });
});

describe('coverageVerdict', () => {
  const verdict = (covered: number, lines: number, minimum: number, uncounted: string[] = []) => {
    const total = { percent: Math.floor((covered * 1000) / lines) / 10, covered, lines };
    const found = coverageVerdict(total, minimum, uncounted.length);
    return [found.passed, stripVTControlCharacters(verdictLine(found, total, uncounted))];
  };

  it('says how many more lines it takes below the minimum', () => {
    expect(verdict(1204, 1461, 85)).toEqual([false, ' ✗ coverage 82.4% is below the minimum of 85%: cover 38 more lines']);
    expect(verdict(3, 4, 76)).toEqual([false, ' ✗ coverage 75.0% is below the minimum of 76%: cover 1 more line']);
  });

  it('passes at the minimum and above', () => {
    expect(verdict(3, 4, 75)).toEqual([true, ' ✓ coverage 75.0% meets the minimum of 75%']);
  });

  it('compares the exact fraction, not the rounded percentage', () => {
    expect(verdict(2499, 2500, 100)).toEqual([false, ' ✗ coverage 99.9% is below the minimum of 100%: cover 1 more line']);
    expect(verdict(2499, 2500, 99.96)[0]).toBe(true);
    expect(verdict(103, 125, 82.4)[0]).toBe(true);
  });

  it('passes where there is no line to cover', () => {
    expect(verdict(0, 0, 100)).toEqual([true, expect.stringContaining('the minimum of 100% was not checked')]);
    expect(verdict(2, 2, 75, ['A.cls', 'B.cls'])).toEqual([false, expect.stringContaining('minimum of 75%: A.cls, B.cls do not parse')]);
  });
});

describe('the increments coverage cannot name', () => {
  it('are listed under the rows, a pair of lines each', () => {
    const coverage = coverageReport({
      root,
      units: [{ name: 'Steps', kind: 'class', file: fileOf('Steps'), lines: [3, 4, 5, 6], unnamed: [[3, 4], [5, 6]] }],
      hits: [{ [fileOf('Steps')]: [3, 5] }],
      asked: { kind: 'all' },
      stoppedAtGap: 0,
      crashedOrNotCompiled: 0,
    });
    expect(stripVTControlCharacters(coverageText(coverage)).split('\n').at(-1)).toMatch(/Steps lines 3 and 4, 5 and 6: the org leaves one line of each such increment uncovered, not always the same one$/);
  });
});
