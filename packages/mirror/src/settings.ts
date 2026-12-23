// The org settings the platform layer reads (docs/explanation/design/saves.md): one typed value, each setting true, false or unread; read from the describe or the org's settings metadata.

import { ORG_SETTINGS, unreadSettings, type OrgSetting, type OrgSettings } from '@napex/plugin-api';
import { childText, parseXml } from './xml.ts';
import type { SObjectSchema } from './format.ts';

// The names and the value type live in the plugin API, which the save reads them from.
export { ORG_SETTINGS, unreadSettings, type OrgSetting, type OrgSettings };

/** The settings the describe proves, each by a field of Account that exists with the setting and not without it. A whole Account proves them (they cannot be overridden); a partial one, as a mirror built from source has, leaves them unread for a project to state. */
export const DESCRIBE_PROVEN = {
  personAccounts: 'IsPersonAccount',
  multiCurrency: 'CurrencyIsoCode',
} as const satisfies Partial<Record<OrgSetting, string>>;

/** The Settings metadata types the other settings are read from. */
export const SETTINGS_TYPES = [
  'Account',
  'EmailAdministration',
  'Product',
] as const;

export type SettingsFiles = Partial<Record<(typeof SETTINGS_TYPES)[number], string>>;

/** A settings value from what a mirror file holds: a setting not there is unread. */
export function settingsFrom(stored: Partial<Record<string, boolean>> | undefined): OrgSettings {
  const out = unreadSettings();
  for (const s of ORG_SETTINGS) if (typeof stored?.[s] === 'boolean') out[s] = stored[s];
  return out;
}

/** The settings with a value, as a mirror file keeps them. */
export function storedSettings(settings: OrgSettings): Partial<Record<OrgSetting, boolean>> {
  return Object.fromEntries(ORG_SETTINGS.flatMap((s) => (settings[s] === undefined ? [] : [[s, settings[s]]]))) as Partial<Record<OrgSetting, boolean>>;
}

/** What Account's fields prove. An Account that may have more fields than listed proves only what is there. */
function provenBy(account: SObjectSchema | undefined, setting: keyof typeof DESCRIBE_PROVEN): boolean | undefined {
  if (!account) return undefined;
  // A stored object without fields has none listed (an empty list is left out of the file).
  if (account.fields?.some((f) => f.name === DESCRIBE_PROVEN[setting])) return true;
  return account.partial ? undefined : false;
}

const flag = (text: string | undefined) => (text === 'true' ? true : text === 'false' ? false : undefined);

/** The settings the Settings metadata files give. A setting whose file or element is missing stays unread. */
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
    productSchedules: quantity || revenue ? true : quantity === false && revenue === false ? false : undefined,
  };
}

/** The org settings of a mirror: what the describe proves, and what the settings metadata says of the rest. */
export function orgSettingsOf(objects: SObjectSchema[], files: SettingsFiles = {}): OrgSettings {
  const account = objects.find((o) => o.name === 'Account');
  return { ...unreadSettings(), ...readFiles(files), personAccounts: provenBy(account, 'personAccounts'), multiCurrency: provenBy(account, 'multiCurrency') };
}

/** Stops a mirror whose settings say what its describe contradicts. `account` is Account as the mirror holds it. */
export function checkSettings(settings: OrgSettings, account: SObjectSchema | undefined): void {
  for (const setting of Object.keys(DESCRIBE_PROVEN) as (keyof typeof DESCRIBE_PROVEN)[]) {
    const proven = provenBy(account, setting);
    if (settings[setting] === undefined || proven === undefined || settings[setting] === proven) continue;
    const field = `Account.${DESCRIBE_PROVEN[setting]}`;
    throw new Error(`the schema says ${setting} is ${settings[setting] ? 'on' : 'off'}, but its describe ${proven ? 'has' : 'has no'} ${field}`);
  }
}
