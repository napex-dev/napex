// SObject values (docs/explanation/design/language.md): `new Account(Name = 'x')` and the records
// DML and SOQL will produce. The runtime creates them and routes field access
// to them; the stdlib plugin gives them methods (get, put, equals...). Both
// read and write the shape through these helpers only.

import { ApexException, NotImplementedError } from './errors.ts';
import { idFromText, isIdText } from './ids.ts';
import { javaHashOrder } from './java-hash.ts';
import { qualify, unprefixed } from './namespaces.ts';
import type { ChildRelationship, FieldDescribe, SObjectDescribe } from './sobject-schema.ts';
import { Decimal, boolean, decimal, long, ref, string, typeNameOf, type ApexObject, type Value } from './values.ts';

/** A field's value as the SObject holds it: field name with its describe's spelling. */
export interface Slot {
  name: string;
  value: Value;
}

/** The native slot of an SObject value. */
export interface SObjectState {
  readonly describe: SObjectDescribe;
  /**
   * Fields that were set, by lowercase name, in the order they were first set.
   * A field set to null stays (`Account:{Name=null}`, case sobjects/009).
   */
  readonly fields: Map<string, Slot>;
  /** Parent records set through a relationship name (`c.Account = a`), by lowercase name. */
  readonly parents: Map<string, Slot>;
  /** Child records a query fetched (`acc.Contacts`), by lowercase relationship name. */
  readonly children: Map<string, Slot>;
  /**
   * Child relationships, lowercase, whose JSON.deserialize'd QueryResult was
   * not `done`: reading the list throws a QueryException (case json/019).
   */
  incompleteChildren?: Set<string>;
  /**
   * Set on a record a query returned: the fields and relationships it
   * selected, lowercase. Reading a field it did not select throws (case soql/007).
   */
  queried?: Set<string>;
  /**
   * A published platform event's key (`e00xx...`): the org keeps it on the event the code holds, though the describe lists no Id.
   * Reading `Id` then throws, `isSet('Id')` is true and `new Map<Id, SObject>(events)` keys by it (case events/007).
   */
  eventId?: string;
  /** Fields, by lowercase name, that have a value in the org which this run cannot make: reading one is the named Gap. */
  unmade?: ReadonlyMap<string, string>;
  /** `addError` messages: the org refuses to save the record (docs/explanation/design/saves.md). */
  errors?: { message: string; fields: string[] }[];
  /** A trigger's record that may not be changed: after triggers, and Trigger.old (case triggers/009). */
  readOnly?: true;
  /** What `setOptions` gave the record: a DML statement that saves it cuts a text too long for its field when allowFieldTruncation is on (case dml/310). */
  allowFieldTruncation?: boolean;
  /**
   * A record JSON.deserialize built: the org keeps its fields in a Java
   * HashMap keyed by the describe's spelling, so they print in hash order
   * (case json/009). See orderedFields.
   */
  hashOrder?: true;
}

/**
 * The fields that are set, in the order the org prints and serializes them:
 * the order first set, or for a deserialized record (hashOrder) a Java
 * HashMap's order: bucket by bucket, each bucket in the order set (case json/009).
 */
export function orderedFields(s: SObjectState): Slot[] {
  const slots = [...s.fields.values()];
  if (!s.hashOrder) return slots;
  const byName = new Map(slots.map((slot) => [slot.name, slot]));
  return javaHashOrder(slots.map((slot) => slot.name)).map((name) => byName.get(name)!);
}

const SOBJECT_STATE = Symbol('SObjectState');
type Tagged = SObjectState & { [SOBJECT_STATE]: true };

/** A new, empty SObject of the type. */
export function newSObject(describe: SObjectDescribe): ApexObject {
  const native: Tagged = { describe, fields: new Map(), parents: new Map(), children: new Map(), [SOBJECT_STATE]: true };
  return { type: { name: describe.name, args: [] }, fields: new Map(), native };
}

