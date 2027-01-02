// SObject values: the shape the runtime and the native classes both read and write, through these helpers only (docs/explanation/design/language.md).
import type { NativeContext } from './contract.ts';
import { ApexException, NotImplementedError, decimalOfDouble, holdsNaN, type SourceLoc } from './errors.ts';
import { asFieldId, spelledOut, NO_ID, idFromText, idSuffix, isIdText } from './ids.ts';
import type { LaterChildren } from './later-children.ts';
import { javaHashOrder } from './java-hash.ts';
import { qualify, unprefixed } from './namespaces.ts';
import type { ChildRelationship, FieldDescribe, SObjectDescribe } from './sobject-schema.ts';
import { Decimal, boolean, decimal, long, ref, idValue, string, typeNameOf, type ApexObject, type Value } from './values.ts';

export interface Slot {
  name: string;
  value: Value;
}

export interface AskedRules {
  assignment?: 'default' | { id: string };
  autoResponse?: true;
}

export class IncompleteChildren extends ApexException {
  readonly readAt: SourceLoc;
  readonly atHand: Value;
  readonly later: LaterChildren | undefined;

  constructor(readAt: SourceLoc, atHand: Value, later: LaterChildren | undefined) {
    super('System.QueryException', 'Aggregate query has too many rows for direct assignment, use FOR loop');
    this.readAt = readAt;
    this.atHand = atHand;
    this.later = later;
  }
}

export function checkComplete(s: SObjectState, key: string, loc: SourceLoc): void {
  if (s.incompleteChildren?.has(key)) throw new IncompleteChildren(loc, s.children.get(key)!.value, s.incompleteChildren.get(key));
}

export function refusePartialChildren(s: SObjectState, feature: string, loc: SourceLoc): void {
  for (const later of s.incompleteChildren?.values() ?? []) if (later) throw new NotImplementedError(`${feature} of a record whose child rows a for loop over a query holds in part`, loc);
}

export interface SObjectState {
  readonly describe: SObjectDescribe;
  readonly fields: Map<string, Slot>;
  readonly parents: Map<string, Slot>;
  readonly children: Map<string, Slot>;
  incompleteChildren?: Map<string, LaterChildren | undefined>;
  queried?: Set<string>;
  eventId?: string;
  unmade?: ReadonlyMap<string, string>;
  errors?: { message: string; fields: string[] }[];
  readOnly?: true;
  allowFieldTruncation?: boolean;
  asksRules?: AskedRules;
  hashOrder?: true;
}

export function orderedFields(s: SObjectState): Slot[] {
  for (const [key, gap] of s.unmade ?? []) if (!s.fields.has(key)) throw new NotImplementedError(gap);
  const slots = [...s.fields.values()];
  if (!s.hashOrder) return slots;
  const byName = new Map(slots.map((slot) => [slot.name, slot]));
  return javaHashOrder(slots.map((slot) => slot.name)).map((name) => byName.get(name)!);
}

const SOBJECT_STATE = Symbol('SObjectState');
type Tagged = SObjectState & { [SOBJECT_STATE]: true };

export function newSObject(describe: SObjectDescribe): ApexObject {
  const native: Tagged = { describe, fields: new Map(), parents: new Map(), children: new Map(), [SOBJECT_STATE]: true };
  return { type: { name: describe.name, args: [] }, fields: new Map(), native };
}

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
    ...(s.incompleteChildren ? { incompleteChildren: new Map(s.incompleteChildren) } : {}),
    [SOBJECT_STATE]: true,
  };
  return native;
}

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

export function findChildRelationship(d: SObjectDescribe, name: string): { childSObject: string; field?: string; relationshipName?: string } | undefined {
  return d.childRelationships && indexOf(d).children.get(name.toLowerCase());
}

export function findField(d: SObjectDescribe, name: string): FieldDescribe | undefined {
  return indexOf(d).fields.get(lowerName(name));
}

const LOWER_NAMES = new Map<string, string>();

