// SOQL through a relationship that can point to several object types (What, Who, Owner; case soql/090): the candidate checks, the Type pseudo-field, and the parent as a `Name` record.

import {
  findField,
  newSObject,
  NotImplementedError,
  findRelationship,
  ref,
  relationshipType,
  setField,
  setParent,
  sobjectOf,
  string,
  type FieldDescribe,
  type Query,
  type QuerySelect,
  type SObjectState,
  type SObjectDescribe,
  type Value,
} from '@napex/apex-model';
import type { StoredRecord } from '../../records/index.ts';
import { storedFieldValue } from '../../formulas/index.ts';
import type { Asking } from '../querier.ts';

export const isPolymorphic = (lookup: FieldDescribe): boolean => relationshipType(lookup) === 'SObject';

const isType = (name: string) => name.toLowerCase() === 'type';

const TYPE_FIELD: FieldDescribe = { name: 'Type', type: 'string' };

function targetsHaveField(at: Asking, lookup: FieldDescribe, name: string): boolean {
  if (isType(name)) return true;
  return (lookup.referenceTo ?? []).some((t) => {
    const d = at.sobject(t);
    return !!d && !!findField(d, name);
  });
}

export function polymorphicValue(at: Asking, parent: StoredRecord | undefined, name: string): Value {
  if (!parent) return null;
  if (isType(name)) return string(parent.describe.name === 'Group' && parent.fields.get('type')?.value?.t === 'String' && parent.fields.get('type')?.value?.v === 'Queue' ? 'Queue' : parent.describe.name);
  const f = findField(parent.describe, name);
  return f ? storedFieldValue(at.formulas, parent, f) : null;
}

export function nameRecord(at: Asking, parent: StoredRecord, selected: readonly (readonly string[])[]): ReturnType<typeof newSObject> {
  const names = ['Id', ...selected.map((p) => p[0]!)];
  const fields: FieldDescribe[] = [];
  for (const n of names) {
    if (fields.some((f) => f.name.toLowerCase() === n.toLowerCase())) continue;
    const f = isType(n) ? TYPE_FIELD : findField(parent.describe, n);
    if (f) fields.push(f);
  }
  const describe: SObjectDescribe = { name: 'Name', fields };
  const obj = newSObject(describe);
  const s = sobjectOf(obj)!;
  s.queried = new Set();
  for (const f of fields) {
    s.queried.add(f.name.toLowerCase());
    const v = polymorphicValue(at, parent, f.name);
    if (v !== null) setField(s, f, v);
  }
  return obj;
}

type TypeOfSelect = Extract<QuerySelect, { kind: 'typeof' }>;

function typeOfParent(
  at: Asking,
  parent: StoredRecord,
  sel: TypeOfSelect,
  buildTyped: (d: SObjectDescribe, r: StoredRecord, paths: readonly (readonly string[])[]) => ReturnType<typeof newSObject>,
): ReturnType<typeof newSObject> | null {
  const when = sel.whens.find((w) => w.type.toLowerCase() === parent.describe.name.toLowerCase());
  const fields = when?.fields ?? sel.else;
  return fields ? buildTyped(parent.describe, parent, fields) : null;
}

function checkTypeOf(at: Asking, sel: TypeOfSelect, noColumn: (name: string, entity: string) => Error): void {
  for (const w of sel.whens) {
    const d = at.sobject(w.type);
    if (!d) continue;
    for (const p of w.fields) if (p.length === 1 && !findField(d, p[0]!)) throw noColumn(p[0]!, d.name);
  }
}

export const selectedPaths = (q: Query): (readonly string[])[] => q.select.flatMap((x) => (x.kind === 'field' ? [x.path] : []));

export function checkPolymorphicPath(at: Asking, d: SObjectDescribe, lookup: FieldDescribe, path: readonly string[], noColumn: (name: string, entity: string) => Error): void {
  if (path.length > 2) throw new NotImplementedError(`SOQL through ${d.name}.${path[0]} and further, a relationship to several object types`, at.loc);
  if (!targetsHaveField(at, lookup, path[1]!)) throw noColumn(path[1]!, 'Name');
}

export interface TypeOfSlot {
  lookup: FieldDescribe;
  sel: TypeOfSelect;
}

export function typeOfSlot(at: Asking, d: SObjectDescribe, sel: TypeOfSelect): TypeOfSlot {
  const lookup = sel.path.length === 1 ? findRelationship(d, sel.path[0]!) : undefined;
  if (!lookup || !isPolymorphic(lookup)) throw new NotImplementedError(`TYPEOF ${sel.path.join('.')}, which is not a relationship to several object types`, at.loc);
  return { lookup, sel };
}

export function checkTypeOfSelect(at: Asking, d: SObjectDescribe, sel: TypeOfSelect, noColumn: (name: string, entity: string) => Error): void {
  typeOfSlot(at, d, sel);
  checkTypeOf(at, sel, noColumn);
}

export function setTypeOfParents(
  at: Asking,
  s: SObjectState,
  slots: readonly TypeOfSlot[],
  parentOf: (lookup: FieldDescribe) => StoredRecord | undefined,
  build: (d: SObjectDescribe, r: StoredRecord, q: Query) => ReturnType<typeof newSObject>,
): void {
  for (const { lookup, sel } of slots) {
    s.queried!.add(lookup.relationshipName!.toLowerCase());
    const parent = parentOf(lookup);
    const typed = (pd: SObjectDescribe, pr: StoredRecord, fields: readonly (readonly string[])[]) =>
      build(pd, pr, { from: pd.name, select: fields.map((path) => ({ kind: 'field' as const, path: [...path] })), orderBy: [] });
    const found = parent ? typeOfParent(at, parent, sel, typed) : null;
    if (found || !parent) setParent(s, lookup, found ? ref(found) : null);
  }
}