/** A copy of an SObject's state, its values copied with `copy` (NativeClassDef.copy). */
export function copySObjectState(s: SObjectState, copy: (v: Value) => Value): SObjectState {
  const slots = (m: Map<string, Slot>) => new Map([...m].map(([k, slot]) => [k, { name: slot.name, value: copy(slot.value) }]));
  const native: Tagged = {
    describe: s.describe,
    fields: slots(s.fields),
    parents: slots(s.parents),
    children: slots(s.children),
    ...(s.queried ? { queried: new Set(s.queried) } : {}),
    ...(s.hashOrder ? { hashOrder: true as const } : {}),
    ...(s.unmade ? { unmade: s.unmade } : {}),
    ...(s.eventId ? { eventId: s.eventId } : {}),
    ...(s.incompleteChildren ? { incompleteChildren: new Set(s.incompleteChildren) } : {}),
    [SOBJECT_STATE]: true,
  };
  return native;
}

/** The SObject state of an object, or undefined if it is not an SObject. */
export function sobjectOf(obj: ApexObject): SObjectState | undefined {
  const n = obj.native as Partial<Tagged> | undefined;
  return n?.[SOBJECT_STATE] ? (n as SObjectState) : undefined;
}

interface DescribeIndex {
  fields: Map<string, FieldDescribe>;
  relationships: Map<string, FieldDescribe>;
  children: Map<string, ChildRelationship>;
}
const indexes = new WeakMap<SObjectDescribe, DescribeIndex>();

/** Adds the other names a custom member answers to, each only where no member has it already: without its package's prefix (`RetryAttempts__c` for `btcdev__RetryAttempts__c`: a package's code names its members bare), and with the object's own namespace (`own__Name__c` for `Name__c`). */
function withAliases<T>(names: Map<string, T>, d: SObjectDescribe): void {
  for (const [name, member] of [...names]) {
    for (const alias of [unprefixed(name), qualify(d.ownNamespace, name).toLowerCase()]) if (alias && !names.has(alias)) names.set(alias, member);
  }
}

function indexOf(d: SObjectDescribe): DescribeIndex {
  let idx = indexes.get(d);
  if (!idx) {
    idx = { fields: new Map(), relationships: new Map(), children: new Map() };
    for (const f of d.fields) {
      idx.fields.set(f.name.toLowerCase(), f);
      if (f.relationshipName) idx.relationships.set(f.relationshipName.toLowerCase(), f);
    }
    for (const r of d.childRelationships ?? []) if (r.relationshipName && !idx.children.has(r.relationshipName.toLowerCase())) idx.children.set(r.relationshipName.toLowerCase(), r);
    withAliases(idx.fields, d);
    withAliases(idx.relationships, d);
    withAliases(idx.children, d);
    indexes.set(d, idx);
  }
  return idx;
}

/** A child relationship by case-insensitive name: `Contacts` on Account. */
export function findChildRelationship(d: SObjectDescribe, name: string): { childSObject: string; field?: string; relationshipName?: string } | undefined {
  return d.childRelationships && indexOf(d).children.get(name.toLowerCase());
}

/** A field by case-insensitive name. */
export function findField(d: SObjectDescribe, name: string): FieldDescribe | undefined {
  return indexOf(d).fields.get(lowerName(name));
}

const LOWER_NAMES = new Map<string, string>();

/** The name of a field, a relationship or an object in lowercase, as one shared string: the same names are asked for all the time. */
export function lowerName(name: string): string {
  let lower = LOWER_NAMES.get(name);
  if (lower === undefined) {
    // Dynamic Apex can ask for any number of names.
    if (LOWER_NAMES.size > 100_000) LOWER_NAMES.clear();
    LOWER_NAMES.set(name, (lower = name.toLowerCase()));
  }
  return lower;
}

/**
 * `ev.Id` on a platform event: it compiles and reads null, though the describe lists no Id; assigning it throws
 * "Invalid field Id" (cases events/006, 008).
 */
