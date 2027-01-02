// Deploying to a scratch org through the Metadata API: a suite's classes and triggers, unless the org already holds them, and switched settings (docs/explanation/design/principles.md).

import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { diskFile, orgSettingsOf, SETTINGS_TYPES, type SettingsFiles, type SObjectSchema } from '@napex/schema';
import { xmlElements, xmlText } from './connection.ts';
import { apiVersionOf } from '@napex/project';
import { classFiles, triggerFiles } from '../case.ts';
import type { CompileProblem } from '../recordings.ts';
import type { ScratchOrg } from './scratch-org.ts';
import { switchFiles, type OrgIo } from './variants.ts';
import { zipOf } from './zip.ts';

const POLL_MS = 300;
const DEPLOY_TIMEOUT_MS = 10 * 60_000;

export interface Package {
  members: Record<string, string[]>;
  files: Map<string, string>;
}

interface DeployOptions {
  checkOnly?: boolean;
  keepAccepted?: boolean;
  mostPendingMs?: number;
}

export class PendingDeployError extends Error {}

async function deployStatus(org: ScratchOrg, { members, files }: Package, { checkOnly = false, keepAccepted = false, mostPendingMs = Infinity }: DeployOptions = {}): Promise<string> {
  const types = Object.entries(members).map(([type, names]) => `<types>${names.map((n) => `<members>${n}</members>`).join('')}<name>${type}</name></types>`);
  const manifest = `<?xml version="1.0" encoding="UTF-8"?>\n<Package xmlns="http://soap.sforce.com/2006/04/metadata">${types.join('')}<version>${org.apiVersion}</version></Package>\n`;
  const zip = zipOf(new Map([['package.xml', manifest], ...files])).toString('base64');
  const started = await org.soap('metadata', `<deploy><ZipFile>${zip}</ZipFile><DeployOptions>${checkOnly ? '<checkOnly>true</checkOnly>' : ''}<rollbackOnError>${!keepAccepted}</rollbackOnError><singlePackage>true</singlePackage></DeployOptions></deploy>`);
  const id = xmlText(started, 'id');
  if (!id) throw new Error('the org did not start the deploy');
  const began = Date.now();
  for (const deadline = began + DEPLOY_TIMEOUT_MS; ; ) {
    const status = await org.soap('metadata', `<checkDeployStatus><asyncProcessId>${id}</asyncProcessId><includeDetails>true</includeDetails></checkDeployStatus>`);
    const at = xmlText(status, 'status') ?? '';
    if (at.startsWith('Cancel')) throw new PendingDeployError(`${org.targetOrg} left a deploy pending for ${mostPendingMs} ms`);
    if (xmlText(status, 'done') === 'true') return status;
    if (at === 'Pending' && Date.now() - began > mostPendingMs)
      await org.soap('metadata', `<cancelDeploy><String>${id}</String></cancelDeploy>`).catch((err: Error) => console.log(`${org.targetOrg} did not cancel deploy ${id}: ${err.message}`));
    if (Date.now() > deadline) throw new Error(`deploy ${id} is not done after 10 minutes`);
    await delay(POLL_MS);
  }
}

function failureOf(status: string): Error {
  const failures = xmlElements(status, 'componentFailures').map((f) => `${xmlText(f, 'fileName')}:${xmlText(f, 'lineNumber') ?? '?'} ${xmlText(f, 'problem')}`);
  return new Error(failures.join('; ') || xmlText(status, 'errorMessage') || `the deploy ended as ${xmlText(status, 'status')}`);
}

async function deployPackage(org: ScratchOrg, pkg: Package): Promise<void> {
  const status = await deployStatus(org, pkg);
  if (xmlText(status, 'status') !== 'Succeeded') throw failureOf(status);
}

export interface ApexSource {
  type: 'ApexClass' | 'ApexTrigger';
  name: string;
  body: string;
  apiVersion: number;
}

interface DeployedApex {
  Name: string;
  Body: string;
  ApiVersion: number;
  Status: string;
  IsValid: boolean;
}

const NAMES_PER_QUERY = 200;

