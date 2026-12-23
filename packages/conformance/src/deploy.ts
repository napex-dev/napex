// Deploying to a scratch org through the Metadata API: a suite's classes and triggers, unless the org already holds them, and switched settings (docs/explanation/design/principles.md).

import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { diskFile, orgSettingsOf, SETTINGS_TYPES, type SettingsFiles, type SObjectSchema } from '@napex/mirror';
import { xmlElements, xmlText } from '@napex/org-reader';
import { apiVersionOf } from '@napex/project';
import { classFiles, triggerFiles } from './index.ts';
import type { ScratchOrg } from './scratch-org.ts';
import { switchXml, type OrgIo } from './variants.ts';
import { zipOf } from './zip.ts';

const POLL_MS = 300;
const DEPLOY_TIMEOUT_MS = 10 * 60_000;

/** Files of one deploy by their path in the package, without package.xml; `members` names them by metadata type. */
interface Package {
  members: Record<string, string[]>;
  files: Map<string, string>;
}

/** Deploys a package and waits for it. A deploy that fails changes nothing in the org. */
async function deployPackage(org: ScratchOrg, { members, files }: Package): Promise<void> {
  const types = Object.entries(members).map(([type, names]) => `<types>${names.map((n) => `<members>${n}</members>`).join('')}<name>${type}</name></types>`);
  const manifest = `<?xml version="1.0" encoding="UTF-8"?>\n<Package xmlns="http://soap.sforce.com/2006/04/metadata">${types.join('')}<version>${org.apiVersion}</version></Package>\n`;
  const zip = zipOf(new Map([['package.xml', manifest], ...files])).toString('base64');
  const started = await org.soap('metadata', `<deploy><ZipFile>${zip}</ZipFile><DeployOptions><rollbackOnError>true</rollbackOnError><singlePackage>true</singlePackage></DeployOptions></deploy>`);
  const id = xmlText(started, 'id');
  if (!id) throw new Error('the org did not start the deploy');
  for (const deadline = Date.now() + DEPLOY_TIMEOUT_MS; ; ) {
    const status = await org.soap('metadata', `<checkDeployStatus><asyncProcessId>${id}</asyncProcessId><includeDetails>true</includeDetails></checkDeployStatus>`);
    if (xmlText(status, 'done') === 'true') {
      if (xmlText(status, 'status') === 'Succeeded') return;
      const failures = xmlElements(status, 'componentFailures').map((f) => `${xmlText(f, 'fileName')}:${xmlText(f, 'lineNumber') ?? '?'} ${xmlText(f, 'problem')}`);
      throw new Error(failures.join('; ') || xmlText(status, 'errorMessage') || `the deploy ended as ${xmlText(status, 'status')}`);
    }
    if (Date.now() > deadline) throw new Error(`deploy ${id} is not done after 10 minutes`);
    await delay(POLL_MS);
  }
}

/** A class or trigger as the org should hold it. */
interface ApexSource {
  type: 'ApexClass' | 'ApexTrigger';
  name: string;
  body: string;
  apiVersion: number;
}

/** What the Tooling API says of a class or trigger in the org. */
interface DeployedApex {
  Name: string;
  Body: string;
  ApiVersion: number;
  Status: string;
  IsValid: boolean;
}

/**
 * Whether the org holds exactly these sources, compiled. It asks the org, not a note of the last deploy: agents share
 * the scratch orgs, and another one may have deployed since. The org drops whitespace at the end of a body.
 */
async function holds(org: ScratchOrg, sources: ApexSource[]): Promise<boolean> {
  const byType = (['ApexClass', 'ApexTrigger'] as const).map((type) => ({ type, wanted: sources.filter((s) => s.type === type) }));
  const matches = await Promise.all(
    byType.map(async ({ type, wanted }) => {
      if (!wanted.length) return true;
      const soql = `SELECT Name, Body, ApiVersion, Status, IsValid FROM ${type} WHERE NamespacePrefix = null AND Name IN (${wanted.map((s) => `'${s.name}'`).join(', ')})`;
      const { records } = (await org.rest(`/tooling/query?q=${encodeURIComponent(soql)}`)) as { records: DeployedApex[] };
      const deployed = new Map(records.map((r) => [r.Name, r]));
      return wanted.every((s) => {
        const d = deployed.get(s.name);
        return d !== undefined && d.IsValid && d.Status === 'Active' && d.ApiVersion === s.apiVersion && d.Body.trimEnd() === s.body.trimEnd();
      });
    }),
  );
  return matches.every(Boolean);
}

/** Makes the org hold a suite's classes and triggers; says whether that took a deploy. */
export async function deployClasses(classesDir: string, org: ScratchOrg): Promise<'deployed' | 'unchanged'> {
  const sources = [...classFiles(classesDir), ...triggerFiles(classesDir)].map((file): ApexSource => {
    const trigger = file.endsWith('.trigger');
    return {
      type: trigger ? 'ApexTrigger' : 'ApexClass',
      name: basename(file, trigger ? '.trigger' : '.cls'),
      body: readFileSync(file, 'utf8'),
      // A `-meta.xml` beside the case's class sets its apiVersion; otherwise the org's current one.
      apiVersion: apiVersionOf(diskFile(file)) ?? Number(org.apiVersion),
    };
  });
  if (await holds(org, sources)) return 'unchanged';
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
  await deployPackage(org, pkg).catch((err: Error) => {
    throw new Error(`deploy of ${classesDir} failed: ${err.message}`);
  });
  return 'deployed';
}

/** The recorder's view of a scratch org: its settings from the Settings metadata and Account's describe, and a deploy of switched settings. */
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
      for (const s of switched) {
        const { type, xml } = switchXml(s);
        pkg.members.Settings!.push(type);
        pkg.files.set(`settings/${type}.settings`, xml);
      }
      await deployPackage(org, pkg).catch((err: Error) => {
        throw new Error(`deploying the switched settings failed: ${err.message}`);
      });
    },
  };
}
