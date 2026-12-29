// Building a default conformance org from a Dev Hub, step by step, on top of whatever an earlier attempt already made (org/README.md).

import { execFile } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { restingUser } from '../record/recording-user.ts';
import { openScratchOrg } from './scratch-org.ts';

const ORG_DIR = fileURLToPath(new URL('../../org', import.meta.url));
const CASES_DIR = fileURLToPath(new URL('../../cases', import.meta.url));

const ASYNC_LIB = '04tP6000003qA4nIAE';

const SCRATCH_DEF = {
  orgName: 'Company',
  edition: 'Developer',
  country: 'US',
  language: 'en_US',
};

const PERMISSION_SETS = [
  'Sb_Conformance',
  'Sb_Conformance_Hist',
  'Sb_Conformance_Lead',
  'Sb_Conformance_Readonly',
  'Sb_Conformance_Stop',
  'Sb_Conformance_Wf',
  'Sb_NpspRules',
  'Sb_NpspSaves',
  'Sb_NpspValues',
  'Sb_Open',
  'Sb_RecordTypeDefaults',
  'Sb_RecordTypes',
  'Sb_UiData',
];

export interface SfAnswer {
  status: number;
  message?: string;
  result?: unknown;
}

export type Sf = (args: string[], cwd?: string) => Promise<SfAnswer>;

export interface BuildOptions {
  alias: string;
  devHub: string;
  days: number;
  replace: boolean;
}

export interface BuildSeams {
  guard?: (alias: string) => Promise<unknown>;
  log?: (line: string) => void;
}

const sfCli: Sf = (args, cwd) =>
  new Promise((resolve) => {
    execFile('sf', [...args, '--json'], { cwd, maxBuffer: 64 * 1024 * 1024 }, (err, stdout) => {
      try {
        const answer = JSON.parse(stdout) as SfAnswer;
        resolve({ ...answer, status: answer.status ?? (err ? 1 : 0) });
      } catch (noJson) {
        resolve({ status: 1, message: `sf answered no JSON (${(noJson as Error).message}): ${err?.message ?? stdout.slice(0, 500)}` });
      }
    });
  });

function problemOf(answer: SfAnswer): string {
  const result = answer.result as { details?: { componentFailures?: { fullName: string; problem: string }[] | { fullName: string; problem: string } } } | undefined;
  const failures = [result?.details?.componentFailures ?? []].flat();
  if (failures.length) return failures.map((f) => `${f.fullName}: ${f.problem}`).join('; ');
  return answer.message ?? `sf ended with status ${answer.status}`;
}

async function ask<T>(sf: Sf, args: string[], cwd?: string): Promise<T> {
  const answer = await sf(args, cwd);
  if (answer.status !== 0) throw new Error(problemOf(answer));
  return answer.result as T;
}

interface Limit {
  name: string;
  max: number;
  remaining: number;
}

interface OrgInfo {
  Id: string;
  Status: string;
  Description: string | null;
}

async function checkDevHub(sf: Sf, hub: string): Promise<void> {
  const answer = await sf(['org', 'list', 'limits', '-o', hub]);
  if (answer.status !== 0) throw new Error(`${problemOf(answer)} If ${hub} is not authorized, a person authorizes it once: sf org login web --set-default-dev-hub --alias ${hub}`);
  for (const name of ['ActiveScratchOrgs', 'DailyScratchOrgs']) {
    const limit = (answer.result as Limit[]).find((l) => l.name === name);
    if (limit && limit.remaining < 1) throw new Error(`${hub} has no ${name} left (${limit.remaining} of ${limit.max})`);
  }
}

const usernameOf = async (sf: Sf, alias: string): Promise<string | undefined> => {
  const answer = await sf(['org', 'display', '-o', alias]);
  return answer.status === 0 ? (answer.result as { username?: string }).username : undefined;
};

async function listedByHub(sf: Sf, hub: string, description: string): Promise<OrgInfo | undefined> {
  const soql = "SELECT Id, Status, Description FROM ScratchOrgInfo WHERE Status IN ('New', 'Creating', 'Active') AND (ExpirationDate = null OR ExpirationDate > TODAY) ORDER BY CreatedDate DESC";
  return (await ask<{ records: OrgInfo[] }>(sf, ['data', 'query', '-o', hub, '-q', soql])).records.find((o) => o.Description === description);
}

async function makeOrg(sf: Sf, { devHub, days }: BuildOptions, alias: string, description: string, work: string): Promise<void> {
  const made = await listedByHub(sf, devHub, description);
  if (made) {
    const { username } = await ask<{ username: string }>(sf, ['org', 'resume', 'scratch', '-i', made.Id, '-w', '30']);
    await ask(sf, ['alias', 'set', `${alias}=${username}`]);
    return;
  }
  await checkDevHub(sf, devHub);
  const def = join(work, 'scratch-def.json');
  writeFileSync(def, JSON.stringify(SCRATCH_DEF));
  const answer = await sf(['org', 'create', 'scratch', '-v', devHub, '-f', def, '-a', alias, '-y', String(days), '-w', '30', '--description', description]);
  if (answer.status === 0) return;
  const after = await listedByHub(sf, devHub, description);
  const trace = after ? `The Dev Hub lists it as ${after.Id} (${after.Status}): run the script again to resume it.` : 'The Dev Hub lists no org for it.';
  throw new Error(`${problemOf(answer).replace(/\.$/, '')}. ${trace}`);
}

