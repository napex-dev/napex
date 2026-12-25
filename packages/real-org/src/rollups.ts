// Roll-up summary definitions from an org, which the describe does not give: read from the Tooling API's CustomField metadata.
import { rollupOf, type FieldSchema, type SObjectSchema } from '@napex/schema';
import type { Rollup } from '@napex/apex-model';
import { BATCH, customFieldIds, type Pool } from './formulas.ts';
import type { Rest } from './rest.ts';

const ROLLUP_TYPES = new Set(['double', 'currency', 'int', 'percent', 'date', 'datetime']);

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
