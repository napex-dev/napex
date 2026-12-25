// The live org of a component preview: calls over one store, the boundary's JSON and errors, jobs, reload and reset (docs/explanation/design/preview.md).

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { openProject, readOrgData } from '@napex/project';
import { openLiveOrg, type CallOutcome, type Json, type LiveOrg } from '@napex/project/live';

const root = mkdtempSync(join(tmpdir(), 'napex-live-'));
afterAll(() => rmSync(root, { recursive: true, force: true }));

function write(path: string, text: string): void {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), text);
}

const CONTROLLER = `public with sharing class Accounts {
  public class Row {
    @AuraEnabled public String name { get; set; }
    @AuraEnabled public Integer size { get; set; }
    @AuraEnabled public String empty;
    public String hidden;
  }
  public class OopsException extends Exception {}
  public enum Colour { RED, GREEN }
  static Integer calls = 0;

  @AuraEnabled(cacheable=true)
  public static List<Account> all() { return [SELECT Id, Name, Description, (SELECT LastName FROM Contacts) FROM Account ORDER BY Name]; }
  @AuraEnabled public static Id create(String name) { Account a = new Account(Name = name); insert a; return a.Id; }
  @AuraEnabled public static Integer counted() { calls++; return calls; }
  @AuraEnabled public static void page() { ApexPages.currentPage(); }
  @AuraEnabled public static Integer inSystemMode() { Database.insert(new Account(Name = 'sys'), AccessLevel.SYSTEM_MODE); return Database.query('SELECT Id FROM Account', AccessLevel.SYSTEM_MODE).size(); }
  @AuraEnabled public static void createThenFail(String name) { insert new Account(Name = name); throw new OopsException('no luck'); }
  @AuraEnabled(cacheable=true) public static void writes() { insert new Account(Name = 'x'); }
  @AuraEnabled public static Object echo(Integer i, Decimal d, Date day, Datetime at, Set<Id> ids, Map<String, Integer> counts, Colour colour, Row row, Account record, List<Row> rows) {
    return new Map<String, Object>{ 'i' => i, 'd' => d, 'day' => day, 'at' => at, 'ids' => ids, 'counts' => counts, 'colour' => colour, 'row' => row, 'record' => record, 'rows' => rows };
  }
  @AuraEnabled public static void handled() { throw new AuraHandledException('Sorry'); }
  @AuraEnabled public static void handledSet() { AuraHandledException e = new AuraHandledException('Sorry'); e.setMessage('Sorry'); throw e; }
  @AuraEnabled public static void invalid() { insert new Account(); }
  @AuraEnabled public static void callOut() { HttpRequest r = new HttpRequest(); r.setEndpoint('https://example.com'); r.setMethod('GET'); new Http().send(r); }
  @AuraEnabled public static void enqueue(Integer links) { System.enqueueJob(new Chain(links)); }
  @AuraEnabled public static void later(String name) { make(name); }
  @future static void make(String name) { insert new Account(Name = name); }
  @AuraEnabled public static void batch() { Database.executeBatch(new Renamer(), 1); }
  public static void notExposed() {}
}`;

write('sfdx-project.json', JSON.stringify({ packageDirectories: [{ path: 'force-app' }] }));
write('force-app/classes/Accounts.cls', CONTROLLER);
write(
  'force-app/classes/Chain.cls',
  `public class Chain implements Queueable {
    Integer links;
    public Chain(Integer links) { this.links = links; }
    public void execute(QueueableContext context) {
      insert new Account(Name = 'link ' + links);
      if (links > 1) System.enqueueJob(new Chain(links - 1));
    }
  }`,
);
write(
  'force-app/classes/Renamer.cls',
  `public class Renamer implements Database.Batchable<SObject>, Database.Stateful {
    Integer seen = 0;
    public Database.QueryLocator start(Database.BatchableContext c) { return Database.getQueryLocator('SELECT Name FROM Account'); }
    public void execute(Database.BatchableContext c, List<Account> scope) { seen++; if (scope[0].Name == 'Beta') { insert new Account(Name = 'gone'); Integer x = 1 / 0; } scope[0].Description = 'done'; update scope; }
    public void finish(Database.BatchableContext c) { insert new Account(Name = 'seen ' + seen); }
  }`,
);
write(
  'force-app/classes/Frames.cls',
  `public class Frames {
    public class OopsException extends Exception {}
    public class Built { public Built() { throw new OopsException('built'); } }
    public Integer got { get { throw new OopsException('got'); } }
    @AuraEnabled public static void construct() { new Built(); }
    @AuraEnabled public static Integer read() { return new Frames().got; }
  }`,
);
write('force-app/triggers/AccountTrigger.trigger', `trigger AccountTrigger on Account (before insert) { for (Account a : Trigger.new) a.Site = 'by trigger'; }`);
write('seed/Account.csv', 'Name\nAcme\nBeta\n');