export function isEventId(d: SObjectDescribe, name: string): boolean {
  return name.toLowerCase() === 'id' && isPlatformEvent(d) && !findField(d, 'Id');
}

/** Whether an object is a platform event: a custom one (`__e`) or a standard one, which the schema lists with a ReplayId and an EventUuid and no Id (FlowOrchestrationEvent). */
export function isPlatformEvent(d: SObjectDescribe): boolean {
  return d.name.toLowerCase().endsWith('__e') || (!findField(d, 'Id') && !!findField(d, 'ReplayId') && !!findField(d, 'EventUuid'));
}

/** The lookup field whose relationship name this is: `Account` on Contact is `AccountId`. */
export function findRelationship(d: SObjectDescribe, name: string): FieldDescribe | undefined {
  return indexOf(d).relationships.get(name.toLowerCase());
}

/**
 * Whether Apex code may assign the field. The org says "Field is not
 * writeable" for one that is neither createable nor updateable, except `Id`
 * (cases sobjects/032, 033, 035).
 */
export function isWriteable(f: FieldDescribe, d?: SObjectDescribe): boolean {
  if (d && isCustomMetadata(d)) return true;
  return !!f.createable || !!f.updateable || f.name.toLowerCase() === 'id';
}

/** The Apex type of a field's values, from its describe type. Number fields are Decimal (case sobjects/010). */
export function fieldApexType(f: FieldDescribe): string {
  // A metadata relationship to EntityDefinition or FieldDefinition holds an object's or field's name (or durable Id) as text (case metadata/027).
  if (f.type === 'reference' && (f.referenceTo?.[0] === 'EntityDefinition' || f.referenceTo?.[0] === 'FieldDefinition')) return 'String';
  // The header of a change event is a platform class (case events/011).
  if (f.type === 'complexvalue' && f.name === 'ChangeEventHeader') return 'EventBus.ChangeEventHeader';
  return FIELD_TYPES[f.type] ?? 'Object';
}

const FIELD_TYPES: Record<string, string> = {
  string: 'String',
  textarea: 'String',
  picklist: 'String',
  multipicklist: 'String',
  combobox: 'String',
  phone: 'String',
  email: 'String',
  url: 'String',
  encryptedstring: 'String',
  int: 'Integer',
  long: 'Long',
  double: 'Decimal',
  currency: 'Decimal',
  percent: 'Decimal',
  boolean: 'Boolean',
  id: 'Id',
  reference: 'Id',
  date: 'Date',
  datetime: 'Datetime',
  time: 'Time',
  base64: 'Blob',
  location: 'System.Location',
  address: 'System.Address',
};

/** The type a relationship's parent records have: the one object it points to, else SObject. */
export function relationshipType(f: FieldDescribe): string {
  return f.referenceTo?.length === 1 ? f.referenceTo[0]! : 'SObject';
}

export function getField(s: SObjectState, f: FieldDescribe): Value {
  const held = s.fields.get(lowerName(f.name))?.value;
  if (held !== undefined) return held;
  const gap = s.unmade?.get(lowerName(f.name));
  if (gap) throw new NotImplementedError(gap);
  // An unset checkbox on a custom metadata record reads false, not null (case metadata/016).
  return isCustomMetadata(s.describe) && f.type === 'boolean' ? boolean(false) : null;
}

/** Whether the object is a custom metadata type (`__mdt`): its records take field writes in memory, DML never (cases metadata/016-026). */
export function isCustomMetadata(d: SObjectDescribe): boolean {
  return lowerName(d.name).endsWith('__mdt');
}

export function setField(s: SObjectState, f: FieldDescribe, value: Value): void {
  if (s.readOnly) {
    // No catch clause catches this one, and finally does not run (cases metadata/007, 009).
    const e = new ApexException('System.FinalException', 'Record is read-only');
    e.uncatchable = true;
    throw e;
  }
  s.fields.set(lowerName(f.name), { name: f.name, value });
}