export function lowerName(name: string): string {
  let lower = LOWER_NAMES.get(name);
  if (lower === undefined) {
    if (LOWER_NAMES.size > 100_000) LOWER_NAMES.clear();
    LOWER_NAMES.set(name, (lower = name.toLowerCase()));
  }
  return lower;
}

export function isEventId(d: SObjectDescribe, name: string): boolean {
  return name.toLowerCase() === 'id' && isPlatformEvent(d) && !findField(d, 'Id');
}

export function isPlatformEvent(d: SObjectDescribe): boolean {
  return d.name.toLowerCase().endsWith('__e') || (!findField(d, 'Id') && !!findField(d, 'ReplayId') && !!findField(d, 'EventUuid'));
}

export function findRelationship(d: SObjectDescribe, name: string): FieldDescribe | undefined {
  return indexOf(d).relationships.get(name.toLowerCase());
}

export function isWriteable(f: FieldDescribe, d?: SObjectDescribe): boolean {
  if (d && isCustomMetadata(d)) return true;
  return !!f.createable || !!f.updateable || f.name.toLowerCase() === 'id';
}

const NO_PUT_FROM_VERSION = 67;
const EVENT_LOG_FILE_SET = new Set(['eventtype', 'logdate', 'logfilelength', 'logfilecontenttype', 'apiversion', 'logfile']);
const EVENT_LOG_FILE_REFUSED = new Set(['sequence', 'interval', 'logfilefieldnames', 'logfilefieldtypes']);
const AUDIT_FIELDS = new Set(['isdeleted', 'createdbyid', 'createddate', 'lastmodifiedbyid', 'lastmodifieddate', 'systemmodstamp']);

export function isReadOnlyYetSettable(f: FieldDescribe, d: SObjectDescribe): boolean {
  return d.name === 'EventLogFile' && EVENT_LOG_FILE_SET.has(f.name.toLowerCase());
}

export function oldCodeSets(ctx: NativeContext, d: SObjectDescribe, f: FieldDescribe): boolean {
  return isReadOnlyYetSettable(f, d) && ctx.everyCallerBefore(NO_PUT_FROM_VERSION);
}

function oldCodePuts(ctx: NativeContext, d: SObjectDescribe, f: FieldDescribe): boolean {
  if (!ctx.everyCallerBefore(NO_PUT_FROM_VERSION)) return false;
  if (isReadOnlyYetSettable(f, d)) return true;
  const name = f.name.toLowerCase();
  if (AUDIT_FIELDS.has(name) || f.calculated || f.autoNumber || (d.name === 'EventLogFile' && EVENT_LOG_FILE_REFUSED.has(name))) return false;
  throw new NotImplementedError(`SObject.put of the read-only field ${d.name}.${f.name} before API version ${NO_PUT_FROM_VERSION}`, ctx.loc);
}

