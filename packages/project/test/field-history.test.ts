// Field history: the rows a change of a tracked field leaves once its transaction commits, in a live org; none in the same transaction or in a test.

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { idSuffix } from '@napex/plugin-api';
import { assembleRun, openLiveOrg, openProject, readOrgData, type Json, type LiveOrg } from '@napex/project';

const root = mkdtempSync(join(tmpdir(), 'napex-history-'));
afterAll(() => rmSync(root, { recursive: true, force: true }));

function write(path: string, text: string): void {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), text);
}

const NS = 'xmlns="http://soap.sforce.com/2006/04/metadata"';
const object = (name: string, history: boolean) =>
  write(`force-app/objects/${name}/${name}.object-meta.xml`, `<CustomObject ${NS}><label>${name}</label><enableHistory>${history}</enableHistory><nameField><label>Name</label><type>Text</type></nameField><sharingModel>ReadWrite</sharingModel></CustomObject>`);
const field = (of: string, name: string, body: string, tracked = true) =>
  write(`force-app/objects/${of}/fields/${name}.field-meta.xml`, `<CustomField ${NS}><fullName>${name}</fullName><label>${name}</label>${body}<trackHistory>${tracked}</trackHistory></CustomField>`);
const picklist = (...values: string[]) => `<valueSet><valueSetDefinition>${values.map((v) => `<value><fullName>${v}</fullName><label>${v}</label></value>`).join('')}</valueSetDefinition></valueSet>`;

write('sfdx-project.json', JSON.stringify({ packageDirectories: [{ path: 'force-app' }] }));
object('Parcel__c', true);
field('Parcel__c', 'State__c', `<type>Picklist</type>${picklist('Held', 'Sent', 'Lost')}`);
field('Parcel__c', 'Weight__c', '<type>Number</type><precision>8</precision><scale>0</scale>');
field('Parcel__c', 'Story__c', '<type>LongTextArea</type><length>32768</length><visibleLines>3</visibleLines>');
field('Parcel__c', 'Tags__c', `<type>MultiselectPicklist</type><visibleLines>3</visibleLines>${picklist('a', 'b')}`);
field('Parcel__c', 'Carrier__c', '<type>Lookup</type><referenceTo>Account</referenceTo><relationshipName>Parcels</relationshipName>');
field('Parcel__c', 'Memo__c', '<type>Text</type><length>40</length>', false);
object('Off__c', false);
field('Off__c', 'State__c', '<type>Text</type><length>10</length>');
// A standard field's file may state no type.
write('force-app/objects/Account/Account.object-meta.xml', `<CustomObject ${NS}><enableHistory>true</enableHistory></CustomObject>`);
write('force-app/objects/Account/fields/Site.field-meta.xml', `<CustomField ${NS}><fullName>Site</fullName><trackHistory>true</trackHistory></CustomField>`);

write(
  'force-app/classes/Parcels.cls',
  `public class Parcels {
  public class Oops extends Exception {}
  static Integer rows() { return [SELECT COUNT() FROM Parcel__History]; }
  @AuraEnabled public static Id make() { Parcel__c p = new Parcel__c(Name = 'P1', State__c = 'Held', Memo__c = 'm'); insert p; return p.Id; }
  @AuraEnabled public static Integer send(Id id) { update new Parcel__c(Id = id, State__c = 'Sent'); return rows(); }
  @AuraEnabled public static void sendThenFail(Id id) { send(id); throw new Oops(); }
  @AuraEnabled public static void sendThenLose(Id id) { send(id); update new Parcel__c(Id = id, State__c = 'Lost'); }
  @AuraEnabled public static void sendThenQueue(Id id) { send(id); System.enqueueJob(new Counting(id)); }
  @AuraEnabled public static void makeAndWeigh() {
    Parcel__c p = new Parcel__c(State__c = 'Held', Weight__c = 2); insert p;
    p.State__c = 'Sent'; p.Weight__c = 3; p.Memo__c = 'n'; update p;
    p.Memo__c = 'o'; update p;
  }
  @AuraEnabled public static void load(Id id) {
    Account a = new Account(Name = 'Haul'); insert a;
    update new Parcel__c(Id = id, Story__c = 'long', Tags__c = 'a;b', Carrier__c = a.Id);
  }
  @AuraEnabled public static Id account() {
    Account a = new Account(Name = 'x', Site = 'one'); insert a;
    a.Site = 'two'; a.Name = 'y'; update a;
    return a.Id;
  }
  @AuraEnabled public static void undone() {
    insert new Off__c(State__c = 'a');
    Parcel__c p = new Parcel__c(State__c = 'Held'); insert p;
    Savepoint s = Database.setSavepoint();
    p.State__c = 'Sent'; update p; insert new Parcel__c();
    Database.rollback(s);
    delete p; undelete p;
  }
  @AuraEnabled public static List<String> history(Id id) {
    List<String> out = new List<String>();
    for (Parcel__History h : [SELECT ParentId, Field, OldValue, NewValue, DataType FROM Parcel__History ORDER BY CreatedDate, Id]) {
      if (id == null || h.ParentId == id) out.add(h.Field + '|' + h.OldValue + '|' + h.NewValue + '|' + h.DataType);
    }
    return out;
  }
  @AuraEnabled public static List<String> accountHistory(Id id) {
    List<String> out = new List<String>();
    for (AccountHistory h : [SELECT Field, OldValue, NewValue FROM AccountHistory WHERE AccountId = :id ORDER BY Id]) out.add(h.Field + '|' + h.OldValue + '|' + h.NewValue);
    return out;
  }
  @AuraEnabled public static String newest(Id id) {
    Parcel__History h = [SELECT NewValue, CreatedById, CreatedDate FROM Parcel__History WHERE ParentId = :id AND Field = 'State__c' ORDER BY CreatedDate DESC, Id DESC LIMIT 1];
    return h.NewValue + ' ' + (h.CreatedById == UserInfo.getUserId()) + ' ' + (h.CreatedDate > Datetime.newInstance(2001, 1, 1));
  }
}`,
);
write(
  'force-app/classes/Counting.cls',
  `public class Counting implements Queueable {
  Id id;
  public Counting(Id id) { this.id = id; }
  public void execute(QueueableContext context) { update new Parcel__c(Id = id, Memo__c = String.valueOf([SELECT COUNT() FROM Parcel__History WHERE ParentId = :id])); }
}`,
);
// The key prefix the project schema gives Parcel__c.
const SEEDED_15 = `${openProject(root).schema.sobject!('Parcel__c')!.keyPrefix}000000000001`;
const SEEDED = `${SEEDED_15}${idSuffix(SEEDED_15)}`;
write('seed/Parcel__c.csv', `Id,Name,State__c\n${SEEDED},Old,Lost\n`);
write('seed/Parcel__History.csv', `ParentId,Field,OldValue,NewValue,CreatedDate\n${SEEDED},State__c,Held,Lost,2000-01-01T00:00:00.000Z\n`);

