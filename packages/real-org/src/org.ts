// Reads the schema of a connected org through the REST API. Only reads.

import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runSf, sfReason } from './sf.ts';
import type { Rest } from './rest.ts';
import { fromDescribe, type Describe } from './describe.ts';
import { withBlankSettings } from './formulas.ts';
import { withRollups } from './rollups.ts';
import { particlesOf, withParticles } from './particles.ts';
import { orgSettingsOf, SETTINGS_TYPES, SETUP_FILTERS, SETUP_OBJECTS, type ApexTypeNames, type ReadSchema, type SObjectSchema, type SettingsFiles } from '@napex/schema';
import type { CustomMetadataRecord } from '@napex/apex-model';

export type { Rest } from './rest.ts';

export function sfSettingsFiles(targetOrg: string): () => Promise<SettingsFiles> {
  return async () => {
    const dir = mkdtempSync(join(tmpdir(), 'napex-settings-'));
    try {
      writeFileSync(join(dir, 'sfdx-project.json'), JSON.stringify({ packageDirectories: [{ path: 'src', default: true }], sourceApiVersion: '60.0' }));
      mkdirSync(join(dir, 'src'));
      const args = ['project', 'retrieve', 'start', '--target-org', targetOrg, '--json', ...SETTINGS_TYPES.flatMap((t) => ['--metadata', `Settings:${t}`])];
      await runSf(args, { cwd: dir }).catch((err: Error) => {
        throw new Error(sfReason(err) ?? err.message);
      });
      const out: SettingsFiles = {};
      for (const t of SETTINGS_TYPES) {
        const file = join(dir, 'src', 'main', 'default', 'settings', `${t}.settings-meta.xml`);
        if (existsSync(file)) out[t] = readFileSync(file, 'utf8');
      }
      return out;
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  };
}

export interface OrgProgress {
  (event: { step: 'objects' | 'fields' | 'customMetadata' | 'records'; done: number; total: number }): void;
}

const BATCH = 25;

async function pool<T, R>(items: T[], limit: number, task: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      out[i] = await task(items[i]!);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return out;
}

export async function schemaFromOrg(
  org: string,
  apiVersion: string,
  rest: Rest,
  options: { concurrency?: number; progress?: OrgProgress; instanceUrl?: string; settingsFiles?: () => Promise<SettingsFiles> } = {},
): Promise<ReadSchema & { skipped: string[] }> {
  const concurrency = options.concurrency ?? 8;
  const global = (await rest('/sobjects')) as { sobjects: { name: string }[] };
  const names = global.sobjects.map((s) => s.name);
  const batches: string[][] = [];
  for (let i = 0; i < names.length; i += BATCH) batches.push(names.slice(i, i + BATCH));
  let done = 0;
  const failed: string[] = [];
  const described = await pool(batches, concurrency, async (batch) => {
    const res = (await rest('/composite/batch', {
      batchRequests: batch.map((n) => ({ method: 'GET', url: `v${apiVersion}/sobjects/${n}/describe` })),
    })) as { results: { statusCode: number; result: Describe | { message: string }[] }[] };
    done += batch.length;
    options.progress?.({ step: 'objects', done, total: names.length });
    return res.results.flatMap((r, i) => {
      if (r.statusCode === 200) return [fromDescribe(r.result as Describe)];
      failed.push(`${batch[i]}: ${(r.result as { message: string }[])[0]?.message ?? r.statusCode}`);
      return [];
    });
  });
  const particles = await particlesOf(
    described.flat().map((o) => o.name),
    rest,
    (items, task) => pool(items, concurrency, task),
    failed,
    (d, total) => options.progress?.({ step: 'fields', done: d, total }),
  );
  const withSettings = await withBlankSettings(
    described.flat().map((o) => withParticles(o, particles.get(o.name.toLowerCase()))),
    apiVersion,
    rest,
    (items, task) => pool(items, concurrency, task),
    failed,
    (path) => queryAll(path, rest),
  );
  const objects = await withRollups(withSettings, apiVersion, rest, (items, task) => pool(items, concurrency, task), failed, (path) => queryAll(path, rest));

  let settingsFiles: SettingsFiles = {};
  try {
    settingsFiles = (await options.settingsFiles?.()) ?? {};
  } catch (err) {
    failed.push(`org settings: ${(err as Error).message}`);
  }
  const settings = orgSettingsOf(objects, settingsFiles);

  const types = objects.filter((o) => o.name.endsWith('__mdt') && o.queryable);
  let mdtDone = 0;
  const records = await pool(types, concurrency, async (type) => {
    let rows: CustomMetadataRecord[] = [];
    try {
      rows = await customMetadataRecords(type, rest);
    } catch (err) {
      failed.push(`records of ${type.name}: ${(err as Error).message}`);
    }
    options.progress?.({ step: 'customMetadata', done: ++mdtDone, total: types.length });
    return [type.name, rows] as const;
  });

  const setup = SETUP_OBJECTS.flatMap((n) => objects.filter((o) => o.name === n && o.queryable));
  let runningUser: string | undefined;
  try {
    runningUser = ((await rest('/chatter/users/me')) as { id: string }).id;
  } catch (err) {
    failed.push(`records of PermissionSetAssignment: the building user is unknown (${(err as Error).message})`);
  }
  let setupDone = 0;
  const setupRows = await pool(setup, concurrency, async (type) => {
    let rows: CustomMetadataRecord[] | undefined;
    try {
      const filter = SETUP_FILTERS[type.name];
      if (filter?.includes('$USER') && !runningUser) throw new Error('the building user is unknown');
      rows = await recordsOf(type, rest, filter?.replace('$USER', runningUser ?? ''));
    } catch (err) {
      failed.push(`records of ${type.name}: ${(err as Error).message}`);
    }
    options.progress?.({ step: 'records', done: ++setupDone, total: setup.length });
    return rows ? ([type.name, rows] as const) : undefined;
  });

  let apexTypes: ApexTypeNames | undefined;
  try {
    apexTypes = await apexTypeNames(rest);
  } catch (err) {
    failed.push(`Apex type names: ${(err as Error).message}`);
  }
  return {
    from: { org, apiVersion },
    orgDomain: options.instanceUrl ? new URL(options.instanceUrl).host : undefined,
    complete: !failed.some((f) => !/^(records of |Apex type names: |fields of |formula settings: |roll-ups: |org settings: )/.test(f)),
    objects,
    customMetadata: new Map(records.filter(([, rows]) => rows.length)),
    apexTypes,
    records: new Map(setupRows.filter((r) => r !== undefined)),
    runningUser,
    settings,
    skipped: failed,
  };
}

function valueFields(type: SObjectSchema): string[] {
  return type.fields.filter((f) => f.type !== 'address' && f.type !== 'location').map((f) => f.name);
}

const NON_QUERYABLE = new Set(['manageablestate', 'masterlabelnorm']);

async function customMetadataRecords(type: SObjectSchema, rest: Rest): Promise<CustomMetadataRecord[]> {
  let columns = valueFields(type);
  for (let retries = NON_QUERYABLE.size; ; retries--) {
    const soql = `SELECT ${columns.join(', ')} FROM ${type.name} ORDER BY DeveloperName`;
    try {
      return (await queryAll(`/query?q=${encodeURIComponent(soql)}`, rest)) as CustomMetadataRecord[];
    } catch (err) {
      const bad = /No such column '([^']+)'/.exec((err as Error).message)?.[1];
      if (!bad || retries <= 0 || !NON_QUERYABLE.has(bad.toLowerCase()) || !columns.some((c) => c.toLowerCase() === bad.toLowerCase())) throw err;
      process.stderr.write(`schema: ${type.name}: leaving out ${bad}, which a query refuses\n`);
      columns = columns.filter((c) => c.toLowerCase() !== bad.toLowerCase());
    }
  }
}

