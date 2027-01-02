import { describe, expect, it } from 'vitest';
import { NotImplementedError, type SeedRecord } from '@napex/apex-model';
import { hoursClosedBy, nextOpening, type Hours } from './index.ts';
import type { OrgRun } from '../run/run-state.ts';
import type { StoredRecord } from '../store/stored-record.ts';

const loc = { line: 1, col: 1 } as Parameters<typeof hoursClosedBy>[2];
const nineToFive = (zone: string): Hours => ({ zone, week: Array.from({ length: 7 }, () => [9 * 3_600_000, 17 * 3_600_000] as const), holidays: [] });

describe('business hours', () => {
  it('stop with a Gap over a time change of half an hour, which no org was asked about', () => {
    const change = Date.UTC(2026, 3, 4, 15);
    expect(() => nextOpening(nineToFive('Australia/Lord_Howe'), change)).toThrow(NotImplementedError);
    expect(nextOpening(nineToFive('Europe/Copenhagen'), Date.UTC(2026, 3, 4, 15))).toBe(Date.UTC(2026, 3, 5, 7));
  });
});

describe('the hours a holiday closes', () => {
  const holiday = { id: '0C0000000000001AAA', fields: new Map([['name', { name: 'Name', value: { t: 'String', v: 'Closed' } }]]) } as unknown as StoredRecord;
  const closedIn = (seeds: Partial<SeedRecord>[]) => hoursClosedBy({ host: { orgData: () => seeds } } as unknown as OrgRun, holiday, loc);

  it('are those its seed names, and none for one a test inserts', () => {
    expect(closedIn([{ sobject: 'Holiday', id: holiday.id, closedHours: ['Day'] }])).toEqual(['Day']);
    expect(closedIn([])).toEqual([]);
  });

  it('stop with a Gap when the seed does not say', () => {
    expect(() => closedIn([{ sobject: 'Holiday', id: holiday.id }])).toThrow('which business hours the seeded Holiday Closed closes');
  });
});
