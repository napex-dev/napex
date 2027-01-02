// What a path of a query names on an object, and the value a stored record has there (cases soql/008, 045).
import { NotImplementedError, dateFunctionOf, findField, findRelationship, relationshipType, type FieldDescribe, type QueryCondition, type SObjectDescribe, type Value } from '@napex/apex-model';
import { refuseUnrecordedName, storedFieldValue } from '../../formulas/index.ts';
import type { Asking } from '../querier.ts';
import type { StoredRecord } from '../../records/index.ts';
import { idOrderKey, picklistKey } from '../ordering/order.ts';
import { parentRow } from '../views/computed-views.ts';
import { dateFunctionValue } from './date-function.ts';
import { notSupported } from './errors.ts';
import { isIdField } from './ids.ts';
import { isPolymorphic, polymorphicField, polymorphicValue } from './polymorphic.ts';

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

export function objectAt(at: Asking, d: SObjectDescribe, path: readonly string[]): SObjectDescribe {
  return path.length < 2 ? d : objectAt(at, describeOf(at, relationshipType(findRelationship(d, path[0]!)!)), path.slice(1));
}

export function columnFieldAt(at: Asking, d: SObjectDescribe, path: readonly string[]): FieldDescribe | undefined {
  const lookup = path.length === 2 ? findRelationship(d, path[0]!) : undefined;
  return lookup && isPolymorphic(lookup) ? polymorphicField(at, lookup, path[1]!) : fieldAt(at, d, path);
}

export function isIdPath(at: Asking, d: SObjectDescribe, path: readonly string[]): boolean {
  return path.at(-1)!.toLowerCase() === 'id' || isIdField(fieldAt(at, d, path));
}

export function orderKeyAt(at: Asking, d: SObjectDescribe, path: readonly string[], v: Value): Value {
  if (isIdPath(at, d, path)) return idOrderKey(v);
  const lookup = path.length > 1 ? findRelationship(d, path[0]!) : undefined;
  return lookup && !isPolymorphic(lookup) ? orderKeyAt(at, describeOf(at, relationshipType(lookup)), path.slice(1), v) : picklistKey(d, path, v);
}

export function paths(c: QueryCondition | undefined): string[][] {
  if (!c) return [];
  if (c.kind === 'compare') return [c.path];
  if (c.kind === 'not') return paths(c.item);
  return c.items.flatMap(paths);
}

export function valueWithoutParent(at: Asking, d: SObjectDescribe, path: readonly string[]): Value {
  if (dateFunctionOf(path)) return null;
  const lookup = findRelationship(objectAt(at, d, path.slice(0, -1)), path.at(-2)!);
  return lookup && isPolymorphic(lookup) ? polymorphicValue(at, undefined, path.at(-1)!) : null;
}

export function valueAt(at: Asking, d: SObjectDescribe, r: StoredRecord | undefined, path: readonly string[], allRows: boolean | undefined, use?: 'filtering on' | 'grouping by'): Value {
  if (!r) return null;
  const date = dateFunctionOf(path);
  if (date) return dateFunctionValue(at, date, valueAt(at, d, r, date.path, allRows, use));
  const [head, ...rest] = path;
  if (!rest.length) {
    const f = findField(d, head!);
    if (!f) throw new NotImplementedError(`SOQL on ${d.name}.${head}, which the schema does not list`, at.loc, 'project-data');
    if (use) refuseUnrecordedName(at.formulas, r, f, use);
    return storedFieldValue(at.formulas, r, f);
  }
  const lookup = findRelationship(d, head!);
  if (!lookup) throw new NotImplementedError(`SOQL through ${d.name}.${head}, which the schema does not list as a relationship`, at.loc, 'project-data');
  const parent = parentRow(at, r, lookup, allRows);
  if (isPolymorphic(lookup)) {
    const named = use && parent && findField(parent.describe, rest[0]!);
    if (named) refuseUnrecordedName(at.formulas, parent, named, use);
    return polymorphicValue(at, parent, rest[0]!);
  }
  return parent ? valueAt(at, parent.describe, parent, rest, allRows, use) : null;
}

