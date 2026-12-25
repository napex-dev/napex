// Save check: unique fields (docs/explanation/design/saves.md, cases dml/139, 556). A value another record of the object holds refuses the save; blanks never collide.

import type { RowError } from '../order-of-execution/types.ts';
import type { StoredFields } from '../../records/index.ts';
import type { SaveCheck } from './checked.ts';
import { indexEntry, uniqueFieldsOf, type UniqueField } from '../../records/index.ts';

interface Holder {
  id: string | null;
  mint?: () => string;
  fields: StoredFields;
}

function holdersOf(at: SaveCheck, field: UniqueField, key: string): Holder[] {
  const out: Holder[] = [];
  for (const o of at.org.records.holdersOf(indexEntry(at.describe.name, field.name, key))) {
    const fields = at.pending?.replacement(o.id) ?? o.fields;
    if (field.keyOf(fields) === key) out.push({ id: o.id, fields });
  }
  for (const p of at.pending?.holding(field, key) ?? []) {
    if (!p.replaces) out.push({ id: null, mint: p.id, fields: p.fields });
    else if (!out.some((o) => o.id === p.replaces)) out.push({ id: p.replaces, fields: p.fields });
  }
  return out;
}

export function uniqueErrors(at: SaveCheck): RowError[] {
  for (const field of uniqueFieldsOf(at.describe)) {
    const key = field.keyOf(at.fields);
    if (key === null) continue;
    if (at.prior && field.keyOf(at.prior.fields) === key) continue;
    for (const other of holdersOf(at, field, key)) {
      if (at.id !== null && other.id === at.id) continue;
      const id = () => other.id ?? other.mint!();
      const sets = at.later && at.later.get(id())?.get(field.name);
      if (sets && field.keyOf(new Map(other.fields).set(field.name, sets)) !== key) {
        at.gaveUp?.add(id());
        continue;
      }
      const refused = field.refusal(id);
      return [at.org.runningTest() && refused.code === 'DUPLICATE_VALUE' ? { ...refused, message: 'duplicate value found: <unknown> duplicates value on record with id: <unknown>' } : refused];
    }
  }
  return [];
}
