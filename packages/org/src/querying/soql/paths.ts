// What a path of a query names on an object, and the value a stored record has there (cases soql/008, 045).
import { NotImplementedError, dateFunctionOf, findField, findRelationship, relationshipType, type FieldDescribe, type QueryCondition, type SObjectDescribe, type Value } from '@napex/apex-model';
import { storedFieldValue } from '../../formulas/index.ts';
import type { Asking } from '../querier.ts';
import type { StoredRecord } from '../../records/index.ts';
import { idOrderKey, picklistKey } from '../ordering/order.ts';
import { parentRow } from '../views/computed-views.ts';
import { dateFunctionValue } from './date-function.ts';
import { notSupported } from './errors.ts';
import { isIdField } from './ids.ts';
import { isPolymorphic, polymorphicValue } from './polymorphic.ts';

export function describeOf(at: Asking, name: string): SObjectDescribe {
  const d = at.sobject(name);
  if (!d) throw notSupported(name);
  return d;
}

export function fieldAt(at: Asking, d: SObjectDescribe, path: readonly string[]): FieldDescribe | undefined {
  const [head, ...rest] = path;
  if (!rest.length) return findField(d, head!);
  const lookup = findRelationship(d, head!);
  return lookup && !isPolymorphic(lookup) ? fieldAt(at, describeOf(at, relationshipType(lookup)), rest) : undefined;
}

export function isIdPath(at: Asking, d: SObjectDescribe, path: readonly string[]): boolean {
  return path.at(-1)!.toLowerCase() === 'id' || isIdField(fieldAt(at, d, path));
}

export function orderKeyAt(at: Asking, d: SObjectDescribe, path: readonly string[], v: Value): Value {
  return isIdPath(at, d, path) ? idOrderKey(v) : picklistKey(d, path, v);
}

export function paths(c: QueryCondition | undefined): string[][] {
  if (!c) return [];
  if (c.kind === 'compare') return [c.path];
  if (c.kind === 'not') return paths(c.item);
  return c.items.flatMap(paths);
}

export function valueAt(at: Asking, d: SObjectDescribe, r: StoredRecord | undefined, path: readonly string[], allRows: boolean | undefined): Value {
  if (!r) return null;
  const date = dateFunctionOf(path);
  if (date) return dateFunctionValue(at, date.fn, valueAt(at, d, r, date.path, allRows));
  const [head, ...rest] = path;
  if (!rest.length) {
    const f = findField(d, head!);
    if (!f) throw new NotImplementedError(`SOQL on ${d.name}.${head}, which the schema does not list`, at.loc, 'project-data');
    return storedFieldValue(at.formulas, r, f);
  }
  const lookup = findRelationship(d, head!);
  if (!lookup) throw new NotImplementedError(`SOQL through ${d.name}.${head}, which the schema does not list as a relationship`, at.loc, 'project-data');
  const parent = parentRow(at, r, lookup, allRows);
  if (isPolymorphic(lookup)) return polymorphicValue(at, parent, rest[0]!);
  return parent ? valueAt(at, parent.describe, parent, rest, allRows) : null;
}

