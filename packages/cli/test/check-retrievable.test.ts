// `napex check` lists what a project lacks all at once, under names a retrieve knows.

import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { checkProject } from '../src/check.ts';
import { fetchMissing } from '../src/fetch.ts';
import { openProject } from '@napex/project';
import { put } from './cli-process.ts';
import { folderRetriever } from './folder-retriever.ts';

const XMLNS = 'xmlns="http://soap.sforce.com/2006/04/metadata"';
const OBJECTS = 'force-app/main/default/objects';
const CLASSES = 'force-app/main/default/classes';

function sfdx(files: Record<string, string>) {
  const dir = mkdtempSync(join(tmpdir(), 'napex-retrievable-'));
  put(dir, 'sfdx-project.json', JSON.stringify({ packageDirectories: [{ path: 'force-app', default: true }], sourceApiVersion: '68.0' }));
  for (const [path, body] of Object.entries(files)) put(dir, path, body);
  return dir;
}
const cls = (body: string) => ({ [`${CLASSES}/Svc.cls`]: `public class Svc { public static void go() {\n${body}\n} }` });
const object = (name: string, body = '<label>X</label>') => ({ [`${OBJECTS}/${name}/${name}.object-meta.xml`]: `<CustomObject ${XMLNS}>${body}</CustomObject>` });
const field = (of: string, name: string, body: string) => ({ [`${OBJECTS}/${of}/fields/${name}.field-meta.xml`]: `<CustomField ${XMLNS}><fullName>${name}</fullName><label>L</label>${body}</CustomField>` });
const check = (files: Record<string, string>) => {
  const r = checkProject(openProject(sfdx(files), {}));
  return { missing: r.missing.map((m) => `${m.kind}:${m.name}`), problems: r.problems.map((p) => p.message), hints: r.hints.map((h) => `${h.kind}:${h.object}`) };
};

describe('a missing lookup behind a relationship name', () => {
  it('is listed as the lookup field in Apex and in a constructor, without a second problem', () => {
    const r = check(cls('Contact c = new Contact(Chief__r = new Contact()); String s = c.Boss__r.Name;'));
    expect(r).toEqual({ missing: ['field:Contact.Boss__c', 'field:Contact.Chief__c'], problems: [], hints: [] });
  });

  it('names no field for a child relationship: its lookup is on an object the name does not say', () => {
    const r = check({ ...object('Parent__c'), ...cls('Parent__c p = new Parent__c(); Integer n = p.Kids__r.size();') });
    expect(r).toEqual({ missing: [], problems: ['Variable does not exist: Kids__r'], hints: [] });
  });
});

describe('a custom field of Task or Event', () => {
  const files = cls('Task t = new Task(); Event e = new Event(Gone__c = 1); Object a = t.Gone__c; Object b = t.Ref__r.Name;');

  it('is listed once, on Activity', () => {
    expect(check(files)).toEqual({ missing: ['field:Activity.Gone__c', 'field:Activity.Ref__c'], problems: [], hints: [] });
  });

  it('is gone once --fetch-missing has retrieved the Activity field', async () => {
    const org = sfdx({
      ...field('Activity', 'Gone__c', '<type>Number</type><precision>3</precision><scale>0</scale>'),
      ...field('Activity', 'Ref__c', '<type>Lookup</type><referenceTo>Account</referenceTo><relationshipName>Acts</relationshipName>'),
    });
    const dir = sfdx(files);
    const r = await fetchMissing({ folder: dir, flags: {}, into: join(dir, 'force-app'), recursive: true, retriever: folderRetriever(join(org, 'force-app')) });
    expect(r.check.missing).toEqual([]);
  });
});

describe('a roll-up summary field', () => {
  const summary = field(
    'Account',
    'Total__c',
    '<type>Summary</type><summaryForeignKey>Line__c.Account__c</summaryForeignKey><summaryOperation>sum</summaryOperation><summarizedField>Line__c.Amount__c</summarizedField><summaryFilterItems><field>Line__c.State__c</field><operation>equals</operation><value>Open</value></summaryFilterItems>',
  );

  it('asks for its child object, which brings its fields', () => {
    const r = checkProject(openProject(sfdx(summary), {}));
    expect(r.missing).toEqual([{ kind: 'object', name: 'Line__c', files: [`${OBJECTS}/Account/fields/Total__c.field-meta.xml`] }]);
  });

  it('lists every field of the child it reads that is absent, all at once', () => {
    expect(check({ ...summary, ...object('Line__c') }).missing).toEqual(['field:Line__c.Account__c', 'field:Line__c.Amount__c', 'field:Line__c.State__c']);
  });

  it('says nothing of a standard child object beyond its absent custom fields', () => {
    const onContacts = field('Account', 'N__c', '<type>Summary</type><summaryForeignKey>Contact.AccountId</summaryForeignKey><summaryOperation>count</summaryOperation><summaryFilterItems><field>Contact.Gone__c</field><operation>equals</operation><value>a</value></summaryFilterItems>');
    expect(check(onContacts).missing).toEqual(['field:Contact.Gone__c']);
  });
});