async function recordsOf(type: SObjectSchema, rest: Rest, where?: string): Promise<CustomMetadataRecord[]> {
  const columns = type.fields.filter((f) => !f.hidden && f.type !== 'address' && f.type !== 'location').map((f) => f.name);
  const soql = `SELECT ${columns.join(', ')} FROM ${type.name}${where ? ` WHERE ${where}` : ''} ORDER BY Id`;
  return (await queryAll(`/query?q=${encodeURIComponent(soql)}`, rest)) as CustomMetadataRecord[];
}

async function queryAll(path: string, rest: Rest): Promise<Record<string, string | number | boolean | null>[]> {
  const rows: Record<string, string | number | boolean | null>[] = [];
  let page = (await rest(path)) as QueryPage;
  for (;;) {
    for (const { attributes: _, ...row } of page.records) rows.push(row);
    if (page.done || !page.nextRecordsUrl) break;
    page = (await rest(page.nextRecordsUrl.replace(/^\/services\/data\/v[\d.]+/, ''))) as QueryPage;
  }
  return rows;
}

async function apexTypeNames(rest: Rest): Promise<ApexTypeNames> {
  const completions = (await rest('/tooling/completions?type=apex')) as { publicDeclarations?: Record<string, Record<string, unknown>> };
  if (!completions.publicDeclarations) throw new Error('the completions list no publicDeclarations');
  const platform: Record<string, string[]> = {};
  for (const [ns, types] of Object.entries(completions.publicDeclarations).sort(([a], [b]) => a.localeCompare(b))) {
    platform[ns] = Object.keys(types).sort();
  }
  const soql = 'SELECT NamespacePrefix, Name FROM ApexClass';
  const rows = await queryAll(`/tooling/query?q=${encodeURIComponent(soql)}`, rest);
  const classes = rows.map((r) => (r.NamespacePrefix ? `${r.NamespacePrefix}.${r.Name}` : String(r.Name))).sort();
  return { platform, classes };
}

interface QueryPage {
  done: boolean;
  nextRecordsUrl?: string;
  records: ({ attributes: unknown } & Record<string, string | number | boolean | null>)[];
}