function apexActions(flowsDir: string): Set<string> {
  const names = new Set<string>();
  for (const file of readdirSync(flowsDir)) {
    for (const call of readFileSync(join(flowsDir, file), 'utf8').split('<actionCalls>').slice(1)) {
      const body = call.split('</actionCalls>')[0]!;
      const name = /<actionName>(\w+)<\/actionName>/.exec(body)?.[1];
      if (name && body.includes('<actionType>apex</actionType>')) names.add(name);
    }
  }
  return names;
}

export function groupedByElement(xml: string): string {
  return xml.replace(/(<PermissionSet\b[^>]*>\n)([\s\S]*)(<\/PermissionSet>)/, (_, open: string, inner: string, close: string) => {
    const elements = [...inner.matchAll(/^[ \t]*<(\w+)>[\s\S]*?<\/\1>\n/gm)];
    return `${open}${elements.sort((a, b) => a[1]!.localeCompare(b[1]!)).map((e) => e[0]).join('')}${close}`;
  });
}

function projectFor(work: string, username: string): string {
  const project = join(work, 'org');
  cpSync(ORG_DIR, project, { recursive: true });
  const site = join(project, 'main/default/sites/Sb_Site.site-meta.xml');
  writeFileSync(site, readFileSync(site, 'utf8').replace(/<siteAdmin>[^<]*<\/siteAdmin>/, `<siteAdmin>${username}</siteAdmin>`));
  const permissionSets = join(project, 'main/default/permissionsets');
  for (const file of readdirSync(permissionSets)) writeFileSync(join(permissionSets, file), groupedByElement(readFileSync(join(permissionSets, file), 'utf8')));
  const classes = join(project, 'main/default/classes');
  mkdirSync(classes, { recursive: true });
  const wanted = apexActions(join(project, 'main/default/flows'));
  for (const area of readdirSync(CASES_DIR)) {
    for (const name of wanted) {
      const source = join(CASES_DIR, area, 'classes', `${name}.cls`);
      if (!existsSync(source)) continue;
      cpSync(source, join(classes, `${name}.cls`));
      const meta = `${source}-meta.xml`;
      if (existsSync(meta)) cpSync(meta, join(classes, `${name}.cls-meta.xml`));
      else writeFileSync(join(classes, `${name}.cls-meta.xml`), '<?xml version="1.0" encoding="UTF-8"?>\n<ApexClass xmlns="http://soap.sforce.com/2006/04/metadata">\n    <apiVersion>68.0</apiVersion>\n    <status>Active</status>\n</ApexClass>\n');
    }
  }
  return project;
}

function deploysOf(project: string): { name: string; paths: string[] }[] {
  const root = 'main/default';
  const later = ['flows', 'classes'];
  return [
    { name: 'settings', paths: [`${root}/settings`] },
    ...['Sb_Event__e', 'Sb_Event2__e', 'Sb_Imm__e', 'Sb_Flow_Event__e', 'Sb_Flow_Event2__e'].map((event) => ({ name: `the platform event ${event}, in the order of the reference org's key prefixes`, paths: [`${root}/objects/${event}`] })),
    { name: 'metadata', paths: readdirSync(join(project, root)).filter((f) => !later.includes(f)).map((f) => `${root}/${f}`) },
    { name: 'the Apex actions of the flows', paths: [`${root}/classes`] },
    { name: 'everything', paths: [root] },
  ];
}

export async function buildConformanceOrg(options: BuildOptions, sf: Sf = sfCli, { guard = openScratchOrg, log = console.log }: BuildSeams = {}): Promise<{ username: string }> {
  const step = async <T>(name: string, run: () => Promise<T>): Promise<T> => {
    log(`step: ${name}`);
    try {
      return await run();
    } catch (err) {
      throw new Error(`step "${name}" failed: ${(err as Error).message}`);
    }
  };
  const work = mkdtempSync(join(tmpdir(), 'napex-org-build-'));
  try {
    const current = options.replace ? await usernameOf(sf, options.alias) : undefined;
    const alias = options.replace ? `${options.alias}-next` : options.alias;
    const description = `napex conformance ${options.alias}${current ? ` replacing ${current}` : ''}`;
    let username = await usernameOf(sf, alias);
    if (!username || username === current) {
      await step('check the Dev Hub', () => checkDevHub(sf, options.devHub));
      await step('create the org', () => makeOrg(sf, options, alias, description, work));
      username = await step('read the new org', async () => (await ask<{ username: string }>(sf, ['org', 'display', '-o', alias])).username);
    }
    await step('check that it is a scratch org', () => guard(alias));
    const project = projectFor(work, username!);
    const deploy = (path: string[]) => ask(sf, ['project', 'deploy', 'start', '-o', alias, '--ignore-conflicts', ...path.flatMap((p) => ['-d', p])], project);
    await step('install Async Lib', () => ask(sf, ['package', 'install', '-o', alias, '-p', ASYNC_LIB, '-w', '30', '-r', '--no-prompt']));
    for (const { name, paths } of deploysOf(project)) await step(`deploy ${name}`, () => deploy(paths));
    await step('assign the permission sets', () => ask(sf, ['org', 'assign', 'permset', '-o', alias, ...PERMISSION_SETS.flatMap((n) => ['-n', n])]));
    await step('set the running user', () =>
      ask(sf, ['data', 'update', 'record', '-o', alias, '-s', 'User', '-w', `Username='${username}'`, '-v', `TimeZoneSidKey=${restingUser().timeZone} LocaleSidKey=${restingUser().locale} LanguageLocaleKey=en_US`]),
    );
    if (options.replace) await step('move the alias', () => ask(sf, ['alias', 'set', `${options.alias}=${username}`]));
    return { username: username! };
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}
