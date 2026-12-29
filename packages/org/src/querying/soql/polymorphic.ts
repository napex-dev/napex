// SOQL through a relationship that can point to several object types (What, Who, Owner; case soql/090): the candidate checks, the Type pseudo-field, the parent as a `Name` record, and the users and queues a test cannot see that way (cases tests/Tst_HiddenOwner*).

import {
  findField,
  newSObject,
  NotImplementedError,
  findRelationship,
  boolean,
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
import { noRelationship } from './relationships.ts';

export const isPolymorphic = (lookup: FieldDescribe): boolean => relationshipType(lookup) === 'SObject';

const isType = (name: string) => name.toLowerCase() === 'type';

const TYPE_FIELD: FieldDescribe = { name: 'Type', type: 'string' };

export function polymorphicField(at: Asking, lookup: FieldDescribe, name: string): FieldDescribe | undefined {
  if (isType(name)) return TYPE_FIELD;
  for (const t of lookup.referenceTo ?? []) {
    const d = at.sobject(t);
    const f = d && findField(d, name);
    if (f) return f;
  }
  return undefined;
}

const isQueue = (parent: StoredRecord) => {
  const type = parent.fields.get('type')?.value;
  return parent.describe.name === 'Group' && type?.t === 'String' && type.v === 'Queue';
};

export const pointsToUsers = (lookup: FieldDescribe): boolean => isPolymorphic(lookup) && !!lookup.referenceTo?.includes('User');

export function isHiddenAsName(at: Asking, parent: StoredRecord): boolean {
  if (!at.run.host.isolatedTest() || !at.run.store.records.untouched(parent.id)) return false;
  if (parent.describe.name === 'User' || isQueue(parent)) return true;
  if (parent.describe.name !== 'Group') return false;
  throw new NotImplementedError('a group that is not a queue, from before the test, through a relationship to several object types', at.loc);
}

const NAMED_BY: Record<string, string> = { Case: 'CaseNumber' };

function nameFieldOf(at: Asking, parent: StoredRecord): FieldDescribe {
  const own = findField(parent.describe, 'Name');
  if (own) return own;
  const namedBy = NAMED_BY[parent.describe.name];
  const f = namedBy ? findField(parent.describe, namedBy) : undefined;
  if (!f) throw new NotImplementedError(`the Name of a ${parent.describe.name} through a relationship to several object types`, at.loc);
  return f;
}

interface NameRow {
  from: Readonly<Record<string, string>>;
  isActive?: boolean;
  unrecorded?: readonly string[];
}

const person = { firstname: 'FirstName', lastname: 'LastName' };
const named = { nameoralias: 'Name', username: 'Name' };

const THING: NameRow = { from: named, isActive: false };

const NAME_ROWS: Readonly<Record<string, NameRow>> = {
  Account: THING,
  Opportunity: THING,
  Case: THING,
  Campaign: THING,
  Contact: { from: person, isActive: false },
  Lead: { from: { ...person, nameoralias: 'Company', username: 'Company' }, isActive: false },
  User: {
    from: { ...person, title: 'Title', phone: 'Phone', email: 'Email', alias: 'Alias', username: 'Username', nameoralias: 'Alias', isactive: 'IsActive', profileid: 'ProfileId', userroleid: 'UserRoleId' },
    unrecorded: ['lastvieweddate', 'lastreferenceddate'],
  },
  Queue: { from: named, isActive: true },
};

function nameRowOf(parent: StoredRecord): NameRow | undefined {
  if (isQueue(parent)) return NAME_ROWS.Queue;
  return NAME_ROWS[parent.describe.name] ?? (/__c$/i.test(parent.describe.name) ? THING : undefined);
}

function nameObjectValue(at: Asking, parent: StoredRecord, name: string): Value {
  const column = name.toLowerCase();
  if (column === 'id') return storedValueOf(at, parent, 'Id');
  if (column === 'name') return storedFieldValue(at.formulas, parent, nameFieldOf(at, parent));
  if (column === 'type') return string(isQueue(parent) ? 'Queue' : parent.describe.name);
  const gap = () => new NotImplementedError(`the ${name} of a ${parent.describe.name} through a relationship to several object types`, at.loc);
  const row = nameRowOf(parent);
  if (!row || row.unrecorded?.includes(column)) throw gap();
  const own = row.from[column];
  if (own) return own === 'Name' ? storedFieldValue(at.formulas, parent, nameFieldOf(at, parent)) : storedValueOf(at, parent, own);
  if (column === 'isactive') return row.isActive === undefined ? null : boolean(row.isActive);
  if (column !== 'recordtypeid') return null;
  const recordType = storedValueOf(at, parent, 'RecordTypeId');
  if (recordType !== null && !/__c$/i.test(parent.describe.name)) throw gap();
  return recordType;
}

function storedValueOf(at: Asking, parent: StoredRecord, name: string): Value {
  const f = findField(parent.describe, name);
  return f ? storedFieldValue(at.formulas, parent, f) : null;
}

export function polymorphicValue(at: Asking, parent: StoredRecord | undefined, name: string): Value {
  if (!parent) return name.toLowerCase() === 'isactive' ? boolean(false) : null;
  const columns = at.sobject('Name');
  if (columns ? findField(columns, name) : isType(name) || name.toLowerCase() === 'name') return nameObjectValue(at, parent, name);
  return storedValueOf(at, parent, name);
}

export function shownAsName(at: Asking, lookup: FieldDescribe, parent: StoredRecord | undefined, selected: readonly (readonly string[])[]): ReturnType<typeof newSObject> | 'hidden' | null {
  if (!parent) return null;
  return pointsToUsers(lookup) && isHiddenAsName(at, parent) ? 'hidden' : nameRecord(at, lookup, parent, selected);
}

function nameRecord(at: Asking, lookup: FieldDescribe, parent: StoredRecord, selected: readonly (readonly string[])[]): ReturnType<typeof newSObject> {
  const columns = at.sobject('Name');
  const describe = columns ? withFolderFields(at, lookup, columns, selected) : namedFields(at, lookup, parent, selected);
  const obj = newSObject(describe);
  const s = sobjectOf(obj)!;
  s.queried = new Set();
  for (const n of ['Id', ...selected.map((p) => p[0]!)]) {
    const f = findField(describe, n);
    if (!f || s.queried.has(f.name.toLowerCase())) continue;
    s.queried.add(f.name.toLowerCase());
    const v = polymorphicValue(at, parent, f.name);
    if (v !== null) setField(s, f, v);
  }
  return obj;
}

const WIDENED = new WeakMap<SObjectDescribe, Map<string, SObjectDescribe>>();

const isFolder = (lookup: FieldDescribe) => lookup.relationshipName === 'Folder';

function withFolderFields(at: Asking, lookup: FieldDescribe, columns: SObjectDescribe, selected: readonly (readonly string[])[]): SObjectDescribe {
  if (!isFolder(lookup)) return columns;
  const more = selected.map((p) => p[0]!).filter((n) => !findField(columns, n));
  if (!more.length) return columns;
  const made = WIDENED.get(columns) ?? new Map<string, SObjectDescribe>();
  WIDENED.set(columns, made);
  const key = more.join(' ').toLowerCase();
  const held = made.get(key);
  if (held) return held;
  const widened = { name: 'Name', fields: [...columns.fields, ...more.flatMap((n) => polymorphicField(at, lookup, n) ?? [])] };
  made.set(key, widened);
  return widened;
}

function namedFields(at: Asking, lookup: FieldDescribe, parent: StoredRecord, selected: readonly (readonly string[])[]): SObjectDescribe {
  const fields = ['Id', ...selected.map((p) => p[0]!)].flatMap((n): FieldDescribe[] => {
    if (isType(n)) return [TYPE_FIELD];
    if (n.toLowerCase() === 'name') return [{ ...nameFieldOf(at, parent), name: 'Name' }];
    const f = findField(parent.describe, n) ?? polymorphicField(at, lookup, n);
    return f ? [f] : [];
  });
  return { name: 'Name', fields };
}

type TypeOfSelect = Extract<QuerySelect, { kind: 'typeof' }>;

function typeOfParent(
  at: Asking,
  parent: StoredRecord,
  { lookup, sel }: TypeOfSlot,
  buildTyped: (d: SObjectDescribe, r: StoredRecord, paths: readonly (readonly string[])[]) => ReturnType<typeof newSObject>,
): ReturnType<typeof newSObject> | 'hidden' | null {
  const when = sel.whens.find((w) => w.type.toLowerCase() === parent.describe.name.toLowerCase());
  if (when) return buildTyped(parent.describe, parent, when.fields);
  return sel.else ? shownAsName(at, lookup, parent, sel.else) : null;
}

function checkTypeOf(at: Asking, sel: TypeOfSelect, noColumn: (name: string, entity: string) => Error): void {
  for (const w of sel.whens) {
    const d = at.sobject(w.type);
    if (!d) continue;
    for (const p of w.fields) if (p.length === 1 && !findField(d, p[0]!)) throw noColumn(p[0]!, d.name);
  }
  for (const p of sel.else ?? []) checkElsePath(at, p, noColumn);
}

function checkElsePath(at: Asking, path: readonly string[], noColumn: (name: string, entity: string) => Error): void {
  const name = at.sobject('Name');
  const [head, ...rest] = path;
  const gap = () => new NotImplementedError(`TYPEOF ... ELSE ${path.join('.')}`, at.loc);
  if (!name) throw gap();
  if (rest.length) throw findRelationship(name, head!) ? gap() : noRelationship(head!);
  if (!findField(name, head!)) throw noColumn(head!, 'Name');
}

export const selectedPaths = (q: Query): (readonly string[])[] => q.select.flatMap((x) => (x.kind === 'field' ? [x.path] : []));

export function checkPolymorphicPath(at: Asking, d: SObjectDescribe, lookup: FieldDescribe, path: readonly string[], noColumn: (name: string, entity: string) => Error): void {
  if (path.length > 2) throw new NotImplementedError(`SOQL through ${d.name}.${path[0]} and further, a relationship to several object types`, at.loc);
  const name = at.sobject('Name');
  const listed = !!name && !!findField(name, path[1]!);
  if (!listed && !((!name || isFolder(lookup)) && polymorphicField(at, lookup, path[1]!))) throw noColumn(path[1]!, 'Name');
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
    const found = parent ? typeOfParent(at, parent, { lookup, sel }, typed) : null;
    if (found !== 'hidden' && (found || !parent)) setParent(s, lookup, found ? ref(found) : null);
  }
}