let org: LiveOrg;
beforeEach(() => {
  write('force-app/classes/Accounts.cls', CONTROLLER);
  org = openLiveOrg(
    () => openProject(root),
    { seed: (project) => readOrgData(project, join(root, 'seed')).records },
  );
});

const call = (method: string, args: { [name: string]: Json } = {}, wire = false): CallOutcome => org.call({ className: 'Accounts', method, args, wire }).outcome;
const value = (method: string, args: { [name: string]: Json } = {}): any => {
  const outcome = call(method, args);
  if (outcome.kind !== 'result') throw new Error(JSON.stringify(outcome));
  return outcome.value;
};
const body = (outcome: CallOutcome): any => (outcome.kind === 'error' ? outcome.error.body : outcome);
const names = (): string[] => org.records('Account').records.map((r) => r.name);

describe('openLiveOrg', () => {
  it('says why the records a picker asks for could not be listed', () => {
    expect(org.records('UserRecordAccess')).toEqual({ records: [], problem: expect.stringContaining('UserRecordAccess for a user other than the running one') });
    expect(org.records('Account').problem).toBeUndefined();
  });

  it('gives a stack trace for an exception thrown in a constructor or an accessor', () => {
    const trace = (method: string) => body(org.call({ className: 'Frames', method, args: {}, wire: false }).outcome).stackTrace;
    expect(trace('construct')).toMatch(/^Class\.Frames\.Built\.<init>: line \d+, column 1\nClass\.Frames\.construct: line \d+, column 1$/);
    expect(trace('read')).toMatch(/^Class\.Frames\.__sfdc_got: line \d+, column 1\nClass\.Frames\.read: line \d+, column 1$/);
  });

  it('keeps one store across calls, each with statics of its own, triggers included', () => {
    expect(value('create', { name: 'Zed' })).toMatch(/^001/);
    expect(value('all').map((a: any) => a.Name)).toEqual(['Acme', 'Beta', 'Zed']);
    expect([value('counted'), value('COUNTED')]).toEqual([1, 1]);
    expect(org.records('Account', 'ze').records).toEqual([{ id: expect.stringMatching(/^001/), name: 'Zed' }]);
    expect(org.records('Account', undefined, 1).records.map((r) => r.name)).toEqual(['Acme']);
    org.reset();
    expect(names()).toEqual(['Acme', 'Beta']);
  });

  it('runs SYSTEM_MODE, which only anonymous Apex is refused', () => {
    expect(value('inSystemMode')).toBe(3);
  });

  it('does not answer ApexPages.currentPage() as it answers anonymous Apex', () => {
    expect(call('page')).toEqual({ kind: 'gap', message: expect.stringContaining('ApexPages.currentPage()') });
  });

  it('gives records without unset fields, attributes or empty child lists', () => {
    expect(value('all')[0]).toEqual({ Id: expect.any(String), Name: 'Acme' });
  });

  it('reads arguments by the declared types and writes the result as a component gets it', () => {
    const ids = ['001000000000001AAA'];
    const row = { name: 'n', size: 2, hidden: 'ignored', unknown: 1 };
    expect(value('echo', { i: 3, d: 1.5, day: '2024-01-31', at: '2024-01-31T10:00:00.000Z', ids, counts: { a: 1 }, colour: 'RED', row, record: { Name: 'R' }, rows: [row] })).toEqual({
      i: 3,
      d: 1.5,
      day: '2024-01-31',
      at: '2024-01-31T10:00:00.000Z',
      ids,
      counts: { a: 1 },
      colour: 'RED',
      row: { name: 'n', size: 2 },
      record: { Name: 'R' },
      rows: [{ name: 'n', size: 2 }],
    });
    expect(Object.values(value('echo') as object).every((v) => v === null)).toBe(true);
    expect(call('echo', { i: 'three' })).toMatchObject({ kind: 'gap' });
  });

  it('rolls a call back when it ends in an exception', () => {
    expect(body(call('createThenFail', { name: 'Zed' }))).toEqual({ exceptionType: 'Accounts.OopsException', isUserDefinedException: true, message: 'no luck', stackTrace: expect.stringContaining('Class.Accounts.createThenFail') });
    expect(names()).toEqual(['Acme', 'Beta']);
  });

  it('gives the error a component catches', () => {
    expect(body(call('handled'))).toEqual({ message: 'Sorry' });
    expect(body(call('handledSet'))).toEqual({ message: 'Sorry' });
    expect(body(call('invalid'))).toEqual({ pageErrors: [], fieldErrors: { Name: [{ statusCode: 'REQUIRED_FIELD_MISSING', message: expect.any(String) }] } });
  });

  it('refuses DML in a cacheable method and a wire of one that is not cacheable', () => {
    expect(call('writes')).toMatchObject({ kind: 'gap', message: expect.stringContaining('DML in a cacheable=true method') });
    expect(call('create', { name: 'x' }, true)).toMatchObject({ kind: 'problem' });
    expect(call('all', {}, true)).toMatchObject({ kind: 'result' });
    expect(names()).toEqual(['Acme', 'Beta']);
  });

  it('reports what cannot be called and what it cannot run', () => {
    expect(call('notExposed')).toMatchObject({ kind: 'problem', message: 'Accounts.notExposed is not @AuraEnabled' });
    expect(call('nothing')).toMatchObject({ kind: 'problem' });
    expect(org.call({ className: 'Nope', method: 'x', args: {}, wire: false }).outcome).toMatchObject({ kind: 'problem' });
    expect(call('callOut')).toMatchObject({ kind: 'gap', message: expect.stringContaining('never sends') });
  });

  it('runs queued jobs, and those they queue, only when asked', () => {
    value('enqueue', { links: 3 });
    value('later', { name: 'future' });
    expect(org.pendingJobs).toBe(true);
    expect(names()).toEqual(['Acme', 'Beta']);
    expect(org.runJobs().map((j) => [j.name, j.outcome.kind])).toEqual([
      ['Chain (Queueable)', 'result'],
      ['Accounts.make (future)', 'result'],
      ['Chain (Queueable)', 'result'],
      ['Chain (Queueable)', 'result'],
    ]);
    expect(org.pendingJobs).toBe(false);
    expect(names()).toEqual(['Acme', 'Beta', 'future', 'link 1', 'link 2', 'link 3']);
  });

  it('gives each part of a batch a transaction of its own', () => {
    value('batch');
    const reports = org.runJobs();
    expect(reports.map((j) => j.outcome.kind)).toEqual(['result', 'result', 'error', 'result']);
    expect(names()).toEqual(['Acme', 'Beta', 'seen 1']);
    expect(value('all').map((a: any) => a.Description)).toEqual(['done', undefined, undefined]);
  });

  it('reloads edited code over the records as they are, through a compile error', () => {
    value('create', { name: 'Zed' });
    write('force-app/classes/Accounts.cls', CONTROLLER.replace('return calls;', "Integer n = 'no'; return n;"));
    org.reload();
    expect(call('counted')).toMatchObject({ kind: 'problem', file: expect.stringContaining('Accounts.cls'), line: expect.any(Number) });
    write('force-app/classes/Accounts.cls', CONTROLLER.replace('return calls;', 'return ;;'));
    org.reload();
    expect(call('counted')).toMatchObject({ kind: 'problem', file: expect.stringContaining('Accounts.cls') });
    expect(names()).toEqual(['Acme', 'Beta', 'Zed']);
    write('force-app/classes/Accounts.cls', CONTROLLER.replace('return calls;', 'return 42;'));
    org.reload();
    expect(value('counted')).toBe(42);
    expect(value('all').map((a: any) => a.Name)).toEqual(['Acme', 'Beta', 'Zed']);
    value('create', { name: 'After' });
    expect(names()).toEqual(['Acme', 'After', 'Beta', 'Zed']);
  });
});
