// List.sort() of SObjects: the org's default order, by type, Name, standard fields and then custom fields, each set in alphabetical order (cases collections/042, 142).

import { NotImplementedError, temporalOf, type SObjectState, type Value } from '@napex/plugin-api';
import { number } from './soql-values.ts';

/** Where a field comes in the comparison: Name, then the standard fields, then the custom ones. */
const rank = (field: string): number => (field === 'name' ? 0 : /__[a-z]+$/.test(field) ? 2 : 1);

/** The Id is not compared (case collections/142). */
export function compareSObjects(a: SObjectState, b: SObjectState): number {
  const ta = a.describe.name.toLowerCase();
  const tb = b.describe.name.toLowerCase();
  if (ta !== tb) return ta < tb ? -1 : 1;
  const names = [...new Set([...a.fields.keys(), ...b.fields.keys()])]
    .filter((n) => n !== 'id')
    .sort((x, y) => rank(x) - rank(y) || (x < y ? -1 : x > y ? 1 : 0));
  for (const n of names) {
    const c = compareFieldValues(a.fields.get(n)?.value ?? null, b.fields.get(n)?.value ?? null);
    if (c !== 0) return c;
  }
  return 0;
}

/** A field not set and a null one come first, then false before true, numbers and times by amount, text by its characters' codes, whatever a picklist lists. */
function compareFieldValues(a: Value, b: Value): number {
  if (a === null || b === null) return a === b ? 0 : a === null ? -1 : 1;
  const x = sortKey(a);
  const y = sortKey(b);
  if (typeof x !== typeof y) throw new NotImplementedError(`List.sort() of SObjects holding a ${a.t} and a ${b.t} in one field`);
  return x < y ? -1 : x > y ? 1 : 0;
}

function sortKey(v: Exclude<Value, null>): string | number | boolean {
  if (v.t === 'String' || v.t === 'Boolean') return v.v;
  const key = temporalOf(v)?.key ?? number(v);
  if (key === undefined) throw new NotImplementedError(`List.sort() of SObjects by ${v.t} fields`);
  return key;
}