async function deployedOf(org: ScratchOrg, type: ApexSource['type'], names: string[]): Promise<DeployedApex[]> {
  const soql = `SELECT Name, Body, ApiVersion, Status, IsValid FROM ${type} WHERE NamespacePrefix = null AND Name IN (${names.map((n) => `'${n}'`).join(', ')})`;
  const rows: DeployedApex[] = [];
  for (let path: string | undefined = `/tooling/query?q=${encodeURIComponent(soql)}`; path; ) {
    const page = (await org.rest(path)) as { records: DeployedApex[]; nextRecordsUrl?: string };
    rows.push(...page.records);
    path = page.nextRecordsUrl?.replace(/^\/services\/data\/v[\d.]+/, '');
  }
  return rows;
}

async function notHeld(org: ScratchOrg, sources: ApexSource[]): Promise<ApexSource[]> {
  const asked = (['ApexClass', 'ApexTrigger'] as const).flatMap((type) => {
    const names = sources.filter((s) => s.type === type).map((s) => s.name);
    return Array.from({ length: Math.ceil(names.length / NAMES_PER_QUERY) }, (_, i) => deployedOf(org, type, names.slice(i * NAMES_PER_QUERY, (i + 1) * NAMES_PER_QUERY)).then((rows) => rows.map((row) => [`${type} ${row.Name}`, row] as const)));
  });
  const deployed = new Map((await Promise.all(asked)).flat());
  return sources.filter((s) => {
    const d = deployed.get(`${s.type} ${s.name}`);
    return !(d && d.IsValid && d.Status === 'Active' && d.ApiVersion === s.apiVersion && d.Body.trimEnd() === s.body.trimEnd());
  });
}

export function packageOf(sources: ApexSource[]): Package {
  const pkg: Package = { members: {}, files: new Map() };
  for (const s of sources) {
    const path = s.type === 'ApexTrigger' ? `triggers/${s.name}.trigger` : `classes/${s.name}.cls`;
    (pkg.members[s.type] ??= []).push(s.name);
    pkg.files.set(path, s.body);
    pkg.files.set(
      `${path}-meta.xml`,
      `<?xml version="1.0" encoding="UTF-8"?>\n<${s.type} xmlns="http://soap.sforce.com/2006/04/metadata">\n    <apiVersion>${s.apiVersion.toFixed(1)}</apiVersion>\n    <status>Active</status>\n</${s.type}>\n`,
    );
  }
  return pkg;
}

export async function compileProblemsIn(org: ScratchOrg, classes: { name: string; body: string; apiVersion: number | null; trigger?: true }[]): Promise<Map<string, CompileProblem[]>> {
  const sources = classes.map(({ name, body, apiVersion, trigger }): ApexSource => ({ type: trigger ? 'ApexTrigger' : 'ApexClass', name, body, apiVersion: apiVersion ?? Number(org.apiVersion) }));
  return problemsByName(await deployStatus(org, packageOf(sources), { checkOnly: true }));
}

export async function flowProblemsIn(org: ScratchOrg, flows: readonly { name: string; xml: string }[], { keep }: { keep: boolean }): Promise<Map<string, CompileProblem[]>> {
  const pkg: Package = { members: { Flow: flows.map((f) => f.name) }, files: new Map(flows.map((f) => [`flows/${f.name}.flow`, f.xml])) };
  return problemsByName(await deployStatus(org, pkg, { checkOnly: !keep }));
}

export const deployAccepted = async (org: ScratchOrg, pkg: Package, mostPendingMs?: number): Promise<Map<string, CompileProblem[]>> => problemsByName(await deployStatus(org, pkg, { keepAccepted: true, mostPendingMs }));

const destructive = (members: Record<string, string[]>): string =>
  `<?xml version="1.0" encoding="UTF-8"?>\n<Package xmlns="http://soap.sforce.com/2006/04/metadata">${Object.entries(members)
    .filter(([, names]) => names.length)
    .map(([type, names]) => `<types>${names.map((n) => `<members>${n}</members>`).join('')}<name>${type}</name></types>`)
    .join('')}</Package>\n`;

