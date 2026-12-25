// How each custom formula field reads blank numbers, which the describe does not say: read from the Tooling API's CustomField metadata.
import type { FieldSchema, SObjectSchema } from '@napex/schema';
import type { Rest } from './rest.ts';

const ACTIVITY_OBJECTS = ['Task', 'Event', 'OpenActivity', 'ActivityHistory'];

export const BATCH = 25;

interface Row {
  Id: string;
  DeveloperName: string;
  NamespacePrefix: string | null;
  TableEnumOrId: string;
}

export type Pool = <T, R>(items: T[], task: (item: T) => Promise<R>) => Promise<R[]>;

export async function withBlankSettings(
  objects: SObjectSchema[],
  apiVersion: string,
  rest: Rest,
  pool: Pool,
  failed: string[],
  queryAll: (path: string) => Promise<Record<string, unknown>[]>,
): Promise<SObjectSchema[]> {
  const wanted = new Map<string, FieldSchema>();
  const names = new Map<string, string>();
  for (const o of objects) {
    for (const f of o.fields) {
      if (!f.formula || !f.custom) continue;
      wanted.set(`${o.name}.${f.name}`.toLowerCase(), f);
      names.set(`${o.name}.${f.name}`.toLowerCase(), `${o.name}.${f.name}`);
    }
  }
  if (!wanted.size) return objects;

  let ids: string[];
  try {
    ids = await customFieldIds(objects, wanted, queryAll);
  } catch (err) {
    failed.push(`formula settings: ${(err as Error).message}`);
    return objects;
  }
  const batches: string[][] = [];
  for (let i = 0; i < ids.length; i += BATCH) batches.push(ids.slice(i, i + BATCH));
  const settings = new Map<string, FieldSchema['formulaTreatBlanksAs']>();
  let batchFailed = false;
  await pool(batches, async (batch) => {
    try {
      const res = (await rest('/tooling/composite/batch', {
        batchRequests: batch.map((id) => ({ method: 'GET', url: `v${apiVersion}/tooling/sobjects/CustomField/${id}` })),
      })) as { results: { statusCode: number; result: { FullName?: string; Metadata?: { formulaTreatBlanksAs?: string | null } } }[] };
      for (const r of res.results) {
        if (r.statusCode !== 200 || !r.result.FullName) continue;
        const setting = r.result.Metadata?.formulaTreatBlanksAs === 'BlankAsZero' ? 'BlankAsZero' : 'BlankAsBlank';
        const fullName = r.result.FullName.toLowerCase();
        if (fullName.startsWith('activity.')) {
          for (const o of ACTIVITY_OBJECTS) settings.set(`${o}.${fullName.slice('activity.'.length)}`.toLowerCase(), setting);
        } else {
          settings.set(fullName, setting);
        }
      }
    } catch (err) {
      if (!batchFailed) failed.push(`formula settings: ${(err as Error).message}`);
      batchFailed = true;
    }
  });
  const unknown = [...wanted.keys()].filter((k) => !settings.has(k));
  if (unknown.length) failed.push(`formula settings: unknown for ${unknown.length} field(s), read as BlankAsBlank: ${unknown.map((k) => names.get(k)).join(', ')}`);
  return objects.map((o) => {
    if (!o.fields.some((f) => settings.has(`${o.name}.${f.name}`.toLowerCase()))) return o;
    return {
      ...o,
      fields: o.fields.map((f) => {
        const setting = settings.get(`${o.name}.${f.name}`.toLowerCase());
        return setting ? { ...f, formulaTreatBlanksAs: setting } : f;
      }),
    };
  });
}

export async function customFieldIds(objects: SObjectSchema[], wanted: Map<string, FieldSchema>, queryAll: (path: string) => Promise<Record<string, unknown>[]>): Promise<string[]> {
  const tooling = (soql: string) => queryAll(`/tooling/query?q=${encodeURIComponent(soql)}`);
  const holders = new Set([...wanted.keys()].map((k) => k.slice(0, k.indexOf('.'))));
  const byStem = new Map<string, string[]>();
  for (const o of objects) {
    if (!holders.has(o.name.toLowerCase()) || !/__[a-z]+$/i.test(o.name)) continue;
    const stem = o.name.replace(/__[a-z]+$/i, '').toLowerCase();
    byStem.set(stem, [...(byStem.get(stem) ?? []), o.name]);
  }
  const tables = new Map<string, string[]>();
  for (const name of holders) if (!/__[a-z]+$/i.test(name)) tables.set(name, [name]);
  const activityHolders = ACTIVITY_OBJECTS.filter((o) => holders.has(o.toLowerCase()));
  if (activityHolders.length) tables.set('activity', activityHolders);
  if (byStem.size) {
    for (const r of await tooling('SELECT Id, DeveloperName, NamespacePrefix FROM CustomObject')) {
      const stem = `${r.NamespacePrefix ? `${String(r.NamespacePrefix)}__` : ''}${String(r.DeveloperName)}`.toLowerCase();
      const candidates = byStem.get(stem);
      if (candidates) tables.set(String(r.Id), candidates);
    }
  }
  const ids: string[] = [];
  const keys = [...tables.keys()];
  for (let i = 0; i < keys.length; i += 100) {
    const list = keys.slice(i, i + 100).map((k) => `'${k}'`).join(', ');
    for (const r of (await tooling(`SELECT Id, DeveloperName, NamespacePrefix, TableEnumOrId FROM CustomField WHERE TableEnumOrId IN (${list})`)) as unknown as Row[]) {
      const field = `${r.NamespacePrefix ? `${r.NamespacePrefix}__` : ''}${r.DeveloperName}__c`;
      const candidates = tables.get(r.TableEnumOrId) ?? tables.get(r.TableEnumOrId.toLowerCase()) ?? [];
      if (candidates.some((o) => wanted.has(`${o}.${field}`.toLowerCase()))) ids.push(r.Id);
    }
  }
  return ids;
}