describe('duplicate rules that may exist only in the org', () => {
  const matching = { 'force-app/main/default/matchingRules/Contact.matchingRule-meta.xml': `<MatchingRules ${XMLNS}><matchingRules><fullName>M</fullName></matchingRules></MatchingRules>` };

  it('are hinted at for an object with a matching rule and no duplicate rule', () => {
    expect(check(matching)).toEqual({ missing: [], problems: [], hints: ['duplicateRule:Contact'] });
  });

  it('are not hinted at when source has one, inactive or of another object that matches against it', () => {
    const rule = (name: string, body: string) => ({ [`force-app/main/default/duplicateRules/${name}.duplicateRule-meta.xml`]: `<DuplicateRule ${XMLNS}><isActive>false</isActive>${body}</DuplicateRule>` });
    expect(check({ ...matching, ...rule('Contact.R', '') }).hints).toEqual([]);
    expect(check({ ...matching, ...rule('Lead.R', '<duplicateRuleMatchRules><matchRuleSObjectType>Contact</matchRuleSObjectType></duplicateRuleMatchRules>') }).hints).toEqual([]);
  });
});

describe('names no retrieve knows', () => {
  it('keeps the target of a retrieved standard lookup, whose file names none', () => {
    const r = check({ ...field('Account', 'OwnerId', '<type>Lookup</type>'), ...cls('Account a = new Account(Owner = new User()); String s = a.Owner.Name;') });
    expect(r).toEqual({ missing: [], problems: [], hints: [] });
  });

  it('asks for the object definition where an activity relationship follows from it', () => {
    const files = { ...field('Thing__c', 'A__c', '<type>Checkbox</type>'), ...cls('Thing__c t = new Thing__c(); for (Task x : t.Tasks) {}') };
    expect(check(files)).toEqual({ missing: ['object:Thing__c'], problems: [], hints: [] });
    // An object file with no settings, as a retrieve of fields writes, is no definition.
    expect(check({ ...files, ...object('Thing__c', '') }).missing).toEqual(['object:Thing__c']);
    expect(check({ ...files, ...object('Thing__c') })).toEqual({ missing: [], problems: ['Variable does not exist: Tasks'], hints: [] });
  });

  it('replaces a settingless object file with the retrieved definition', async () => {
    const files = { ...field('Thing__c', 'A__c', '<type>Checkbox</type>'), ...object('Thing__c', ''), ...cls('Thing__c t = new Thing__c(); for (Task x : t.Tasks) {}') };
    const org = sfdx(object('Thing__c', '<label>Thing</label><enableActivities>true</enableActivities>'));
    const dir = sfdx(files);
    const r = await fetchMissing({ folder: dir, flags: {}, into: join(dir, 'force-app'), recursive: true, retriever: folderRetriever(join(org, 'force-app')) });
    expect(r.check.missing).toEqual([]);
    expect(readFileSync(join(dir, `${OBJECTS}/Thing__c/Thing__c.object-meta.xml`), 'utf8')).toContain('enableActivities');
  });

  it('lists no RecordTypeId field: the problem stays, with a hint, unless a record type is already listed', () => {
    expect(check(cls('Task t = new Task(RecordTypeId = null);'))).toEqual({ missing: [], problems: ['Field does not exist: RecordTypeId on Task'], hints: ['recordType:Task'] });
    const queried = check(cls('List<Task> l = [SELECT Id, RecordTypeId FROM Task];'));
    expect(queried).toEqual({ missing: [], problems: [expect.stringContaining("No such column 'RecordTypeId' on entity 'Task'")], hints: ['recordType:Task'] });
    const named = check(cls("Task t = new Task(RecordTypeId = null); Object o = Schema.SObjectType.Task.getRecordTypeInfosByDeveloperName().get('Call');"));
    expect(named).toEqual({ missing: ['recordType:Task.Call'], problems: [], hints: [] });
  });
});
