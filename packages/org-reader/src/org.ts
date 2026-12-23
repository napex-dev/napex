// Builds a mirror from a connected org through the REST API. Only reads.

import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runSf, sfReason } from '@napex/sf';
import { fromDescribe, type Describe } from './describe.ts';
import { withBlankSettings } from './formulas.ts';
import { withRollups } from './rollups.ts';
import { particlesOf, withParticles } from './particles.ts';
import { orgSettingsOf, SETTINGS_TYPES, SETUP_FILTERS, SETUP_OBJECTS, type ApexTypeNames, type Mirror, type SObjectSchema, type SettingsFiles } from '@napex/mirror';
import type { CustomMetadataRecord } from '@napex/plugin-api';

/** GET a path under /services/data/vNN.N (or POST a JSON body) and return the parsed response. */
export type Rest = (path: string, body?: unknown) => Promise<unknown>;

/** The org's API version and a REST transport through the sf CLI, which keeps the org's credentials. */
export async function sfRest(targetOrg: string): Promise<{ apiVersion: string; instanceUrl?: string; rest: Rest }> {
  const env = { ...process.env, SF_SKIP_NEW_VERSION_CHECK: 'true', SF_DISABLE_TELEMETRY: 'true' };
  const display = await sf(['org', 'display', '--target-org', targetOrg, '--json'], env).catch((err: Error) => {
    throw new Error(`cannot reach ${targetOrg}: ${err.message}`);
  });
  const result = (JSON.parse(display) as { result?: { apiVersion?: string; instanceUrl?: string } }).result;
  const apiVersion = result?.apiVersion;
  if (!apiVersion) throw new Error(`cannot read the API version of ${targetOrg}`);
  const rest: Rest = async (path, body) => {
    const args = ['api', 'request', 'rest', `/services/data/v${apiVersion}${path}`, '--target-org', targetOrg];
    if (body !== undefined) args.push('--method', 'POST', '--body', JSON.stringify(body));
    const out = JSON.parse(await sf(args, env)) as unknown;
    const err = Array.isArray(out) ? (out[0] as { errorCode?: string; message?: string } | undefined) : undefined;
    if (err?.errorCode) throw new Error(`${path}: ${err.errorCode}: ${err.message}`);
    return out;
  };
  return { apiVersion, instanceUrl: result.instanceUrl, rest };
}

