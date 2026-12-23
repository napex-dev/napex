// Order of execution, upsert by a match field: which stored row each row's key names, and the rows the org refuses before saving (duplicate key, no key, an Id with another key).

import { NotImplementedError, findField, getField, type ApexObject, type FieldDescribe, type NativeContext, type Value } from '@napex/plugin-api';
import { orgStore } from '../org-store.ts';
import { sobject } from './rows.ts';
import type { RowResult } from './types.ts';

/** What the match field found: the Id of the stored row for each row that names one, and the results of the rows the org refuses. */
export interface Matched {
  ids: Map<number, string>;
  refused: Map<number, RowResult>;
}

/** The stored rows of the object whose value for the field is `value`. Strings match without regard to case unless the field is case sensitive. */
function storedWith(ctx: NativeContext, object: string, f: FieldDescribe, value: Value): string[] {
  const same = (stored: Value): boolean => {
    if (stored === null || value === null) return false;
    if (stored.t === 'String' && value.t === 'String') return f.caseSensitive ? stored.v === value.v : stored.v.toLowerCase() === value.v.toLowerCase();
    return ctx.equals(stored, value);
  };
  const describe = ctx.sobject(object);
  if (!describe) return [];
  return orgStore(ctx).records.rowsOf(describe).filter((r) => same(r.fields.get(f.name.toLowerCase())?.value ?? null)).map((r) => r.id);
}

/**
 * Matches each row without an Id to the stored row its key names, so that the save updates that row; a row with no match is
 * inserted. A row of another object than the key's is not matched. Nothing is written to the caller's records here. The
 * refusals are the org's (cases dml/132): a key twice in the list, no key and no Id, and an Id with a key that matches no row.
 */
export function matchRows(ctx: NativeContext, rows: ApexObject[], key: { sobject: string; field: string }): Matched {
  const ids = new Map<number, string>();
  const refused = new Map<number, RowResult>();
  const refuse = (i: number, code: string, message: string, fields: string[], created: boolean) => void refused.set(i, { id: null, errors: [{ code, message, fields }], created });
  const keyOf = (r: ApexObject): Value => {
    const s = sobject(r);
    const f = findField(s.describe, key.field);
    return f && s.describe.name.toLowerCase() === key.sobject.toLowerCase() ? getField(s, f) : null;
  };
  const counts = new Map<string, number>();
  for (const r of rows) {
    const k = keyOf(r);
    if (k !== null) counts.set(ctx.toString(k).toLowerCase(), (counts.get(ctx.toString(k).toLowerCase()) ?? 0) + 1);
  }
  rows.forEach((r, i) => {
    const s = sobject(r);
    if (s.describe.name.toLowerCase() !== key.sobject.toLowerCase()) return;
    const f = findField(s.describe, key.field);
    if (!f) throw new NotImplementedError(`Database.upsert on ${key.sobject}.${key.field}, which the schema does not list`, ctx.loc);
    if (f.name.toLowerCase() === 'id') return;
    if (!f.externalId && !f.idLookup) throw new NotImplementedError(`Database.upsert matching on ${key.sobject}.${f.name}, which is no external Id`, ctx.loc);
    // An auto number key is never found on the record, whether or not it holds a value (case dml/377).
    const k = f.autoNumber ? null : keyOf(r);
    const idValue = getField(s, findField(s.describe, 'Id')!);
    const id = idValue?.t === 'String' ? idValue.v : null;
    // A row without a key is refused, whether or not it has an Id: the Id does not match (case dml/308).
    if (k === null) return refuse(i, 'MISSING_ARGUMENT', `${f.name} not specified`, [], false);
    if (counts.get(ctx.toString(k).toLowerCase())! > 1) return refuse(i, 'DUPLICATE_VALUE', `Duplicate external id specified: ${ctx.toString(k)}`, [f.name], false);
    const found = storedWith(ctx, key.sobject, f, k);
    if (found.length > 1) throw new NotImplementedError('Database.upsert with a key that several stored rows have', ctx.loc);
    if (id !== null) {
      // The key names another row, or none: the org takes the row for an insert, which an Id spoils.
      if (found[0] !== id) {
        if (found.length) throw new NotImplementedError('Database.upsert of a record whose Id and external Id name different rows', ctx.loc);
        refuse(i, 'INVALID_FIELD_FOR_INSERT_UPDATE', 'cannot specify Id in an insert call', ['Id'], true);
      }
      return;
    }
    if (found.length) ids.set(i, found[0]!);
  });
  return { ids, refused };
}