export function fieldApexType(f: FieldDescribe): string {
  if (f.type === 'reference' && (f.referenceTo?.[0] === 'EntityDefinition' || f.referenceTo?.[0] === 'FieldDefinition')) return 'String';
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

export function relationshipType(f: FieldDescribe): string {
  return f.referenceTo?.length === 1 ? f.referenceTo[0]! : 'SObject';
}

export function getField(s: SObjectState, f: FieldDescribe): Value {
  const held = s.fields.get(lowerName(f.name))?.value;
  if (held !== undefined) return typedByField(f, held);
  const gap = s.unmade?.get(lowerName(f.name));
  if (gap) throw new NotImplementedError(gap);
  return isCustomMetadata(s.describe) && f.type === 'boolean' ? boolean(false) : null;
}

const DEFINITIONS = new Set(['EntityDefinition', 'FieldDefinition']);

export function typedByField(f: FieldDescribe, value: Value): Value {
  if (value?.t !== 'String') return value;
  const holdsId = f.type === 'id' || (f.type === 'reference' && !f.referenceTo?.some((to) => DEFINITIONS.has(to)));
  if (holdsId === !!value.id) return value;
  if (holdsId) return idValue(value.v);
  return fieldApexType(f) === 'String' ? string(value.v) : value;
}

export function isCustomMetadata(d: SObjectDescribe): boolean {
  return lowerName(d.name).endsWith('__mdt');
}

export const isEntityDefinition = (d: SObjectDescribe): boolean => d.name === 'EntityDefinition';

export const hiddenFromApex = (d: SObjectDescribe, f: FieldDescribe): boolean => !!f.hidden && isEntityDefinition(d);

export const refusesAggregates = (d: SObjectDescribe): boolean => isCustomMetadata(d) || isEntityDefinition(d);

export function setField(s: SObjectState, f: FieldDescribe, value: Value): void {
  if (s.readOnly) {
    const e = new ApexException('System.FinalException', 'Record is read-only');
    e.uncatchable = true;
    throw e;
  }
  s.fields.set(lowerName(f.name), { name: f.name, value: asFieldId(value) });
}

export function isStored(s: SObjectState): boolean {
  return s.fields.get('id')?.value != null;
}

export function isFixedMaster(f: FieldDescribe): boolean {
  return /__c$/i.test(f.name) && !!f.cascadeDelete && !!f.createable && !f.updateable;
}

export function putField(ctx: NativeContext, s: SObjectState, f: FieldDescribe, value: Value): void {
  if (isCustomMetadata(s.describe)) {
    setField(s, f, value);
    return;
  }
  if (f.type === 'location' || f.type === 'address') throw new ApexException('System.SObjectException', `Invalid field ${f.name} for ${s.describe.name}`);
  const refused = isWriteable(f) ? isStored(s) && f.createable && !f.updateable : !oldCodePuts(ctx, s.describe, f);
  if (refused) throw new ApexException('System.SObjectException', `Field ${f.name} is not editable`);
  setField(s, f, f.type === 'id' && value?.t === 'String' ? (isIdText(value.v) ? string(idFromText(value.v)) : value) : fieldValue(s.describe, f, value));
}

export function fieldValue(d: SObjectDescribe, f: FieldDescribe, value: Value): Value {
  if (value === null) return null;
  if (holdsNaN(value)) throw new NotImplementedError('an SObject field set to a Decimal that holds NaN');
  if ((f.type === 'id' || f.type === 'reference') && value.t === 'String' && value.v === NO_ID) return string(NO_ID + idSuffix(NO_ID));
  if (f.type === 'id') return checkedId(d, value);
  if (f.type === 'reference' && value.t === 'String' && value.v.length === 15 && isIdText(value.v)) return string(idFromText(value.v));
  const want = fieldApexType(f);
  if (want === 'Object') return value;
  if (want === 'Id' && value.t === 'String') return value;
  const from = typeNameOf(value);
  if (from === want || `System.${from}` === want) return value;
  if (want === 'System.Location' || want === 'System.Address') throw new NotImplementedError(`a ${from} value in the ${want} field ${f.name}`);
  if (want === 'Long' && value.t === 'Integer') return long(BigInt(value.v));
  if (want === 'Decimal') {
    if (value.t === 'Integer' || value.t === 'Long') return decimal(Decimal.fromInt(value.v));
    if (value.t === 'Double') return decimal(decimalOfDouble(value.v));
  }
  if (want === 'Datetime' && from === 'Date') return value;
  throw illegalAssignment(value, want);
}

const RECORDED_TYPES = /^(String|Integer|Long|Decimal|Double|Boolean|Date|Datetime|Time|Blob|System\.Location|Location|(List|Set|Map)<.*>)$/;

function illegalAssignment(value: Exclude<Value, null>, want: string): Error {
  const from = typeNameOf(value);
  if (value.t === 'String' && want !== 'String' && isIdText(value.v)) return new NotImplementedError(`an Id-like String in a ${want} field: the org names it String or Id by its declared type`);
  if (!RECORDED_TYPES.test(from) && !(value.t === 'Ref' && sobjectOf(value.v))) return new NotImplementedError(`a ${from} value in a ${want} field`);
  const named = from === 'Location' ? 'System.Location' : from.replace(/\bObject\b/g, 'ANY').replace(/, /g, ',');
  return new ApexException('System.SObjectException', `Illegal assignment from ${named} to ${want}`);
}

export function checkedId(d: SObjectDescribe, value: Value): Value {
  if (value === null) return null;
  if (value.t !== 'String') throw illegalAssignment(value, 'Id');
  const made = value.short ? spelledOut(value) : undefined;
  if (made?.t === 'String' && !made.id) throw new ApexException('System.TypeException', `Invalid id value for this SObject type: ${made.v}`);
  const id = made?.t === 'String' ? made.v : idFromText(value.v);
  if (d.keyPrefix && id.slice(0, 3) !== d.keyPrefix) throw new ApexException('System.TypeException', `Invalid id value for this SObject type: ${id}`);
  return id === value.v ? value : string(id);
}

export function readField(s: SObjectState, f: FieldDescribe): Value {
  const key = lowerName(f.name);
  const comesUnasked = key === 'durableid' && isEntityDefinition(s.describe);
  if (s.queried && !s.queried.has(key) && (comesUnasked || !s.fields.has(key))) {
    throw new ApexException('System.SObjectException', `SObject row was retrieved via SOQL without querying the requested field: ${s.describe.name}.${f.name}`);
  }
  return getField(s, f);
}

export function readFieldAsSource(s: SObjectState, f: FieldDescribe): Value {
  const v = readField(s, f);
  return v === null && f.type === 'boolean' ? boolean(false) : v;
}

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

export function sobjectTypeValue(name: string): Value {
  const native: SObjectTypeState = { sobjectType: name };
  return ref({ type: { name: 'SObjectType', args: [] }, fields: new Map(), native });
}

export function sobjectTypeName(obj: ApexObject): string | undefined {
  return obj.type.name === 'SObjectType' ? (obj.native as SObjectTypeState | undefined)?.sobjectType : undefined;
}

interface SObjectTypeState {
  sobjectType: string;
}

export function sobjectFieldValue(sobject: string, field: string): Value {
  const native: SObjectFieldState = { sobject, field };
  return ref({ type: { name: 'SObjectField', args: [] }, fields: new Map(), native });
}

export function sobjectFieldOf(obj: ApexObject): SObjectFieldState | undefined {
  return obj.type.name === 'SObjectField' ? (obj.native as SObjectFieldState | undefined) : undefined;
}

export interface SObjectFieldState {
  sobject: string;
  field: string;
}

export function putRecordError(s: SObjectState, field: string | null, message: string): void {
  const errors = (s.errors ??= []);
  const at = errors.findIndex((e) => (e.fields[0] ?? '').toLowerCase() === (field ?? '').toLowerCase());
  errors[at < 0 ? errors.length : at] = { message, fields: field === null ? [] : [field] };
}

export function sharingReason(d: SObjectDescribe, name: string): string | undefined {
  if (!d.name.endsWith('Share')) return undefined;
  const values = findField(d, 'RowCause')?.picklist?.map((p) => p.value) ?? [];
  const wanted = name.toLowerCase();
  return values.find((v) => v.toLowerCase() === wanted) ?? (wanted.endsWith('__c') ? values.find((v) => v.toLowerCase().endsWith(`__${wanted}`)) : undefined);
}

export function recordId(row: ApexObject): string | null {
  const s = sobjectOf(row)!;
  const field = findField(s.describe, 'Id');
  const id = field ? getField(s, field) : null;
  return id === null ? null : String((id as { v: unknown }).v);
}

export const valuesOf = (row: ApexObject): string => JSON.stringify([...sobjectOf(row)!.fields.values()].map((slot) => [slot.name, slot.value]), (_, v) => (typeof v === 'bigint' ? `${v}n` : v));

export const repeatsAnId = (rows: readonly ApexObject[]): boolean => new Set(rows.map(recordId)).size < rows.length;