/** The org's Settings metadata files that carry org settings, retrieved with the sf CLI into a folder that is then removed (docs/explanation/design/saves.md). */
export function sfSettingsFiles(targetOrg: string): () => Promise<SettingsFiles> {
  return async () => {
    const env = { ...process.env, SF_SKIP_NEW_VERSION_CHECK: 'true', SF_DISABLE_TELEMETRY: 'true' };
    const dir = mkdtempSync(join(tmpdir(), 'napex-settings-'));
    try {
      writeFileSync(join(dir, 'sfdx-project.json'), JSON.stringify({ packageDirectories: [{ path: 'src', default: true }], sourceApiVersion: '60.0' }));
      mkdirSync(join(dir, 'src'));
      const args = ['project', 'retrieve', 'start', '--target-org', targetOrg, '--json', ...SETTINGS_TYPES.flatMap((t) => ['--metadata', `Settings:${t}`])];
      await runSf(args, { env, cwd: dir }).catch((err: Error) => {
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

async function sf(args: string[], env: NodeJS.ProcessEnv): Promise<string> {
  try {
    return (await runSf(args, { env })).stdout;
  } catch (err) {
    throw new Error(sfReason(err) ?? (err as Error).message.split('\n')[0]);
  }
}

export interface OrgProgress {
  (event: { step: 'objects' | 'fields' | 'customMetadata' | 'records'; done: number; total: number }): void;
}

/** Subrequests per composite batch: the API's limit. */
const BATCH = 25;

/** Runs tasks with at most `limit` in flight; results keep the input order. */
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

/**
 * Every SObject of the org with its fields, picklists, record types and child
 * relationships, every custom metadata record, and the names of its Apex
 * types (platform types and its own classes). What cannot be read is
 * left out and listed in `skipped`; a missing object makes the mirror
 * incomplete.
 */
export async function mirrorFromOrg(
  org: string,
  apiVersion: string,
  rest: Rest,
  options: { concurrency?: number; progress?: OrgProgress; instanceUrl?: string; settingsFiles?: () => Promise<SettingsFiles> } = {},
): Promise<Mirror & { skipped: string[] }> {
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
  // Fields the describe hides from the building user (docs/explanation/design/language.md). A failure leaves objects partial, not missing.
  const particles = await particlesOf(
    described.flat().map((o) => o.name),
    rest,
    (items, task) => pool(items, concurrency, task),
    failed,
    (d, total) => options.progress?.({ step: 'fields', done: d, total }),
  );
  // How formulas read blanks, which the describe does not say (docs/explanation/design/data.md).
  const withSettings = await withBlankSettings(
    described.flat().map((o) => withParticles(o, particles.get(o.name.toLowerCase()))),
    apiVersion,
    rest,
    (items, task) => pool(items, concurrency, task),
    failed,
    (path) => queryAll(path, rest),
  );
  // What each roll-up summary field computes, which the describe does not say (docs/explanation/design/data.md).
  const objects = await withRollups(withSettings, apiVersion, rest, (items, task) => pool(items, concurrency, task), failed, (path) => queryAll(path, rest));

  // The org's settings: the describe proves some; the rest come from the settings metadata, and stay unread when it cannot be read (docs/explanation/design/saves.md).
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

  // The setup objects a test sees without SeeAllData (docs/explanation/design/project.md).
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
      // Left out of `records` (not stored as empty): the org has rows we could not read, and `skipped` names it.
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
    // An object that could not be described is missing, so a name not in the mirror may still be an SObject.
    complete: !failed.some((f) => !/^(records of |Apex type names: |fields of |formula settings: |roll-ups: |org settings: )/.test(f)),
    objects,
    customMetadata: new Map(records.filter(([, rows]) => rows.length)),
    apexTypes,
    // An object with no rows is still recorded: the org has none, and a test sees none.
    records: new Map(setupRows.filter((r) => r !== undefined)),
    runningUser,
    settings,
    skipped: failed,
  };
}

/** Fields that hold a record's values; compound and relationship fields are left out. */
function valueFields(type: SObjectSchema): string[] {
  return type.fields.filter((f) => f.type !== 'address' && f.type !== 'location').map((f) => f.name);
}

/** Fields the describe lists on a custom metadata type that a query refuses ("No such column"). */
const NON_QUERYABLE = new Set(['manageablestate', 'masterlabelnorm']);

async function customMetadataRecords(type: SObjectSchema, rest: Rest): Promise<CustomMetadataRecord[]> {
  let columns = valueFields(type);
  // One retry per known non-queryable column at most.
  for (let retries = NON_QUERYABLE.size; ; retries--) {
    const soql = `SELECT ${columns.join(', ')} FROM ${type.name} ORDER BY DeveloperName`;
    try {
      return (await queryAll(`/query?q=${encodeURIComponent(soql)}`, rest)) as CustomMetadataRecord[];
    } catch (err) {
      const bad = /No such column '([^']+)'/.exec((err as Error).message)?.[1];
      if (!bad || retries <= 0 || !NON_QUERYABLE.has(bad.toLowerCase()) || !columns.some((c) => c.toLowerCase() === bad.toLowerCase())) throw err;
      process.stderr.write(`mirror: ${type.name}: leaving out ${bad}, which a query refuses\n`);
      columns = columns.filter((c) => c.toLowerCase() !== bad.toLowerCase());
    }
  }
}

/** Every record of an object: the fields a query can read, by Id. */
async function recordsOf(type: SObjectSchema, rest: Rest, where?: string): Promise<CustomMetadataRecord[]> {
  const columns = type.fields.filter((f) => !f.hidden && f.type !== 'address' && f.type !== 'location').map((f) => f.name);
  const soql = `SELECT ${columns.join(', ')} FROM ${type.name}${where ? ` WHERE ${where}` : ''} ORDER BY Id`;
  return (await queryAll(`/query?q=${encodeURIComponent(soql)}`, rest)) as CustomMetadataRecord[];
}

/** Every row of a query, across pages, without `attributes`. */
async function queryAll(path: string, rest: Rest): Promise<Record<string, string | number | boolean | null>[]> {
  const rows: Record<string, string | number | boolean | null>[] = [];
  let page = (await rest(path)) as QueryPage;
  for (;;) {
    for (const { attributes: _, ...row } of page.records) rows.push(row);
    if (page.done || !page.nextRecordsUrl) break;
    // nextRecordsUrl is absolute from /services: keep what follows the version.
    page = (await rest(page.nextRecordsUrl.replace(/^\/services\/data\/v[\d.]+/, ''))) as QueryPage;
  }
  return rows;
}

/**
 * The platform's Apex types by namespace, from the Tooling API's completions
 * (what the Developer Console offers), and the org's own Apex classes.
 */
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

/** Namespaces of the org's installed packages, managed or unlocked. */
export async function installedNamespaces(rest: Rest): Promise<{ namespace: string; managed: boolean; packages: string[] }[]> {
  const soql = 'SELECT SubscriberPackage.NamespacePrefix, SubscriberPackage.Name, SubscriberPackageVersion.Package2ContainerOptions FROM InstalledSubscriberPackage';
  const res = (await rest(`/tooling/query?q=${encodeURIComponent(soql)}`)) as {
    records: { SubscriberPackage: { NamespacePrefix: string | null; Name: string }; SubscriberPackageVersion: { Package2ContainerOptions: string | null } | null }[];
  };
  const byNs = new Map<string, { namespace: string; managed: boolean; packages: string[] }>();
  for (const r of res.records) {
    const ns = r.SubscriberPackage.NamespacePrefix;
    if (!ns) continue;
    const entry = byNs.get(ns) ?? { namespace: ns, managed: false, packages: [] };
    // First-generation managed packages report no container option.
    entry.managed ||= r.SubscriberPackageVersion?.Package2ContainerOptions !== 'Unlocked';
    entry.packages.push(r.SubscriberPackage.Name);
    byNs.set(ns, entry);
  }
  return [...byNs.values()].sort((a, b) => a.namespace.localeCompare(b.namespace));
}