/** Whether the record has an Id: a field only an insert may set then refuses a change (cases tests/Tst_Reparent, dml/504). */
export function isStored(s: SObjectState): boolean {
  return s.fields.get('id')?.value != null;
}

/** Whether the field is a custom master-detail that is not reparentable: an update may name its master only as it is (case dml/504). */
export function isFixedMaster(f: FieldDescribe): boolean {
  return /__c$/i.test(f.name) && !!f.cascadeDelete && !!f.createable && !f.updateable;
}

/**
 * `put(field, value)`: the value as the field holds it (case sobjects/044), or
 * the SObjectException the org throws for a field Apex may not write or a
 * value of the wrong type (cases sobjects/042, 043, 045, 046).
 */
export function putField(s: SObjectState, f: FieldDescribe, value: Value): void {
  if (isCustomMetadata(s.describe)) {
    // The org stores what put is given, whatever the field's type (case metadata/017).
    setField(s, f, value);
    return;
  }
  if (!isWriteable(f) || (isStored(s) && f.createable && !f.updateable)) throw new ApexException('System.SObjectException', `Field ${f.name} is not editable`);
  // Unlike direct assignment, put accepts an Id from another object (json/031).
  setField(s, f, f.type === 'id' && value?.t === 'String' ? string(idFromText(value.v)) : fieldValue(s.describe, f, value));
}

/** A value converted to the field's Apex type: numbers widen; a value of another type throws. */
export function fieldValue(d: SObjectDescribe, f: FieldDescribe, value: Value): Value {
  if (value === null) return null;
  if (f.type === 'id') return checkedId(d, value);
  // A lookup accepts the short form too, including via SObject.put (core/033).
  // A custom metadata relationship keeps a name it is given, such as the field name of a relationship to FieldDefinition (case metadata/032).
  if (f.type === 'reference' && value.t === 'String' && value.v.length === 15 && !(isCustomMetadata(d) && !isIdText(value.v))) return string(idFromText(value.v));
  const want = fieldApexType(f);
  const from = value.t;
  // A String, number or Boolean is refused by a Date or Datetime field (case sobjects/122); a temporal value is held as a Ref.
  if ((want === 'Date' || want === 'Datetime') && from !== 'Ref') throw new ApexException('System.SObjectException', `Illegal assignment from ${typeNameOf(value)} to ${want}`);
  const ok = ACCEPTS[want];
  if (!ok || from === want) return value;
  if (!ok.includes(from)) throw new ApexException('System.SObjectException', `Illegal assignment from ${typeNameOf(value)} to ${want}`);
  if (want === 'Long' && from === 'Integer') return long(BigInt(value.v as number));
  if (want === 'Decimal' && (from === 'Integer' || from === 'Long')) return decimal(Decimal.fromInt(value.v as number | bigint));
  if (want === 'Decimal' && from === 'Double') return decimal(Decimal.fromDouble(value.v as number));
  return value;
}

/**
 * A value for the object's `Id` field: an Id of this object's type (case
 * dml/029), normalized as on Id assignment (sobjects/053-055).
 */
export function checkedId(d: SObjectDescribe, value: Value): Value {
  if (value === null) return null;
  if (value.t !== 'String') throw new NotImplementedError(`an Id field set to ${value.t}`);
  const id = idFromText(value.v);
  if (d.keyPrefix && id.slice(0, 3) !== d.keyPrefix) throw new ApexException('System.TypeException', `Invalid id value for this SObject type: ${id}`);
  return id === value.v ? value : string(id);
}

/** Value tags a field of each primitive Apex type accepts. Other field types (Id, Date...) are not checked. */
const ACCEPTS: Record<string, readonly string[]> = {
  String: ['String'],
  Boolean: ['Boolean'],
  Integer: ['Integer'],
  Long: ['Integer', 'Long'],
  Decimal: ['Integer', 'Long', 'Decimal', 'Double'],
};

