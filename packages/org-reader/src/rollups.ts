// Roll-up summary fields' definitions from an org (docs/explanation/design/data.md). The describe says only `calculated: true` for a
// roll-up; the Tooling API's CustomField.Metadata has summaryForeignKey, summaryOperation, summarizedField
// and summaryFilterItems. Metadata is read one field at a time, so only roll-up candidates are fetched, in composite batches.

import { rollupOf, type FieldSchema, type SObjectSchema } from '@napex/mirror';
import type { Rollup } from '@napex/plugin-api';
import { BATCH, customFieldIds, type Pool } from './formulas.ts';
import type { Rest } from './org.ts';

/** The field types a roll-up has. */
const ROLLUP_TYPES = new Set(['double', 'currency', 'int', 'percent', 'date', 'datetime']);

/**
 * Each object with `rollup` set on the custom calculated fields without a formula whose metadata says they are roll-ups.
 * A field whose metadata cannot be read keeps none (it reads null); failures are added to `failed`.
 */
export async function withRollups(
  objects: SObjectSchema[],
  apiVersion: string,
  rest: Rest,
  pool: Pool,
  failed: string[],
  queryAll: (path: string) => Promise<Record<string, unknown>[]>,
): Promise<SObjectSchema[]> {
  const wanted = new Map<string, FieldSchema>();
  for (const o of objects) {
    // A change event copies its object's fields; its roll-ups are the object's.
    if (/ChangeEvent$/i.test(o.name)) continue;
    for (const f of o.fields) if (f.custom && f.calculated && !f.formula && ROLLUP_TYPES.has(f.type)) wanted.set(`${o.name}.${f.name}`.toLowerCase(), f);
  }
  if (!wanted.size) return objects;

  let ids: string[];
  try {
    ids = await customFieldIds(objects, wanted, queryAll);
  } catch (err) {
    failed.push(`roll-ups: ${(err as Error).message}`);
    return objects;
  }
  const batches: string[][] = [];
  for (let i = 0; i < ids.length; i += BATCH) batches.push(ids.slice(i, i + BATCH));
  const found = new Map<string, Rollup>();
  let batchFailed = false;
  type Meta = { summaryForeignKey?: string | null; summaryOperation?: string | null; summarizedField?: string | null; summaryFilterItems?: { field?: string | null; operation?: string | null; value?: string | null; valueField?: string | null }[] | null };
  await pool(batches, async (batch) => {
    try {
      const res = (await rest('/tooling/composite/batch', {
        batchRequests: batch.map((id) => ({ method: 'GET', url: `v${apiVersion}/tooling/sobjects/CustomField/${id}` })),
      })) as { results: { statusCode: number; result: { FullName?: string; Metadata?: Meta } }[] };
      for (const r of res.results) {
        if (r.statusCode !== 200 || !r.result.FullName || !r.result.Metadata) continue;
        const m = r.result.Metadata;
        const rollup = rollupOf({ foreignKey: m.summaryForeignKey, operation: m.summaryOperation, summarizedField: m.summarizedField, filters: m.summaryFilterItems ?? [] });
        if (rollup) found.set(r.result.FullName.toLowerCase(), rollup);
      }
    } catch (err) {
      if (!batchFailed) failed.push(`roll-ups: ${(err as Error).message}`);
      batchFailed = true;
    }
  });
  return objects.map((o) => {
    if (!o.fields.some((f) => found.has(`${o.name}.${f.name}`.toLowerCase()))) return o;
    return { ...o, fields: o.fields.map((f) => {
      const rollup = found.get(`${o.name}.${f.name}`.toLowerCase());
      return rollup ? { ...f, rollup } : f;
    }) };
  });
}