const SEED_ROW = 'State__c|Held|Lost|null';
let org: LiveOrg;
beforeEach(() => {
  org = openLiveOrg(
    () => openProject(root),
    { seed: (project) => readOrgData(project, join(root, 'seed')).records },
  );
});

const value = (method: string, args: { [name: string]: Json } = {}): any => {
  const outcome = org.call({ className: 'Parcels', method, args, wire: false }).outcome;
  if (outcome.kind !== 'result') throw new Error(JSON.stringify(outcome));
  return outcome.value;
};
/** The rows added to the seeded one, of one record or of all. */
const added = (id: string | null = null): string[] => (value('history', { id }) as string[]).filter((row) => row !== SEED_ROW);

describe('field history', () => {
  it('is not visible in the transaction that changes the field, and is in the next call', () => {
    expect(value('send', { id: SEEDED })).toBe(1);
    expect(added(SEEDED)).toEqual(['State__c|Lost|Sent|null']);
    expect(value('newest', { id: SEEDED })).toBe('Sent true true');
  });

  it('is visible to a job the call queued', () => {
    value('sendThenQueue', { id: SEEDED });
    expect(org.runJobs().map((job) => job.outcome.kind)).toEqual(['result']);
    // The job read two rows, the seeded one and the call's, and left the count in an untracked field.
    expect(added(SEEDED)).toEqual(['State__c|Lost|Sent|null']);
  });

  it('leaves no row for a failed call, and none but the seeded one after a reset', () => {
    expect(org.call({ className: 'Parcels', method: 'sendThenFail', args: { id: SEEDED }, wire: false }).outcome.kind).toBe('error');
    expect(added(SEEDED)).toEqual([]);
    value('send', { id: SEEDED });
    value('send', { id: SEEDED });
    expect(added(SEEDED)).toEqual(['State__c|Lost|Sent|null']);
    org.reset();
    expect(value('history', { id: null })).toEqual([SEED_ROW]);
  });

  it('keeps one row per change of a field within a transaction', () => {
    value('sendThenLose', { id: SEEDED });
    expect(added(SEEDED)).toEqual(['State__c|Lost|Sent|null', 'State__c|Sent|Lost|null']);
  });

  it('writes a created row on insert and a row per tracked field that changes', () => {
    value('makeAndWeigh');
    expect(added()).toEqual(['created|null|null|null', 'State__c|Held|Sent|null', 'Weight__c|2|3|null']);
  });

  it('keeps no values of long text and multi-select fields, and writes a lookup as names and Ids', () => {
    value('load', { id: SEEDED });
    expect(added(SEEDED).sort()).toEqual([expect.stringMatching(/^Carrier__c\|null\|001\w{15}\|EntityId$/), 'Carrier__c|null|Haul|Text', 'Story__c|null|null|null', 'Tags__c|null|null|null']);
  });

  it('tracks a standard field whose file states no type', () => {
    expect(value('accountHistory', { id: value('account') })).toEqual(['created|null|null', 'Site|one|two']);
  });

  it('writes nothing for an object with history off, a delete, an undelete or a rollback to a savepoint', () => {
    value('undone');
    expect(added()).toEqual(['created|null|null|null']);
  });

  it('writes no rows in a test', () => {
    write(
      'force-app/classes/ParcelsTest.cls',
      `@IsTest class ParcelsTest { @IsTest static void none() { Parcel__c p = new Parcel__c(); insert p; p.State__c = 'Sent'; update p; System.assertEquals(0, [SELECT COUNT() FROM Parcel__History]); } }`,
    );
    const run = assembleRun(openProject(root)).forScript('ParcelsTest', () => {}).runTests('ParcelsTest');
    expect(run.methods.map((m) => [m.outcome, m.message ?? m.notImplemented ?? null])).toEqual([['Pass', null]]);
  });
});
