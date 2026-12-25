import { describe, expect, it } from 'vitest';
import { SchemaStore, ORG_SETTINGS, unreadSettings, type SchemaIndex, type OrgSettings, type SObjectSchema } from '@napex/schema';
import { schemaOf as source } from '../test/source-folder.ts';
const ns = 'xmlns="http://soap.sforce.com/2006/04/metadata"';

const accountSchema = (...extra: string[]): SObjectSchema => ({
  name: 'Account',
  label: 'Account',
  keyPrefix: '001',
  fields: [{ name: 'Id', label: 'Id', type: 'id' }, ...extra.map((name) => ({ name, label: name, type: 'boolean' }))],
});

const emailXml = (on: boolean) => `<EmailAdministrationSettings ${ns}><enableEnhancedEmailEnabled>${on}</enableEnhancedEmailEnabled></EmailAdministrationSettings>`;
const productXml = (quantity: boolean, revenue: boolean) => `<ProductSettings ${ns}><enableQuantitySchedule>${quantity}</enableQuantitySchedule><enableRevenueSchedule>${revenue}</enableRevenueSchedule></ProductSettings>`;

describe('org settings from source', () => {
  it('reads the Settings files, and leaves unread what source does not show: a partial Account proves nothing it lacks', () => {
    const m = source({ 'force-app/settings/EmailAdministration.settings-meta.xml': emailXml(false), 'force-app/settings/Product.settings-meta.xml': productXml(true, false), 'force-app/settings/LeadConfig.settings-meta.xml': `<LeadConfigSettings ${ns}><shouldLeadConvertRequireValidation>false</shouldLeadConvertRequireValidation></LeadConfigSettings>` });
    expect(m.settings).toEqual({ personAccounts: undefined, multiCurrency: undefined, enhancedEmail: false, contactsToMultipleAccounts: undefined, productSchedules: true, leadConvertRequiresValidation: false });
  });

  it('proves a setting from a field of Account that source declares', () => {
    const m = source({
      'force-app/objects/Account/Account.object-meta.xml': `<CustomObject ${ns}><label>Account</label></CustomObject>`,
      'force-app/objects/Account/fields/IsPersonAccount.field-meta.xml': `<CustomField ${ns}><fullName>IsPersonAccount</fullName><label>P</label><type>Checkbox</type></CustomField>`,
    });
    expect(m.settings?.personAccounts).toBe(true);
  });

  it('has every setting unread with no settings files', () => {
    expect(source({ 'force-app/objects/Widget__c/Widget__c.object-meta.xml': `<CustomObject ${ns}><label>W</label></CustomObject>` }).settings).toEqual(unreadSettings());
  });
});

describe('org settings in a schema store', () => {
  const store = (settings: OrgSettings | undefined, account = accountSchema()) => {
    const index: SchemaIndex = {
      from: { org: 'dev', apiVersion: '68.0' },
      builtAt: '',
      complete: true,
      objects: [{ name: 'Account', keyPrefix: '001' }],
      customMetadata: [],
      ...(settings ? { settings: Object.fromEntries(Object.entries(settings).filter(([, v]) => v !== undefined)) } : {}),
    };
    return new SchemaStore(index, { object: () => account });
  };

  it('reads the settings with a value, the rest unread', () => {
    expect(store({ ...unreadSettings(), personAccounts: false, enhancedEmail: true }).orgSettings()).toEqual({ ...unreadSettings(), personAccounts: false, enhancedEmail: true });
  });

  it('has every setting unread when the index has none', () => {
    const settings = store(undefined).orgSettings();
    expect(settings).toEqual(unreadSettings());
    expect(Object.keys(settings)).toEqual([...ORG_SETTINGS]);
  });

  it('refuses a schema whose settings contradict its describe, naming the setting', () => {
    expect(() => store({ ...unreadSettings(), personAccounts: true })).toThrow(/personAccounts is on, but its describe has no Account\.IsPersonAccount/);
    expect(() => store({ ...unreadSettings(), multiCurrency: false }, accountSchema('CurrencyIsoCode'))).toThrow(/multiCurrency is off, but its describe has Account\.CurrencyIsoCode/);
  });
});
