// The org settings the platform layer reads (docs/explanation/design/saves.md): one typed value, each setting true, false or unread; read from the describe or the org's settings metadata.

import { ORG_SETTINGS, unreadSettings, type OrgSetting, type OrgSettings } from '@napex/apex-model';
import { childText, parseXml } from './source/xml.ts';
import type { SObjectSchema } from './format.ts';

export { ORG_SETTINGS, unreadSettings, type OrgSetting, type OrgSettings };

const DESCRIBE_PROVEN = {
  personAccounts: 'IsPersonAccount',
  multiCurrency: 'CurrencyIsoCode',
} as const satisfies Partial<Record<OrgSetting, string>>;

export const SETTINGS_TYPES = [
  'Account',
  'EmailAdministration',
  'LeadConfig',
  'Product',
] as const;

export type SettingsFiles = Partial<Record<(typeof SETTINGS_TYPES)[number], string>>;

export function settingsFrom(stored: Partial<Record<string, boolean>> | undefined): OrgSettings {
  const out = unreadSettings();
  for (const s of ORG_SETTINGS) if (typeof stored?.[s] === 'boolean') out[s] = stored[s];
  return out;
}

export function storedSettings(settings: OrgSettings): Partial<Record<OrgSetting, boolean>> {
  return Object.fromEntries(ORG_SETTINGS.flatMap((s) => (settings[s] === undefined ? [] : [[s, settings[s]]]))) as Partial<Record<OrgSetting, boolean>>;
}

function provenBy(account: SObjectSchema | undefined, setting: keyof typeof DESCRIBE_PROVEN): boolean | undefined {
  if (!account) return undefined;
  if (account.fields?.some((f) => f.name === DESCRIBE_PROVEN[setting])) return true;
  return account.partial ? undefined : false;
}

const flag = (text: string | undefined) => (text === 'true' ? true : text === 'false' ? false : undefined);

function readFiles(files: SettingsFiles): Partial<OrgSettings> {
  const value = (type: keyof SettingsFiles, element: string) => {
    const xml = files[type];
    return xml === undefined ? undefined : flag(childText(parseXml(xml, `${type}.settings-meta.xml`), element));
  };
  const quantity = value('Product', 'enableQuantitySchedule');
  const revenue = value('Product', 'enableRevenueSchedule');
  return {
    enhancedEmail: value('EmailAdministration', 'enableEnhancedEmailEnabled'),
    contactsToMultipleAccounts: value('Account', 'enableRelateContactToMultipleAccounts'),
    leadConvertRequiresValidation: value('LeadConfig', 'shouldLeadConvertRequireValidation'),
    productSchedules: quantity || revenue ? true : quantity === false && revenue === false ? false : undefined,
  };
}

export function orgSettingsOf(objects: SObjectSchema[], files: SettingsFiles = {}): OrgSettings {
  const account = objects.find((o) => o.name === 'Account');
  return { ...unreadSettings(), ...readFiles(files), personAccounts: provenBy(account, 'personAccounts'), multiCurrency: provenBy(account, 'multiCurrency') };
}

export function checkSettings(settings: OrgSettings, account: SObjectSchema | undefined): void {
  for (const setting of Object.keys(DESCRIBE_PROVEN) as (keyof typeof DESCRIBE_PROVEN)[]) {
    const proven = provenBy(account, setting);
    if (settings[setting] === undefined || proven === undefined || settings[setting] === proven) continue;
    const field = `Account.${DESCRIBE_PROVEN[setting]}`;
    throw new Error(`the schema says ${setting} is ${settings[setting] ? 'on' : 'off'}, but its describe ${proven ? 'has' : 'has no'} ${field}`);
  }
}
