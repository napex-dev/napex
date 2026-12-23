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
  type NativeContext,
  type Query,
  type QuerySelect,
  type SObjectState,
  type SObjectDescribe,
  type Value,
} from '@napex/plugin-api';
import type { StoredRecord } from './org-store.ts';
import { storedFieldValue } from './formula.ts';

/** A lookup with several targets: the org types its parent `Name`, whatever record it points to. */
export const isPolymorphic = (lookup: FieldDescribe): boolean => relationshipType(lookup) === 'SObject';

const isType = (name: string) => name.toLowerCase() === 'type';

const TYPE_FIELD: FieldDescribe = { name: 'Type', type: 'string' };

/** Whether a field of the parent is valid in a query: `Type`, or a field of at least one target the mirror describes. */
export function targetsHaveField(ctx: NativeContext, lookup: FieldDescribe, name: string): boolean {
  if (isType(name)) return true;
  return (lookup.referenceTo ?? []).some((t) => {
    const d = described(ctx, t);
    return !!d && !!findField(d, name);
  });
}

/** A target's describe, or undefined for one the mirror lists but holds no file for (most of What's 94 targets). */
function described(ctx: NativeContext, name: string): SObjectDescribe | undefined {
  try {
    return ctx.sobject(name);
  } catch {
    return undefined;
  }
}

/** A parent field's value: `Type` is the record's object name, `Queue` for a queue (case workflow/012); a field its object lacks is null. */
export function polymorphicValue(ctx: NativeContext, parent: StoredRecord | undefined, name: string): Value {
  if (!parent) return null;
  if (isType(name)) return string(parent.describe.name === 'Group' && parent.fields.get('type')?.value?.t === 'String' && parent.fields.get('type')?.value?.v === 'Queue' ? 'Queue' : parent.describe.name);
  const f = findField(parent.describe, name);
  return f ? storedFieldValue(ctx, parent, f) : null;
}

/** The parent as a `Name` record holding the selected fields, its Id first. */
export function nameRecord(ctx: NativeContext, parent: StoredRecord, selected: readonly (readonly string[])[]): ReturnType<typeof newSObject> {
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
    const v = polymorphicValue(ctx, parent, f.name);
    if (v !== null) setField(s, f, v);
  }
  return obj;
}

type TypeOfSelect = Extract<QuerySelect, { kind: 'typeof' }>;

/**
 * TYPEOF: the parent as the object it is, with the fields of the WHEN of its type.
 * An unmatched parent uses ELSE (soql/137). Without ELSE the Name fallback is unverified.
 */
export function typeOfParent(
  ctx: NativeContext,
  parent: StoredRecord,
  sel: TypeOfSelect,
  buildTyped: (d: SObjectDescribe, r: StoredRecord, paths: readonly (readonly string[])[]) => ReturnType<typeof newSObject>,
): ReturnType<typeof newSObject> {
  const when = sel.whens.find((w) => w.type.toLowerCase() === parent.describe.name.toLowerCase());
  const fields = when?.fields ?? sel.else;
  return fields ? buildTyped(parent.describe, parent, fields) : nameRecord(ctx, parent, []);
}

/** The org checks the fields of each WHEN against that WHEN's object. */
export function checkTypeOf(ctx: NativeContext, sel: TypeOfSelect, noColumn: (name: string, entity: string) => Error): void {
  for (const w of sel.whens) {
    const d = ctx.sobject(w.type);
    if (!d) continue;
    for (const p of w.fields) if (p.length === 1 && !findField(d, p[0]!)) throw noColumn(p[0]!, d.name);
  }
}

/** The fields selected through a lookup's parent, as paths. */
export const selectedPaths = (q: Query): (readonly string[])[] => q.select.flatMap((x) => (x.kind === 'field' ? [x.path] : []));

/** A path through a polymorphic lookup (`What.Name`): one field past it, which one of its targets has. */
export function checkPolymorphicPath(ctx: NativeContext, at: SObjectDescribe, lookup: FieldDescribe, path: readonly string[], noColumn: (name: string, entity: string) => Error): void {
  if (path.length > 2) throw new NotImplementedError(`SOQL through ${at.name}.${path[0]} and further, a relationship to several object types`, ctx.loc);
  if (!targetsHaveField(ctx, lookup, path[1]!)) throw noColumn(path[1]!, 'Name');
}

/** A TYPEOF select with the polymorphic lookup it names. */
export interface TypeOfSlot {
  lookup: FieldDescribe;
  sel: TypeOfSelect;
}

/** The polymorphic lookup a TYPEOF names. */
export function typeOfSlot(ctx: NativeContext, d: SObjectDescribe, sel: TypeOfSelect): TypeOfSlot {
  const lookup = sel.path.length === 1 ? findRelationship(d, sel.path[0]!) : undefined;
  if (!lookup || !isPolymorphic(lookup)) throw new NotImplementedError(`TYPEOF ${sel.path.join('.')}, which is not a relationship to several object types`, ctx.loc);
  return { lookup, sel };
}

/** The org checks a TYPEOF's lookup and each WHEN's fields before it runs the query. */
export function checkTypeOfSelect(ctx: NativeContext, d: SObjectDescribe, sel: TypeOfSelect, noColumn: (name: string, entity: string) => Error): void {
  typeOfSlot(ctx, d, sel);
  checkTypeOf(ctx, sel, noColumn);
}

/** Sets each TYPEOF's parent on the row, built as the object it is; `build` makes a record of a describe from a query. */
export function setTypeOfParents(
  ctx: NativeContext,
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
    setParent(s, lookup, parent ? ref(typeOfParent(ctx, parent, sel, typed)) : null);
  }
}
