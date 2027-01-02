import { describe, expect, it } from 'vitest';
import type { SObjectDescribe } from '@napex/apex-model';
import { orgRuntime } from '@napex/project/org-kit';

const visit: SObjectDescribe = {
  name: 'Visit__c',
  keyPrefix: 'a04',
  fields: [
    { name: 'Id', type: 'id' },
    { name: 'Name', type: 'string', length: 80, createable: true, updateable: true, nillable: true },
    { name: 'Day__c', type: 'date', custom: true, createable: true, updateable: true, nillable: true },
    { name: 'At__c', type: 'datetime', custom: true, createable: true, updateable: true, nillable: true },
  ],
};
const run = (script: string) =>
  orgRuntime({ objects: [visit] }).runAnonymous(`insert new Visit__c(Day__c = Date.newInstance(2031, 8, 15), At__c = Datetime.newInstanceGmt(2031, 8, 15, 3, 0, 0)); ${script}`);
const debugged = (script: string) => {
  const r = run(script);
  expect(r.notImplemented ?? r.exception ?? undefined).toBeUndefined();
  return r.debug.map((d) => d.message);
};

describe('date functions written with the name or an alias of the object', () => {
  it('reads the field of the object', () => {
    expect(debugged(`
      System.debug([SELECT COUNT() FROM Visit__c WHERE CALENDAR_MONTH(Visit__c.Day__c) = 8]);
      System.debug([SELECT COUNT() FROM Visit__c v WHERE HOUR_IN_DAY(convertTimezone(v.At__c)) = 3]);
      System.debug([SELECT CALENDAR_QUARTER(v.Day__c) q FROM Visit__c v GROUP BY CALENDAR_QUARTER(v.Day__c)][0].get('q'));
    `)).toEqual(['1', '1', '3']);
  });
});

describe('date functions where no recording answers', () => {
  it.each([
    ['a converted day against another date literal', `System.debug([SELECT COUNT() FROM Visit__c WHERE DAY_ONLY(convertTimezone(At__c)) > TODAY]);`, 'date literal other than = TODAY'],
    ['the text FORMAT gives a date function', `Database.query('SELECT FORMAT(CALENDAR_MONTH(Day__c)) FROM Visit__c GROUP BY CALENDAR_MONTH(Day__c)');`, 'the text of FORMAT'],
    ['a function of a field grouped by ROLLUP', `Database.query('SELECT CALENDAR_MONTH(Day__c) FROM Visit__c GROUP BY ROLLUP(Day__c)');`, 'by ROLLUP'],
    ['an order by a function the grouped field does not take', `Database.query('SELECT COUNT(Id) FROM Visit__c GROUP BY Day__c ORDER BY HOUR_IN_DAY(Day__c)');`, 'HOUR_IN_DAY of Day__c'],
  ])('stops at %s', (_, script, gap) => {
    expect(run(script).notImplemented).toContain(gap);
  });
});
