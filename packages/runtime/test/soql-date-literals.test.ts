// Datetime literals and relative date literals in a WHERE (SOQL and SOSL Reference, "Date Formats and Date Literals in WHERE").

import { describe, expect, it } from 'vitest';
import { unreadSettings, type SObjectDescribe } from '@napex/plugin-api';
import { readSeed } from '@napex/stdlib';
import { orgRuntime } from './org-runtime.ts';

const account: SObjectDescribe = {
  name: 'Account',
  keyPrefix: '001',
  fields: [
    { name: 'Id', type: 'id' },
    { name: 'Name', type: 'string', createable: true },
    { name: 'Founded__c', type: 'date', createable: true, nillable: true },
    { name: 'Seen__c', type: 'datetime', createable: true, nillable: true },
  ],
};
const orgSettings = () => ({ ...unreadSettings(), personAccounts: false });
const DAY = 86_400_000;
const today = Math.floor(Date.now() / DAY);
const iso = (day: number) => new Date(day * DAY).toISOString().slice(0, 10);
/** The first day of the month `n` months from this one. */
const month = (n: number) => {
  const now = new Date(today * DAY);
  return Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + n, 1) / DAY;
};

function names(rows: [string, number | null][], where: string, time = '12:00:00'): string[] {
  const csv = `Name,Founded__c,Seen__c\n${rows.map(([name, day]) => `${name},${day === null ? '' : iso(day)},${day === null ? '' : `${iso(day)}T${time}Z`}`).join('\n')}\n`;
  const records = readSeed([{ sobject: 'Account', file: 'Account.csv', text: csv }], () => account).records;
  const r = orgRuntime({ objects: [account], org: { orgSettings }, orgData: records }).runAnonymous(`for (Account a : [SELECT Name FROM Account WHERE ${where} ORDER BY Name]) System.debug(a.Name);`);
  if (r.notImplemented || r.compileProblem || r.exception) throw new Error(r.notImplemented ?? r.compileProblem ?? String(r.exception?.message));
  return r.debug.map((d) => d.message);
}

describe('datetime literals', () => {
  const rows: [string, number][] = [['old', Date.UTC(2023, 11, 31) / DAY], ['new', Date.UTC(2024, 0, 1) / DAY]];

  it('compare a Datetime, in GMT or with an offset', () => {
    expect(names(rows, 'Seen__c >= 2024-01-01T00:00:00Z')).toEqual(['new']);
    expect(names(rows, 'Seen__c < 2024-01-01T13:00:00+02:00')).toEqual(['old']);
    expect(names(rows, 'Seen__c = 2024-01-01T12:00:00.000Z')).toEqual(['new']);
    expect(names(rows, 'Seen__c IN (2023-12-31T12:00:00Z)')).toEqual(['old']);
  });
});

describe('relative date literals', () => {
  const days: [string, number | null][] = [['a-100', today - 100], ['b-1', today - 1], ['c0', today], ['d+1', today + 1], ['e+100', today + 100], ['none', null]];
  const months: [string, number][] = [['m-2', month(-2)], ['m-1', month(-1)], ['m0', month(0)], ['m+1', month(1)], ['m+2', month(2)]];
  const both = (rows: [string, number | null][], literal: string, expected: string[], op = '=') => {
    expect(names(rows, `Founded__c ${op} ${literal}`), literal).toEqual(expected);
    // At midnight, as LAST_90_DAYS ends at the current second: a later time today is outside it until then.
    expect(names(rows, `Seen__c ${op} ${literal}`, '00:00:00'), literal).toEqual(expected);
  };

  it('days', () => {
    both(days, 'YESTERDAY', ['b-1']);
    both(days, 'TOMORROW', ['d+1']);
    both(days, 'NEXT_90_DAYS', ['d+1']);
    both(days, 'NEXT_N_DAYS:100', ['d+1', 'e+100']);
    both(days, 'N_DAYS_AGO:100', ['a-100']);
    both(days, 'LAST_90_DAYS', ['b-1', 'c0']);
    both(days, 'TOMORROW', ['e+100'], '>');
    both(days, 'YESTERDAY', ['a-100', 'b-1'], '<=');
  });

  it('weeks, months, quarters and years', () => {
    both(months, 'LAST_MONTH', ['m-1']);
    both(months, 'NEXT_MONTH', ['m+1']);
    both(months, 'LAST_N_MONTHS:2', ['m-1', 'm-2']);
    both(months, 'NEXT_N_MONTHS:2', ['m+1', 'm+2']);
    both(months, 'N_MONTHS_AGO:2', ['m-2']);
    both(days, 'N_WEEKS_AGO:20', []);
    both(days, 'NEXT_N_WEEKS:20', ['e+100']);
    // The documentation says both "n years before this one" and "n+1 years ago".
    expect(() => names(days, 'Founded__c = LAST_N_YEARS:1')).toThrow(/LAST_N_YEARS/);
    expect(() => names(days, 'Founded__c = THIS_FISCAL_YEAR')).toThrow(/THIS_FISCAL_YEAR/);
    const year = new Date(today * DAY).getUTCFullYear();
    const years: [string, number][] = [['y-1', Date.UTC(year - 1, 5, 1) / DAY], ['y0', Date.UTC(year, 5, 1) / DAY]];
    both(years, 'THIS_YEAR', ['y0']);
    both(years, 'LAST_YEAR', ['y-1']);
    both(years, 'N_YEARS_AGO:1', ['y-1']);
    const quarter = Math.floor(new Date(today * DAY).getUTCMonth() / 3);
    const quarters: [string, number][] = [['q-1', Date.UTC(year, quarter * 3 - 1, 15) / DAY], ['q0', Date.UTC(year, quarter * 3, 15) / DAY]];
    both(quarters, 'THIS_QUARTER', ['q0']);
    both(quarters, 'LAST_QUARTER', ['q-1']);
  });
});
