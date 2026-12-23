import { describe, expect, it, vi } from 'vitest';
import { parseAnonymous, type SoqlExpr, type LocalVarDecl } from '@napex/parser';
import { boolean, string, type SObjectDescribe } from '@napex/plugin-api';
import { orgRuntime } from './org-runtime.ts';

/** The SOQL of `Object x = [...]`. */
function soqlOf(query: string): SoqlExpr {
  const decl = parseAnonymous(`Object x = [${query}];`).body.stmts[0] as LocalVarDecl;
  return decl.decls[0]!.init as SoqlExpr;
}

describe('SOQL in the parser', () => {
  it('keeps the query text, columns into it, and the clauses', () => {
    const q = soqlOf(`SELECT Name, Account.Name, (SELECT Id FROM Contacts) FROM Account WHERE (Name = 'a' OR Name LIKE :p) AND (NOT Id IN :ids) ORDER BY Name DESC NULLS LAST LIMIT 5 OFFSET :n`);
    expect(q.text.startsWith('SELECT Name, Account.Name')).toBe(true);
    expect(q.query.select[0]).toEqual({ kind: 'field', path: ['Name'], col: 8 });
    expect(q.query.select[1]).toMatchObject({ kind: 'field', path: ['Account', 'Name'] });
    expect(q.query.select[2]).toMatchObject({ kind: 'children', query: { from: 'Contacts' } });
    expect(q.query.from).toBe('Account');
    expect(q.query.where).toMatchObject({ kind: 'and', items: [{ kind: 'or' }, { kind: 'not' }] });
    expect(q.query.orderBy).toEqual([{ path: ['Name'], desc: true, nullsLast: true }]);
    expect(q.query.limit).toMatchObject({ kind: 'literal' });
    expect(q.query.offset).toMatchObject({ kind: 'bind' });
    expect(q.query.unsupported).toBeUndefined();
  });

  it('marks clauses it does not run', () => {
    expect(soqlOf('SELECT Id FROM Account GROUP BY ROLLUP(Id)').query.unsupported).toBeUndefined();
    expect(soqlOf('SELECT Id FROM Account GROUP BY ROLLUP(Id)').query.grouping).toBe('rollup');
    expect(soqlOf('SELECT Id FROM Account FOR VIEW').query.unsupported).toBe('FOR VIEW, FOR REFERENCE or FOR UPDATE');
    expect(soqlOf('SELECT Id FROM Account FOR UPDATE').query.unsupported).toBeUndefined();
    expect(soqlOf('SELECT CALENDAR_MONTH(CreatedDate) FROM Account').query.unsupported).toBe("'CALENDAR_MONTH(CreatedDate)' in SELECT");
    expect(soqlOf('SELECT MAX(Name) FROM Account').query.unsupported).toBeUndefined();
  });
});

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
      Task t = new Task(Status = 'Completed');
      insert t;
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
    // At 00:30 on March 30 in Copenhagen, two days ago began March 27 at 23:00 UTC.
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

  it('matches LIKE with escaped wildcards literally', () => {
    const r = run(`insert new List<Thing__c>{ new Thing__c(Name = '50%'), new Thing__c(Name = '500') };\nSystem.debug([SELECT Name FROM Thing__c WHERE Name LIKE '50\\\\%']);`);
    expect(r.exception).toBeNull();
    expect(r.debug.map((d) => d.message)).toEqual([expect.stringMatching(/^\(Thing__c:\{Name=50%, Id=a03/)]);
  });

  it('gives a checkbox its default on insert', () => {
    const r = run(`insert new Thing__c(Name = 'x');\nSystem.debug([SELECT Done__c FROM Thing__c][0].Done__c);`);
    expect(r.debug.map((d) => d.message)).toEqual(['true']);
  });

  it('stops at a clause it does not run', () => {
    expect(run(`Object x = [SELECT Id FROM Thing__c FOR VIEW];`).notImplemented).toMatch(/SOQL with FOR VIEW/);
  });
});

describe('Id fields in WHERE (case soql/079)', () => {
  const messages = (script: string) => run(script).debug.map((d) => d.message);

  it('matches a 15-character Id with the 18-character one', () => {
    expect(messages(`Thing__c t = new Thing__c(Name = 'x'); insert t;
String id = String.valueOf(t.Id);
String short15 = id.substring(0, 15);
System.debug([SELECT Id FROM Thing__c WHERE Id = :short15].size());
List<String> ids = new List<String>{ short15 };
System.debug([SELECT Id FROM Thing__c WHERE Id IN :ids].size());`)).toEqual(['1', '1']);
  });

  it('refuses a text that is not an Id as a literal, not as a bind', () => {
    expect(messages(`String bad = 'abc';
System.debug([SELECT Id FROM Thing__c WHERE Id = :bad].size());
try { Database.query('SELECT Id FROM Thing__c WHERE Id = \\'abc\\''); } catch (Exception e) { System.debug(e.getTypeName() + ' ' + e.getMessage()); }`)).toEqual(['0', 'System.QueryException invalid ID field: abc']);
  });
});

describe('review fixes', () => {
  it('refuses a checkbox set to null on insert, as the org does (case triggers/049)', () => {
    const r = run(`try { insert new Thing__c(Name = 'x', Done__c = null); } catch (DmlException e) { System.debug(e.getDmlType(0) + ' ' + e.getDmlFieldNames(0)); }\nSystem.debug([SELECT Id FROM Thing__c].size());`);
    expect(r.debug.map((d) => d.message)).toEqual(['INVALID_TYPE_ON_FIELD_IN_RECORD (Done__c)', '0']);
  });
});

describe('query results carry their list type', () => {
  const messages = (script: string) => run(script).debug.map((d) => d.message);

  it('converts to the queried type, SObject or Object, and refuses another type', () => {
    const r = run(`insert new Thing__c(Name = 'x');
List<Thing__c> a = [SELECT Id FROM Thing__c];
List<SObject> b = Database.query('SELECT Id FROM Thing__c');
List<Object> c = [SELECT Id FROM Thing__c];
System.debug(a.size() + '' + b.size() + c.size());
List<Other__c> d = Database.query('SELECT Id FROM Thing__c');`);
    expect(r.debug.map((x) => x.message)).toEqual(['111']);
    expect(r.exception?.message).toBe('Invalid conversion from runtime type List<Thing__c> to List<Other__c>');
  });

  it('reads the recycle bin only with ALL ROWS, whatever the case of the object name', () => {
    expect(messages(`Thing__c t = new Thing__c(Name = 'x');
insert t;
delete t;
System.debug([SELECT COUNT() FROM thing__c]);
System.debug([SELECT Id FROM THING__C ALL ROWS].size());`)).toEqual(['0', '1']);
  });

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

  it('refuses another type for an empty result too, and on assignment', () => {
    expect(messages(`List<Other__c> d;
try { d = Database.query('SELECT Id FROM Thing__c'); } catch (Exception e) { System.debug(e.getMessage()); }`)).toEqual([
      'Invalid conversion from runtime type List<Thing__c> to List<Other__c>',
    ]);
  });
});
