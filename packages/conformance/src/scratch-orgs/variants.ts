// Org variants of the conformance org (docs/explanation/design/saves.md): the scratch-def of each variant, a case's variant header, and the recorder's check of the org's settings.

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { InstallKind } from '@napex/org/access';
import { ORG_SETTINGS, type OrgSetting, type OrgSettings } from '@napex/schema';

export const VARIANTS_DIR = fileURLToPath(new URL('../../org/variants', import.meta.url));

export const DEFAULT_VARIANT = 'default';

export interface Switch {
  setting: OrgSetting;
  value: boolean;
}

export interface CaseHeader {
  variant: string;
  switched: Switch[];
  coverage?: true;
}

const ONE_WAY: readonly OrgSetting[] = ['personAccounts', 'multiCurrency', 'contactsToMultipleAccounts'];
const SWITCHABLE = ORG_SETTINGS.filter((s) => !ONE_WAY.includes(s));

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

export function variantSettings(name: string, dir = VARIANTS_DIR): Partial<Record<OrgSetting, boolean>> {
  const file = join(dir, `${name}.scratch-def.json`);
  if (!existsSync(file)) throw new Error(`no org variant "${name}": ${file} does not exist`);
  const settings = (JSON.parse(readFileSync(file, 'utf8')) as { napexSettings?: Partial<Record<string, unknown>> }).napexSettings;
  if (!settings) throw new Error(`${file} records no org settings: add "napexSettings"`);
  for (const s of ORG_SETTINGS) if (typeof settings[s] !== 'boolean') throw new Error(`${file}: napexSettings.${s} must be true or false`);
  return settings as Record<OrgSetting, boolean>;
}

export function variantNamespace(name: string, dir = VARIANTS_DIR): string | undefined {
  const file = join(dir, `${name}.scratch-def.json`);
  return existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as { napexNamespace?: string }).napexNamespace : undefined;
}

export function variantInstall(name: string, dir = VARIANTS_DIR): InstallKind | undefined {
  const file = join(dir, `${name}.scratch-def.json`);
  return existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as { napexInstall?: InstallKind }).napexInstall : undefined;
}

function expectedSettings(header: CaseHeader, dir = VARIANTS_DIR): Partial<Record<OrgSetting, boolean>> {
  const out = { ...variantSettings(header.variant, dir) };
  for (const s of header.switched) out[s.setting] = s.value;
  return out;
}

export function settingsMismatch(expected: Partial<Record<OrgSetting, boolean>>, actual: OrgSettings): string[] {
  const show = (v: boolean | undefined) => (v === undefined ? 'unread' : v ? 'on' : 'off');
  return ORG_SETTINGS.flatMap((s) => (expected[s] === undefined || expected[s] === actual[s] ? [] : [`${s}: the case needs ${show(expected[s])}, the org has ${show(actual[s])}`]));
}

export interface OrgIo {
  readSettings(targetOrg: string): OrgSettings | Promise<OrgSettings>;
  deploySwitch(targetOrg: string, switched: Switch[]): void | Promise<void>;
}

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

export async function unswitchOrg(header: CaseHeader, targetOrg: string, io: OrgIo, dir = VARIANTS_DIR): Promise<void> {
  if (!header.switched.length) return;
  const own = variantSettings(header.variant, dir);
  await io.deploySwitch(
    targetOrg,
    header.switched.map(({ setting }) => ({ setting, value: own[setting]! })),
  );
}

const SWITCH_ELEMENTS = {
  enhancedEmail: ['EmailAdministration', ['enableEnhancedEmailEnabled']],
  middleNames: ['Name', ['enableMiddleName']],
  nameSuffixes: ['Name', ['enableNameSuffix']],
  productSchedules: ['Product', ['enableQuantitySchedule', 'enableRevenueSchedule']],
} as const;

type SwitchType = (typeof SWITCH_ELEMENTS)[keyof typeof SWITCH_ELEMENTS][0];

export function switchFiles(switched: Switch[]): { type: SwitchType; xml: string }[] {
  const bodies = new Map<SwitchType, string[]>();
  for (const sw of switched) {
    const entry = (SWITCH_ELEMENTS as Partial<Record<OrgSetting, readonly [SwitchType, readonly string[]]>>)[sw.setting];
    if (!entry) throw new Error(`${sw.setting} cannot be switched by a deploy`);
    const [type, names] = entry;
    bodies.set(type, [...(bodies.get(type) ?? []), ...names.map((n) => `    <${n}>${sw.value}</${n}>`)]);
  }
  return [...bodies].map(([type, body]) => ({ type, xml: `<?xml version="1.0" encoding="UTF-8"?>\n<${type}Settings xmlns="http://soap.sforce.com/2006/04/metadata">\n${body.join('\n')}\n</${type}Settings>\n` }));
}
