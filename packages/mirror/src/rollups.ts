// Roll-up summary fields' definitions (docs/explanation/design/data.md), from the parts a Metadata API definition or a source file gives, and the shape the describe gives the field.

import type { Rollup, RollupFilter } from '@napex/plugin-api';
import type { SObjectSchema } from './format.ts';

const OPERATIONS = new Set(['count', 'sum', 'min', 'max']);

/** The parts of a definition as the Metadata API and source file give them (`Child__c.Field__c`). */
export interface RollupParts {
  foreignKey?: string | null;
  operation?: string | null;
  summarizedField?: string | null;
  filters?: { field?: string | null; operation?: string | null; value?: string | null; valueField?: string | null }[];
}

const fieldOf = (qualified: string) => qualified.slice(qualified.indexOf('.') + 1);

/** The definition, or none if the parts are not a roll-up's. */
export function rollupOf(p: RollupParts): Rollup | undefined {
  const op = p.operation?.toLowerCase();
  if (!p.foreignKey || !op || !OPERATIONS.has(op) || !p.foreignKey.includes('.')) return undefined;
  const filters = (p.filters ?? []).flatMap((f): RollupFilter[] => (f.field && f.operation ? [{ field: fieldOf(f.field), operation: f.operation, ...(f.value ? { value: f.value } : {}), ...(f.valueField ? { valueField: fieldOf(f.valueField) } : {}) }] : []));
  return {
    op: op as Rollup['op'],
    child: p.foreignKey.slice(0, p.foreignKey.indexOf('.')),
    field: fieldOf(p.foreignKey),
    ...(p.summarizedField ? { summarized: fieldOf(p.summarizedField) } : {}),
    ...(filters.length ? { filters } : {}),
  };
}

/** The standard fields the platform keeps as a roll-up, which their describe says only is calculated (case dml/502). */
const PLATFORM_ROLLUPS: Record<string, Rollup> = {
  'DuplicateRecordSet.RecordCount': { op: 'count', child: 'DuplicateRecordItem', field: 'DuplicateRecordSetId', groupable: true },
};

export function withPlatformRollups(objects: SObjectSchema[]): SObjectSchema[] {
  return objects.map((o) => {
    if (!o.fields.some((f) => PLATFORM_ROLLUPS[`${o.name}.${f.name}`])) return o;
    return { ...o, fields: o.fields.map((f) => (PLATFORM_ROLLUPS[`${o.name}.${f.name}`] ? { ...f, rollup: PLATFORM_ROLLUPS[`${o.name}.${f.name}`] } : f)) };
  });
}

/**
 * A roll-up field's type and size as the describe has them, which its source file leaves out: a count and a sum are 18 digits (a sum with the scale of the
 * field it folds), a minimum and a maximum are the folded field's own type. Objects not in `objects` (the child is in another folder) keep what source says.
 */
export function withRollupShapes(objects: SObjectSchema[]): void {
  const byName = new Map(objects.map((o) => [o.name.toLowerCase(), o]));
  // A roll-up may fold another roll-up: settle the folded ones first by passing until nothing is left to change.
  for (let pass = 0; pass < 3; pass++) for (const o of objects) {
    for (const f of o.fields) {
      if (!f.rollup) continue;
      const folded = f.rollup.summarized ? byName.get(f.rollup.child.toLowerCase())?.fields.find((x) => x.name === f.rollup!.summarized) : undefined;
      if (f.rollup.op === 'count') Object.assign(f, { precision: 18, scale: 0 });
      else if (folded && (f.rollup.op === 'sum' || f.rollup.op === 'min' || f.rollup.op === 'max')) {
        const same = f.rollup.op !== 'sum' || folded.type === 'currency';
        f.type = same ? folded.type : 'double';
        if (f.type === 'date' || f.type === 'datetime') {
          delete f.precision;
          delete f.scale;
        } else Object.assign(f, { precision: 18, scale: folded.scale ?? 0 });
      }
    }
  }
}