/**
 * A field's value for Apex code to read. On a record a query returned, a
 * field it did not select throws (cases soql/007, 032).
 */
export function readField(s: SObjectState, f: FieldDescribe): Value {
  const key = lowerName(f.name);
  if (s.queried && !s.fields.has(key) && !s.queried.has(key)) {
    throw new ApexException('System.SObjectException', `SObject row was retrieved via SOQL without querying the requested field: ${s.describe.name}.${f.name}`);
  }
  return getField(s, f);
}

/**
 * A field read as Apex source writes it (`record.Field__c`): a checkbox that is
 * unset or null reads false, while `get('Field__c')` still returns null
 * (case sobjects/071).
 */
export function readFieldAsSource(s: SObjectState, f: FieldDescribe): Value {
  const v = readField(s, f);
  return v === null && f.type === 'boolean' ? boolean(false) : v;
}

/** A parent record for Apex code to read; one a query did not select throws, as a field does (case soql/143). */
export function readParent(s: SObjectState, f: FieldDescribe): Value {
  const key = f.relationshipName!.toLowerCase();
  if (s.queried && !s.parents.has(key) && !s.queried.has(key)) {
    throw new ApexException('System.SObjectException', `SObject row was retrieved via SOQL without querying the requested field: ${s.describe.name}.${f.relationshipName}`);
  }
  return getParent(s, f);
}

export function getParent(s: SObjectState, f: FieldDescribe): Value {
  return s.parents.get(f.relationshipName!.toLowerCase())?.value ?? null;
}

export function setParent(s: SObjectState, f: FieldDescribe, value: Value): void {
  s.parents.set(f.relationshipName!.toLowerCase(), { name: f.relationshipName!, value });
}

/**
 * A Schema.SObjectType value, as `Account.SObjectType` and getSObjectType()
 * give: an object of the native class `SObjectType` naming the SObject type.
 */
export function sobjectTypeValue(name: string): Value {
  const native: SObjectTypeState = { sobjectType: name };
  return ref({ type: { name: 'SObjectType', args: [] }, fields: new Map(), native });
}

/** The SObject type a Schema.SObjectType value names, or undefined if the object is not one. */
export function sobjectTypeName(obj: ApexObject): string | undefined {
  return obj.type.name === 'SObjectType' ? (obj.native as SObjectTypeState | undefined)?.sobjectType : undefined;
}

interface SObjectTypeState {
  sobjectType: string;
}

/** A Schema.SObjectField value, as `Account.Name` gives: the field of an SObject type (case describe/003). */
export function sobjectFieldValue(sobject: string, field: string): Value {
  const native: SObjectFieldState = { sobject, field };
  return ref({ type: { name: 'SObjectField', args: [] }, fields: new Map(), native });
}

/** The SObject type and field a Schema.SObjectField value names, or undefined if the object is not one. */
export function sobjectFieldOf(obj: ApexObject): SObjectFieldState | undefined {
  return obj.type.name === 'SObjectField' ? (obj.native as SObjectFieldState | undefined) : undefined;
}

export interface SObjectFieldState {
  /** The SObject's API name, as the mirror spells it. */
  sobject: string;
  /** The field's API name, as the mirror spells it. */
  field: string;
}

/**
 * `addError` and a failed all-or-none DML put one error on a record per field,
 * the record's own under the empty key: a later error for the same field
 * replaces the earlier. They list by field name, the record's first (cases sobjects/057, 066, 069).
 */
export function putRecordError(s: SObjectState, field: string | null, message: string): void {
  const kept = (s.errors ?? []).filter((e) => (e.fields[0] ?? '').toLowerCase() !== (field ?? '').toLowerCase());
  kept.push({ message, fields: field === null ? [] : [field] });
  s.errors = kept.sort((a, b) => (a.fields[0] ?? '').toLowerCase().localeCompare((b.fields[0] ?? '').toLowerCase()));
}
