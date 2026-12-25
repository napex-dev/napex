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

  it('Decimal.valueOf of a text with an exponent', () => {
    stops(`Decimal.valueOf('1E+2');`, 'Decimal.valueOf of a text with an exponent');
    passes(`System.assertEquals(100, Decimal.valueOf('100'));`);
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
