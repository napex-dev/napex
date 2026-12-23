// Org variants of the conformance org (docs/explanation/design/saves.md): the scratch-def of each variant, a case's variant header, and the recorder's check of the org's settings.

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ORG_SETTINGS, type OrgSetting, type OrgSettings } from '@napex/mirror';

/** Where the variants are written down: `<name>.scratch-def.json` each, with the org settings it records under `napexSettings`. */
export const VARIANTS_DIR = fileURLToPath(new URL('../org/variants', import.meta.url));

export const DEFAULT_VARIANT = 'default';

/** A setting a case switches, and the value it switches it to. */
export interface Switch {
  setting: OrgSetting;
  value: boolean;
}

/** What a case's header lines say: `// variant: <name>` and `// switch: <setting>[=true|false], ...`. */
export interface CaseHeader {
  variant: string;
  switched: Switch[];
  /** `// coverage`: a test case that records the org's code coverage. */
  coverage?: true;
}

/**
 * One-way settings: no switch deploys them, a variant of its own has them (spec 73, story 38). Contacts to Multiple Accounts is one too:
 * enabled through the Metadata API (a Settings deploy, a scratch-def) it leaves the org without AccountContactRelation, so it is enabled
 * once by hand in Setup (Account Settings) in the org of the `multi-account-contacts` variant.
 */
const ONE_WAY: readonly OrgSetting[] = ['personAccounts', 'multiCurrency', 'contactsToMultipleAccounts'];
const SWITCHABLE = ORG_SETTINGS.filter((s) => !ONE_WAY.includes(s));

/** The header comment lines at the top of a case. Reading stops at the first line that is not a comment. */
export function parseCaseHeader(source: string): CaseHeader {
  const header: CaseHeader = { variant: DEFAULT_VARIANT, switched: [] };
  for (const line of source.split('\n')) {
    const text = line.trim();
    if (text && !text.startsWith('//')) break;
    if (/^\/\/\s*coverage$/i.test(text)) header.coverage = true;
    const m = /^\/\/\s*(variant|switch)\s*:\s*(.*)$/i.exec(text);
    if (!m) continue;
    if (m[1]!.toLowerCase() === 'variant') header.variant = m[2]!.trim();
    else {
      for (const item of m[2]!.split(',').map((s) => s.trim()).filter(Boolean)) {
        const [name, value = 'true'] = item.split('=').map((s) => s.trim());
        const setting = SWITCHABLE.find((s) => s === name);
        if (!setting) throw new Error(`// switch: ${name} is not a setting a case can switch. Switchable: ${SWITCHABLE.join(', ')}`);
        if (value !== 'true' && value !== 'false') throw new Error(`// switch: ${name}=${value}: the value is true or false`);
        header.switched.push({ setting, value: value === 'true' });
      }
    }
  }
  return header;
}

/** The org settings a variant records: its scratch-def's `napexSettings`. */
export function variantSettings(name: string, dir = VARIANTS_DIR): Partial<Record<OrgSetting, boolean>> {
  const file = join(dir, `${name}.scratch-def.json`);
  if (!existsSync(file)) throw new Error(`no org variant "${name}": ${file} does not exist`);
  const settings = (JSON.parse(readFileSync(file, 'utf8')) as { napexSettings?: Partial<Record<string, unknown>> }).napexSettings;
  if (!settings) throw new Error(`${file} records no org settings: add "napexSettings"`);
  for (const s of ORG_SETTINGS) if (typeof settings[s] !== 'boolean') throw new Error(`${file}: napexSettings.${s} must be true or false`);
  return settings as Record<OrgSetting, boolean>;
}

/** The settings a case expects in the org: its variant's, with the case's switches applied. */
export function expectedSettings(header: CaseHeader, dir = VARIANTS_DIR): Partial<Record<OrgSetting, boolean>> {
  const out = { ...variantSettings(header.variant, dir) };
  for (const s of header.switched) out[s.setting] = s.value;
  return out;
}

/** What differs between the settings a case expects and the org's, one line each; nothing when the org matches. */
export function settingsMismatch(expected: Partial<Record<OrgSetting, boolean>>, actual: OrgSettings): string[] {
  const show = (v: boolean | undefined) => (v === undefined ? 'unread' : v ? 'on' : 'off');
  return ORG_SETTINGS.flatMap((s) => (expected[s] === undefined || expected[s] === actual[s] ? [] : [`${s}: the case needs ${show(expected[s])}, the org has ${show(actual[s])}`]));
}

/** What the recorder needs from the org; the CLI passes the sf-backed one, tests their own. */
export interface OrgIo {
  readSettings(targetOrg: string): OrgSettings | Promise<OrgSettings>;
  deploySwitch(targetOrg: string, switched: Switch[]): void | Promise<void>;
}

/**
 * Makes the connected org fit the case, or refuses. The settings the case does not switch must match its variant's
 * before anything is deployed; then the switches are deployed, and the org is read again to confirm the case's own.
 */
export async function prepareOrg(header: CaseHeader, targetOrg: string, io: OrgIo, dir = VARIANTS_DIR): Promise<void> {
  const expected = expectedSettings(header, dir);
  const refuse = (lines: string[]) => {
    throw new Error(`refusing to record in ${targetOrg}: its settings do not match variant "${header.variant}": ${lines.join('; ')}`);
  };
  const switched = new Set(header.switched.map((s) => s.setting));
  const unswitched = Object.fromEntries(Object.entries(expected).filter(([s]) => !switched.has(s as OrgSetting)));
  const before = settingsMismatch(unswitched, await io.readSettings(targetOrg));
  if (before.length) refuse(before);
  if (!header.switched.length) return;
  await io.deploySwitch(targetOrg, header.switched);
  const after = settingsMismatch(expected, await io.readSettings(targetOrg));
  if (after.length) refuse(after);
}

/** The Settings metadata that switches a setting. */
export function switchXml(sw: Switch): { type: 'Account' | 'EmailAdministration' | 'Product'; xml: string } {
  const elements = {
    enhancedEmail: ['EmailAdministration', ['enableEnhancedEmailEnabled']],
    productSchedules: ['Product', ['enableQuantitySchedule', 'enableRevenueSchedule']],
  } as const;
  const entry = (elements as Record<string, readonly [string, readonly string[]]>)[sw.setting];
  if (!entry) throw new Error(`${sw.setting} cannot be switched by a deploy`);
  const [type, names] = entry;
  const body = names.map((n) => `    <${n}>${sw.value}</${n}>`).join('\n');
  return {
    type: type as 'Account' | 'EmailAdministration' | 'Product',
    xml: `<?xml version="1.0" encoding="UTF-8"?>\n<${type}Settings xmlns="http://soap.sforce.com/2006/04/metadata">\n${body}\n</${type}Settings>\n`,
  };
}

