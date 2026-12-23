import { describe, expect, it } from 'vitest';
import type { SObjectDescribe } from '@napex/plugin-api';
import { orgRuntime } from './org-runtime.ts';

// EventBusSubscriber rows from the triggers of source; the conformance case tests/Tst_EventBusSubscriber checks them against the org.
// These cover what the org cannot show: the shapes Napex refuses as gaps.

const field = (name: string, type: string) => ({ name, type, nillable: true, createable: true, filterable: true }) as SObjectDescribe['fields'][number];
const ping: SObjectDescribe = { name: 'Ping__e', fields: ['CreatedDate', 'CreatedById', 'ReplayId', 'EventUuid', 'Note__c'].map((n) => field(n, 'string')) } as SObjectDescribe;
const quiet: SObjectDescribe = { ...ping, name: 'Quiet__e' } as SObjectDescribe;
const subscriber: SObjectDescribe = {
  name: 'EventBusSubscriber',
  keyPrefix: '0Cd',
  fields: [
    field('Id', 'id'),
    ...['ExternalId', 'Name', 'Type', 'Topic', 'LastProcessed', 'LastPublished', 'LastError'].map((n) => field(n, 'string')),
    ...['Position', 'Tip', 'Retries'].map((n) => field(n, 'int')),
    field('Status', 'picklist'),
    field('IsPartitioned', 'boolean'),
  ],
} as SObjectDescribe;

function runTest(body: string, triggers: string[] = [`trigger Ping_Trg on Ping__e (after insert) {}`]) {
  const rt = orgRuntime({ objects: [ping, quiet, subscriber] });
  triggers.forEach((t, i) => rt.loadTrigger(t, `T${i}.trigger`));
  rt.loadClass(`@IsTest private class T { @IsTest static void m() { ${body} } }`);
  return rt.runTests('T').methods[0]!;
}

const ROWS = `String out = '';
for (EventBusSubscriber s : [SELECT Name, Topic, Type, Retries, LastError, Status FROM EventBusSubscriber WHERE Topic = 'Ping__e' AND Type = 'ApexTrigger' AND Name = 'Ping_Trg']) {
  out += s.Name + '|' + s.Topic + '|' + s.Type + '|' + s.Retries + '|' + s.LastError + '|' + s.Status + ';';
}`;
const PUBLISH = `Test.startTest(); EventBus.publish(new Ping__e(Note__c = 'a')); Test.stopTest();`;

describe('EventBusSubscriber', () => {
  it('lists an Apex trigger on a platform event before anything is published', () => {
    const m = runTest(`${ROWS} Assert.fail(out);`);
    expect(m.notImplemented).toBeUndefined();
    expect(m.message).toContain('Ping_Trg|Ping__e|ApexTrigger|0|null|Running;');
  });

  it('lists the same row after a delivery that succeeded, and none for an event without a trigger', () => {
    const m = runTest(`${PUBLISH} ${ROWS} Assert.fail(out + ' other ' + [SELECT COUNT() FROM EventBusSubscriber WHERE Topic = 'Quiet__e' AND Type = 'ApexTrigger']);`);
    expect(m.notImplemented).toBeUndefined();
    expect(m.message).toContain('Ping_Trg|Ping__e|ApexTrigger|0|null|Running; other 0');
  });

  it('assigns the single row to an SObject', () => {
    const m = runTest(`EventBusSubscriber s = [SELECT Retries FROM EventBusSubscriber WHERE Topic = 'Ping__e' AND Type = 'ApexTrigger' AND Name = 'Ping_Trg']; Assert.fail('retries ' + s.Retries);`);
    expect(m.message).toContain('retries 0');
  });

  it('lists the same row after a delivery in which the trigger threw an exception that is not retried', () => {
    const throwing = [`trigger Ping_Trg on Ping__e (after insert) { Integer zero = 0; Integer n = 1 / zero; }`];
    const m = runTest(`${PUBLISH} ${ROWS} Assert.fail(out);`, throwing);
    expect(m.notImplemented).toBeUndefined();
    expect(m.message).toContain('Ping_Trg|Ping__e|ApexTrigger|0|null|Running;');
  });

  it('reports a retried delivery as a gap: EventBus.RetryableException is not built', () => {
    const retrying = [`trigger Ping_Trg on Ping__e (after insert) { throw new EventBus.RetryableException('again'); }`];
    expect(runTest(`${PUBLISH} ${ROWS}`, retrying).notImplemented).toMatch(/RetryableException/);
  });

  it('delivers to every trigger of the event: one that throws does not stop the next', () => {
    const triggers = [`trigger A_Trg on Ping__e (after insert) { Integer zero = 0; Integer n = 1 / zero; }`, `trigger B_Trg on Ping__e (after insert) { System.debug('b ran'); }`];
    const m = runTest(PUBLISH, triggers);
    expect(m.outcome).toBe('Pass');
    expect(m.debug?.map((d) => d.message)).toContain('b ran');
  });

  it('reports a field or a filter it does not build as a gap, never as an empty list', () => {
    const where = `WHERE Topic = 'Ping__e' AND Type = 'ApexTrigger'`;
    const gaps = [
      `SELECT Position FROM EventBusSubscriber ${where}`,
      `SELECT Id FROM EventBusSubscriber ${where}`,
      `SELECT Name FROM EventBusSubscriber ${where} AND Retries = 0`,
      `SELECT Name FROM EventBusSubscriber ${where} AND Name LIKE 'Ping%'`,
      `SELECT Name FROM EventBusSubscriber WHERE Topic = 'Ping__e' OR Type = 'ApexTrigger'`,
      `SELECT Name FROM EventBusSubscriber WHERE Topic = 'Ping__e'`,
      `SELECT Name FROM EventBusSubscriber WHERE Topic = 'Ping__e' AND Type = 'Flow'`,
      `SELECT Name FROM EventBusSubscriber WHERE Type = 'ApexTrigger'`,
      `SELECT Name FROM EventBusSubscriber WHERE Topic = 'AccountChangeEvent' AND Type = 'ApexTrigger'`,      `SELECT Name FROM EventBusSubscriber ${where} ORDER BY Name`,
    ];
    for (const soql of gaps) expect(runTest(`List<EventBusSubscriber> rows = [${soql}];`).notImplemented, soql).toBeTruthy();
  });

  it('finds no row for two different Names or Topics ANDed with =', () => {
    const m = runTest(`Assert.fail('n ' + [SELECT COUNT() FROM EventBusSubscriber WHERE Topic = 'Ping__e' AND Type = 'ApexTrigger' AND Name = 'Ping_Trg' AND Name = 'Other']
      + ' ' + [SELECT COUNT() FROM EventBusSubscriber WHERE Topic = 'Ping__e' AND Topic = 'Quiet__e' AND Type = 'ApexTrigger']);`);
    expect(m.notImplemented).toBeUndefined();
    expect(m.message).toContain('n 0 0');
  });

  it('reports several rows as a gap, as the org order of them is not recorded, but counts them', () => {
    const two = [`trigger A_Trg on Ping__e (after insert) {}`, `trigger B_Trg on Ping__e (after insert) {}`];
    const where = `WHERE Topic = 'Ping__e' AND Type = 'ApexTrigger'`;
    expect(runTest(`List<EventBusSubscriber> rows = [SELECT Name FROM EventBusSubscriber ${where}];`, two).notImplemented).toMatch(/order/);
    expect(runTest(`Assert.fail('n ' + [SELECT COUNT() FROM EventBusSubscriber ${where}]);`, two).message).toContain('n 2');
  });
});