export const removeMembers = (org: ScratchOrg, members: Record<string, string[]>): Promise<Map<string, CompileProblem[]>> => deployAccepted(org, { members: {}, files: new Map([['destructiveChanges.xml', destructive(members)]]) });

function problemsByName(status: string): Map<string, CompileProblem[]> {
  const out = new Map<string, CompileProblem[]>();
  for (const f of xmlElements(status, 'componentFailures')) {
    const name = xmlText(f, 'fullName') ?? '';
    const line = xmlText(f, 'lineNumber');
    out.set(name, [...(out.get(name) ?? []), { message: xmlText(f, 'problem') ?? '', line: line ? Number(line) : null }]);
  }
  if (!out.size && xmlText(status, 'status') !== 'Succeeded') throw failureOf(status);
  return out;
}

export function sourcesIn(classesDir: string, org: ScratchOrg): ApexSource[] {
  return [...classFiles(classesDir), ...triggerFiles(classesDir)].map((file): ApexSource => {
    const trigger = file.endsWith('.trigger');
    return {
      type: trigger ? 'ApexTrigger' : 'ApexClass',
      name: basename(file, trigger ? '.trigger' : '.cls'),
      body: readFileSync(file, 'utf8'),
      apiVersion: apiVersionOf(diskFile(file)) ?? Number(org.apiVersion),
    };
  });
}

export async function deploySources(org: ScratchOrg, needed: ApexSource[], suite = needed): Promise<string[]> {
  const stale = await notHeld(org, needed);
  if (!stale.length) return [];
  try {
    await deployPackage(org, packageOf(stale));
    return stale.map((s) => s.name);
  } catch (refusal) {
    const all = suite === needed ? [] : await notHeld(org, suite);
    if (all.length <= stale.length) throw refusal;
    await deployPackage(org, packageOf(all)).catch(() => {
      throw refusal;
    });
    return all.map((s) => s.name);
  }
}

export async function deployClasses(classesDir: string, org: ScratchOrg): Promise<'deployed' | 'unchanged'> {
  const deployed = await deploySources(org, sourcesIn(classesDir, org)).catch((err: Error) => {
    throw new Error(`deploy of ${classesDir} failed: ${err.message}`);
  });
  return deployed.length ? 'deployed' : 'unchanged';
}

export async function removeClasses(classesDir: string, org: ScratchOrg): Promise<void> {
  const pkg: Package = { members: {}, files: new Map() };
  const names = (files: string[]) => files.map((f) => basename(f).replace(/\.\w+$/, ''));
  pkg.files.set('destructiveChanges.xml', destructive({ ApexClass: names(classFiles(classesDir)), ApexTrigger: names(triggerFiles(classesDir)) }));
  await deployPackage(org, pkg).catch((err: Error) => {
    throw new Error(`removing ${classesDir} from the org failed: ${err.message}`);
  });
}

export function orgIoOf(org: ScratchOrg): OrgIo {
  return {
    async readSettings() {
      const [account, ...settings] = await Promise.all([
        org.rest('/sobjects/Account/describe') as Promise<Pick<SObjectSchema, 'fields'>>,
        ...SETTINGS_TYPES.map((t) => org.soap('metadata', `<readMetadata><type>${t}Settings</type><fullNames>${t}</fullNames></readMetadata>`)),
      ]);
      if (!account.fields?.length) throw new Error(`could not describe Account in ${org.targetOrg}`);
      const files: SettingsFiles = {};
      for (const [i, t] of SETTINGS_TYPES.entries()) {
        const record = xmlElements(settings[i]!, 'records')[0];
        if (record) files[t] = `<${t}Settings>${record}</${t}Settings>`;
      }
      return orgSettingsOf([{ name: 'Account', fields: account.fields } as SObjectSchema], files);
    },
    async deploySwitch(_targetOrg, switched) {
      const pkg: Package = { members: { Settings: [] }, files: new Map() };
      for (const { type, xml } of switchFiles(switched)) {
        pkg.members.Settings!.push(type);
        pkg.files.set(`settings/${type}.settings`, xml);
      }
      await deployPackage(org, pkg).catch((err: Error) => {
        throw new Error(`deploying the switched settings failed: ${err.message}`);
      });
    },
  };
}
