// Order of execution, upsert by a match field: which stored row each row's key names, and the rows the org refuses before saving (duplicate key, no key, an Id with another key).

import type { SaveHost } from '../save-host.ts';
import { NotImplementedError, findField, getField, type ApexObject, type FieldDescribe, type Value } from '@napex/apex-model';
import { sobject } from './rows.ts';
import type { RowResult } from './types.ts';

export interface Matched {
  ids: Map<number, string>;
  refused: Map<number, RowResult>;
}

function storedWith(host: SaveHost, object: string, f: FieldDescribe, value: Value): string[] {
  const same = (stored: Value): boolean => {
    if (stored === null || value === null) return false;
    if (stored.t === 'String' && value.t === 'String') return f.caseSensitive ? stored.v === value.v : stored.v.toLowerCase() === value.v.toLowerCase();
    return host.equals(stored, value);
  };
  const describe = host.sobject(object);
  if (!describe) return [];
  return host.run.store.records.rowsOf(describe).filter((r) => same(r.fields.get(f.name.toLowerCase())?.value ?? null)).map((r) => r.id);
}

export function matchRows(host: SaveHost, rows: readonly ApexObject[], batch: readonly number[], key: { sobject: string; field: string }, unfoundParents: ReadonlyMap<number, unknown> | undefined): Matched {
  const ids = new Map<number, string>();
  const refused = new Map<number, RowResult>();
  const refuse = (i: number, code: string, message: string, fields: string[], created: boolean) => void refused.set(i, { id: null, errors: [{ code, message, fields }], created });
  const keyOf = (r: ApexObject): Value => {
    const s = sobject(r);
    const f = findField(s.describe, key.field);
    return f && s.describe.name.toLowerCase() === key.sobject.toLowerCase() ? getField(s, f) : null;
  };
  const counts = new Map<string, number>();
  for (const i of batch) {
    const k = unfoundParents?.has(i) ? null : keyOf(rows[i]!);
    if (k !== null) counts.set(host.textOf(k).toLowerCase(), (counts.get(host.textOf(k).toLowerCase()) ?? 0) + 1);
  }
  batch.forEach((i) => {
    if (unfoundParents?.has(i)) return;
    const r = rows[i]!;
    const s = sobject(r);
    if (s.describe.name.toLowerCase() !== key.sobject.toLowerCase()) return;
    const f = findField(s.describe, key.field);
    if (!f) throw new NotImplementedError(`Database.upsert on ${key.sobject}.${key.field}, which the schema does not list`, host.loc, 'project-data');
    if (f.name.toLowerCase() === 'id') return;
    if (!f.externalId && !f.idLookup) throw new NotImplementedError(`Database.upsert matching on ${key.sobject}.${f.name}, which is no external Id`, host.loc);
    const k = f.autoNumber ? null : keyOf(r);
    const idValue = getField(s, findField(s.describe, 'Id')!);
    const id = idValue?.t === 'String' ? idValue.v : null;
    if (k === null) return refuse(i, 'MISSING_ARGUMENT', `${f.name} not specified`, [], false);
    if (counts.get(host.textOf(k).toLowerCase())! > 1) return refuse(i, 'DUPLICATE_VALUE', `Duplicate external id specified: ${host.textOf(k)}`, [f.name], false);
    const found = storedWith(host, key.sobject, f, k);
    if (found.length > 1) throw new NotImplementedError('Database.upsert with a key that several stored rows have', host.loc);
    if (id !== null) {
      if (found[0] !== id) {
        if (found.length) throw new NotImplementedError('Database.upsert of a record whose Id and external Id name different rows', host.loc);
        refuse(i, 'INVALID_FIELD_FOR_INSERT_UPDATE', 'cannot specify Id in an insert call', ['Id'], true);
      }
      return;
    }
    if (found.length) ids.set(i, found[0]!);
  });
  return { ids, refused };
}
