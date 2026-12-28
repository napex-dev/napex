import { describe, expect, it } from 'vitest';
import type { SObjectDescribe } from '@napex/apex-model';
import { orgRuntime } from '@napex/project/org-kit';

const name = (label: string) => ({ name: 'Name', type: 'string', label });
const objects: SObjectDescribe[] = [
  { name: 'Account', label: 'Account', labelPlural: 'Accounts', fields: [name('Account Name'), { name: 'Site', type: 'string', label: 'Site' }], translations: { es: { fields: { Site: 'Mi sede' } } } },
  { name: 'Place__c', label: 'Place', labelPlural: 'Places', fields: [name('Place Name')], translations: { es: { label: 'Lugar' } } },
  { name: 'Place__Share', label: 'Share: Place', fields: [{ name: 'RowCause', type: 'picklist', label: 'Row Cause' }] },
  { name: 'Shop__c', label: 'Shop', fields: [] },
  { name: 'Shop__Share', label: 'Share: Shop', fields: [] },
  { name: 'Place__Feed', label: 'Feed: Place', fields: [] },
  { name: 'Conf__c', label: 'Conf', customSetting: true, fields: [name('Name')] },
];
const standardLabels = (language: string) =>
  language === 'es'
    ? {
        objects: { Account: { label: 'Cuenta', labelPlural: 'Cuentas', fields: { Name: 'Nombre de la cuenta', Site: 'Sede' } } },
        customKinds: { customSetting: { fields: { Name: 'Nombre' } }, share: { label: 'Compartir: {0}', fields: { RowCause: 'Causa' } } },
      }
    : undefined;

function labelOf(described: string, language = 'es') {
  const runtime = orgRuntime({ objects, org: { standardLabels }, user: { timeZone: 'GMT', locale: 'en_US', language } });
  const r = runtime.runAnonymous(`System.debug(${described});`, 'a.apex');
  return r.notImplemented ?? r.compileProblem ?? r.debug[0]?.message;
}

describe('the label a user of another language reads', () => {
  it.each([
    ['Account.SObjectType.getDescribe().getLabelPlural()', 'Cuentas'],
    ['Account.Name.getDescribe().getLabel()', 'Nombre de la cuenta'],
    ['Account.Site.getDescribe().getLabel()', 'Mi sede'],
    ['Place__c.Name.getDescribe().getLabel()', 'Place Name'],
    ['Conf__c.Name.getDescribe().getLabel()', 'Nombre'],
    ['Shop__Share.SObjectType.getDescribe().getLabel()', 'Compartir: Shop'],
    ['Place__Share.RowCause.getDescribe().getLabel()', 'Causa'],
  ])('%s is %s', (described, label) => expect(labelOf(described)).toBe(label));

  it('is the master label in English, and a Gap where the platform labels lack it', () => {
    expect(labelOf('Place__Share.SObjectType.getDescribe().getLabel()', 'en_US')).toBe('Share: Place');
    expect(labelOf('Place__Feed.SObjectType.getDescribe().getLabel()')).toContain('the label of Place__Feed in the language es');
    expect(labelOf('Place__Share.SObjectType.getDescribe().getLabel()')).toContain('the label of Place__Share in the language es');
    expect(labelOf('Account.Name.getDescribe().getLabel()', 'da')).toContain('the label of Account.Name in the language da');
  });
});
