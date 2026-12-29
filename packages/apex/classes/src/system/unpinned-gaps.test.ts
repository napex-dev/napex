import { describe, expect, it } from 'vitest';
import type { SObjectDescribe } from '@napex/apex-model';
import { orgRuntime } from '@napex/project/org-kit';

const account: SObjectDescribe = { name: 'Account', keyPrefix: '001', label: 'Account', fields: [{ name: 'Id', type: 'id' }] };

const run = (body: string, language = 'en_US') => {
  const runtime = orgRuntime({ objects: [account], user: { timeZone: 'GMT', locale: 'en_US', language } });
  runtime.loadClass(`@IsTest private class T { @IsTest static void t() { ${body} } }`, 'T.cls');
  return runtime.runTests('T').methods.map((m) => m.notImplemented ?? m.outcome);
};

const stops = (body: string, feature: string, language?: string) => expect(run(body, language)).toEqual([expect.stringContaining(feature)]);
const passes = (body: string, language?: string) => expect(run(body, language)).toEqual(['Pass']);

describe('what no recording pins down stops with a Gap (#90)', () => {
  it('the label of a standard object for a user of another language', () => {
    stops(`Account.SObjectType.getDescribe().getLabel();`, 'the label of Account in the language da', 'da');
    passes(`System.assertEquals('da', UserInfo.getLanguage());`, 'da');
    passes(`System.assertEquals('Account', Account.SObjectType.getDescribe().getLabel());`);
  });

  it('the label of a geolocation part for a user of another language', () => {
    const place: SObjectDescribe = { name: 'Place__c', label: 'Place', fields: [{ name: 'Geo__Latitude__s', type: 'double', label: 'Geo (Latitude)' }] };
    const runtime = orgRuntime({ objects: [place], user: { timeZone: 'GMT', locale: 'en_US', language: 'es' } });
    expect(runtime.runAnonymous(`Place__c.Geo__Latitude__s.getDescribe().getLabel();`, 'a.apex').notImplemented).toContain('the label of Place__c.Geo__Latitude__s in the language es');
  });

  it('a loop that waits for a machine value to grow', () => {
    stops(`while (Limits.getHeapSize() < 1000) {}`, 'code that waits for Limits.getHeapSize() to grow');
    stops(`while (Limits.getCpuTime() < 1000) {}`, 'code that waits for Limits.getCpuTime() to grow');
    passes(`for (Integer i = 0; i < 10000; i++) System.assert(Limits.getHeapSize() < 1000);`);
    passes(`List<String> held = new List<String>(); while (Limits.getHeapSize() < 1000000) held.add('x'.repeat(1000));`);
  });

  it('a Decimal too wide to write out', () => {
    stops(`Decimal.valueOf('1E999999999').toPlainString();`, 'spans more than 100000 places');
    passes(`System.assertEquals(-999999999, Decimal.valueOf('1E999999999').scale());`);
  });

  it('a Date of a year outside 1 to 9999', () => {
    stops(`Date.newInstance(-1, 1, 1);`, 'outside the years 1 to 9999');
    passes(`System.assertEquals(1, Date.newInstance(1, 1, 1).day());`);
  });

  it('StandardController.edit() outside a test', () => {
    const result = orgRuntime({ objects: [account] }).runAnonymous(`new ApexPages.StandardController(new Account(Id = '001000000000001AAA')).edit();`, 'a.apex');
    expect(result.notImplemented ?? result.compileProblem ?? result.exception?.message).toContain('StandardController.edit() outside a test');
  });
});

describe('a page no project has', () => {
  it('stops, the conformance org\'s own page included', () => stops(`Page.sb_page.getUrl();`, 'Page.sb_page'));
});
