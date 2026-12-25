import { describe, expect, it, vi } from 'vitest';
import { boolean, string, type SObjectDescribe } from '@napex/apex-model';
import { orgRuntime } from '@napex/project/org-kit';

const thing: SObjectDescribe = {
  name: 'Thing__c',
  keyPrefix: 'a03',
  fields: [
    { name: 'Id', type: 'id' },
    { name: 'Name', type: 'string', createable: true, updateable: true, nillable: true },
    { name: 'Done__c', type: 'boolean', createable: true, updateable: true, defaultValue: true },
    { name: 'Day__c', type: 'date', createable: true, nillable: true },
    { name: 'At__c', type: 'datetime', createable: true, nillable: true },
  ],
};
const run = (script: string) =>
  orgRuntime({ objects: [thing, { ...thing, name: 'Other__c', keyPrefix: 'a04' }] }).runAnonymous(script);

describe('the query engine', () => {
  it('counts completed tasks in LAST_N_DAYS and drops them when reopened', () => {
    const task: SObjectDescribe = {
      name: 'Task', keyPrefix: '00T', fields: [
        { name: 'Id', type: 'id' },
        { name: 'Status', type: 'picklist', createable: true, updateable: true },
        { name: 'IsClosed', type: 'boolean' },
        { name: 'IsHighPriority', type: 'boolean' },
        { name: 'AccountId', type: 'reference' },
        { name: 'CompletedDateTime', type: 'datetime' },
      ],
    };
    const status: SObjectDescribe = { name: 'TaskStatus', fields: [] };
    const r = orgRuntime({
      objects: [task, status],
      setupData: [{ sobject: 'TaskStatus', id: '00T000000000001EAA', fields: [
        { name: 'ApiName', value: string('Completed') }, { name: 'IsClosed', value: boolean(true) },
      ] }],
    }).runAnonymous(`
      Task t = new Task(Status = 'Not Started');
      insert t;
      t.Status = 'Completed';
      update t;
      System.debug([SELECT COUNT() FROM Task WHERE IsClosed = true AND CompletedDateTime = LAST_N_DAYS:30]);
      t.Status = 'In Progress';
      update t;
      System.debug([SELECT COUNT() FROM Task WHERE CompletedDateTime = LAST_N_DAYS:30]);
      t.Status = 'Completed';
      update t;
      System.debug([SELECT COUNT() FROM Task WHERE CompletedDateTime = LAST_N_DAYS:30]);
    `);
    expect(r.debug.map((d) => d.message)).toEqual(['1', '0', '1']);
  });

  it('includes the first day and today for LAST_N_DAYS and excludes nulls', () => {
    const r = run(`
      Date d = Date.today();
      insert new List<Thing__c>{
        new Thing__c(Day__c = d.addDays(-31)), new Thing__c(Day__c = d.addDays(-30)),
        new Thing__c(Day__c = d), new Thing__c(Day__c = d.addDays(1)), new Thing__c()
      };
      System.debug([SELECT COUNT() FROM Thing__c WHERE Day__c = LAST_N_DAYS:30]);
      System.debug([SELECT COUNT() FROM Thing__c WHERE Day__c < LAST_N_DAYS:30]);
      System.debug([SELECT COUNT() FROM Thing__c WHERE Day__c > LAST_N_DAYS:30]);
      System.debug(Database.query('SELECT Id FROM Thing__c WHERE Day__c = last_n_days:1').size());
    `);
    expect(r.debug.map((d) => d.message)).toEqual(['2', '1', '1', '1']);
  });

  it('uses local midnight across daylight saving and includes only through the current second', () => {
    const clock = vi.spyOn(Date, 'now').mockReturnValue(Date.parse('2026-03-29T22:30:00.100Z'));
    try {
      const r = orgRuntime({
        user: { timeZone: 'Europe/Copenhagen', locale: 'da_DK' },
        objects: [thing],
      }).runAnonymous(`
        insert new List<Thing__c>{
          new Thing__c(At__c = Datetime.newInstanceGmt(2026,3,27,22,59,59)),
          new Thing__c(At__c = Datetime.newInstanceGmt(2026,3,27,23,0,0)),
          new Thing__c(At__c = Datetime.newInstanceGmt(2026,3,29,22,30,0)),
          new Thing__c(At__c = Datetime.newInstanceGmt(2026,3,29,22,30,1))
        };
        System.debug([SELECT COUNT() FROM Thing__c WHERE At__c = LAST_N_DAYS:2]);
        System.debug([SELECT COUNT() FROM Thing__c WHERE At__c != LAST_N_DAYS:2]);
        System.debug([SELECT COUNT() FROM Thing__c WHERE At__c >= LAST_N_DAYS:2]);
        System.debug([SELECT COUNT() FROM Thing__c WHERE At__c <= LAST_N_DAYS:2]);
      `);
      expect(r.debug.map((d) => d.message)).toEqual(['2', '2', '3', '3']);
    } finally {
      clock.mockRestore();
    }
  });

  it('gives a checkbox its default on insert', () => {
    const r = run(`insert new Thing__c(Name = 'x');\nSystem.debug([SELECT Done__c FROM Thing__c][0].Done__c);`);
    expect(r.debug.map((d) => d.message)).toEqual(['true']);
  });

  it('stops at a clause it does not run', () => {
    expect(run(`Object x = [SELECT Id FROM Thing__c FOR VIEW];`).notImplemented).toMatch(/SOQL with FOR VIEW/);
  });
});

describe('IsDeleted', () => {
  it('reads IsDeleted as the recycle-bin state of a record', () => {
    const withFlag: SObjectDescribe = { name: 'Flagged__c', keyPrefix: 'a0F', fields: [{ name: 'Id', type: 'id' }, { name: 'Name', type: 'string', createable: true }, { name: 'IsDeleted', type: 'boolean', defaultedOnCreate: true }] };
    const rt = orgRuntime({ objects: [withFlag] });
    const r = rt.runAnonymous(`Flagged__c t = new Flagged__c(Name = 'x');
insert t;
System.debug([SELECT COUNT() FROM Flagged__c WHERE IsDeleted = false]);
System.debug([SELECT COUNT() FROM Flagged__c WHERE IsDeleted = true ALL ROWS]);
delete t;
System.debug([SELECT COUNT() FROM Flagged__c WHERE IsDeleted = true ALL ROWS]);
System.debug([SELECT IsDeleted FROM Flagged__c ALL ROWS][0].IsDeleted);
undelete t;
System.debug([SELECT COUNT() FROM Flagged__c WHERE IsDeleted = true ALL ROWS]);`);
    expect(r.debug.map((d) => d.message)).toEqual(['1', '0', '1', 'true', '0']);
  });
});
