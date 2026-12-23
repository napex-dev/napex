// Save check: unique custom fields (docs/explanation/design/saves.md, case dml/139). A value another record of the object holds refuses the save and names that record; blanks never collide.

import type { FieldDescribe, Value } from '@napex/plugin-api';
import type { RowError } from './order-of-execution/index.ts';
import type { StoredFields } from './order-of-execution/stored-row.ts';
import type { SaveCheck } from './save-checks.ts';

/**
 * What two values of a unique field are compared by: text without regard to case unless the field is case sensitive
 * (`Dup-1` and `dup-1` collide), a number by its value. A blank has no key.
 */
function keyOf(f: FieldDescribe, v: Value): string | null {
  if (v === null) return null;
  switch (v.t) {
    case 'String':
      return v.v === '' ? null : f.caseSensitive ? v.v : v.v.toLowerCase();
    case 'Decimal':
      return String(v.v.toNumber());
    case 'Integer':
    case 'Long':
    case 'Double':
      return String(Number(v.v));
    default:
      return null;
  }
}

/** The object's records as a row finds them: the stored ones, as the rows of this attempt that passed the checks before it will store them (they are stored after the checks). */
function othersOf(at: SaveCheck): { id: string | null; mint?: () => string; fields: StoredFields }[] {
  const pending = at.pending ?? [];
  const replaced = new Map(pending.flatMap((p): [string, StoredFields][] => (p.replaces ? [[p.replaces, p.fields]] : [])));
  const stored = at.store.records.rowsOf(at.describe).map((o) => ({ id: o.id as string | null, fields: replaced.get(o.id) ?? o.fields }));
  return [...stored, ...pending.filter((p) => !p.replaces).map((p) => ({ id: null, mint: p.id, fields: p.fields }))];
}

/**
 * The first unique field whose value is taken, as the org reports it: by a stored record that is not deleted, or by a
 * row this DML call saved before this one. A scan of the object's records; an index follows if a project's tests need it.
 */
export function uniqueErrors(at: SaveCheck): RowError[] {
  for (const f of at.describe.fields) {
    // Standard fields the platform keeps unique itself (User.Username) are not modelled.
    if (!f.unique || !f.custom) continue;
    const name = f.name.toLowerCase();
    const key = keyOf(f, at.fields.get(name)?.value ?? null);
    if (key === null) continue;
    // A value the record already holds cannot newly collide: an update to its own value passes.
    if (at.prior && keyOf(f, at.prior.fields.get(name)?.value ?? null) === key) continue;
    for (const other of othersOf(at)) {
      if (at.id !== null && other.id === at.id) continue;
      if (keyOf(f, other.fields.get(name)?.value ?? null) !== key) continue;
      const id = other.id ?? other.mint!();
      // A value that a row this call has still to store gives up is free: two records may swap values in one call (case dml/147).
      const sets = at.later?.get(id)?.get(name);
      if (sets && keyOf(f, sets.value) !== key) {
        at.gaveUp?.add(id);
        continue;
      }
      return [{ code: 'DUPLICATE_VALUE', message: `duplicate value found: ${f.name} duplicates value on record with id: ${id}`, fields: [] }];
    }
  }
  return [];
}
