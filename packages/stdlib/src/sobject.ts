// SObject and Schema.SObjectType: the methods every SObject value has
// (docs/explanation/design/language.md, cases sobjects/*). The runtime creates SObject values and
// handles field access; this plugin gives them get, put, equality and format.

import {
  ApexException,
  boolean,
  copySObjectState,
  definePlugin,
  findField,
  isEventId,
  javaHash,
  getField,
  readField,
  integer,
  putField,
  sobjectOf,
  orderedFields,
  sobjectFieldOf,
  sobjectTypeName,
  sobjectTypeValue,
  string,
  type ApexObject,
  type NativeContext,
  type SObjectState,
  type Value,
} from '@napex/plugin-api';
import { readOnlyMap } from './collections.ts';
import { dmlOptionsOf } from './dml-options.ts';
import { childRecords } from './sobject-children.ts';
import { addRecordError, errorField, errorFieldNamed, getErrors, getParentRecord, hasErrors, putParentRecord } from './sobject-errors.ts';

function state(self: Value): SObjectState {
  const s = self?.t === 'Ref' ? sobjectOf(self.v) : undefined;
  if (!s) throw new Error('SObject method on a value that is no SObject');
  return s;
}

/** The field a name or token denotes. A token of another object is refused, except by isSet, which looks the name up on this record (case sobjects/126). */
function field(s: SObjectState, name: Value, foreignToken: 'refuse' | 'by name' = 'refuse') {
  // get(null) on an aggregate row (case soql/052).
  if (name === null && s.describe.name === 'AggregateResult') throw new ApexException('System.NullPointerException', 'Argument cannot be null.');
  const token = name?.t === 'Ref' ? sobjectFieldOf(name.v) : undefined;
  if (token && foreignToken === 'refuse' && token.sobject.toLowerCase() !== s.describe.name.toLowerCase()) {
    throw new ApexException('System.SObjectException', `${token.sobject}.${token.field} does not belong to SObject type ${s.describe.name}`);
  }
  const n = token ? token.field : name?.t === 'String' ? name.v : null;
  const f = n === null ? undefined : findField(s.describe, n);
  if (!f) throw new ApexException('System.SObjectException', `Invalid field ${n} for ${s.describe.name}`);
  return f;
}

/**
 * The fields equality compares: those set, null included, since a record with a field set to null differs from one without it (case sobjects/124).
 * A field a query selected and found null does not count, so records of one row that selected different null fields are equal; nor does a null Id, which a record that was never saved has either way (Nebula Logger's settings tests compare newSObject(null, true) with a copy that had its Id cleared).
 */
const setFields = (s: SObjectState) => [...s.fields].filter(([key, slot]) => slot.value !== null || (!s.queried?.has(key) && key !== 'id'));

/** Field values compare as equals() does: Strings case-sensitively (case sobjects/017). */
function sameValue(ctx: NativeContext, a: Value, b: Value): boolean {
  if (a?.t === 'String' && b?.t === 'String') return a.v === b.v;
  return ctx.equals(a, b);
}

function put(s: SObjectState, name: Value, value: Value): Value {
  const f = field(s, name);
  const old = getField(s, f);
  putField(s, f, value);
  return old;
}

const TIMESTAMPS = new Set(['createdbyid', 'createddate', 'lastmodifiedbyid', 'lastmodifieddate', 'systemmodstamp']);

/**
 * SObject.clone(preserveId, isDeepClone, preserveReadonlyTimestamps,
 * preserveAutonumber): the defaults are false; a deep clone copies parent
 * records too (case sobjects/052).
 */
function cloneSObject(ctx: NativeContext, self: Value, flags: Value[]): Value {
  const [preserveId, deep, timestamps, autonumber] = [0, 1, 2, 3].map((i) => flags[i]?.t === 'Boolean' && flags[i]!.v === true) as [boolean, boolean, boolean, boolean];
  const s = state(self);
  // Nested records are cloned with the same flags.
  const copy = (v: Value): Value => {
    if (!deep || v?.t !== 'Ref') return v;
    if (sobjectOf(v.v)) return cloneSObject(ctx, v, [boolean(preserveId), boolean(true), boolean(timestamps), boolean(autonumber)]);
    if (v.v.type.name === 'List') return ctx.call(v, 'deepClone', [boolean(preserveId), boolean(timestamps), boolean(autonumber)]);
    return v;
  };
  const native = copySObjectState(s, copy);
  for (const [k, slot] of [...native.fields]) {
    const f = findField(s.describe, slot.name);
    if ((!preserveId && k === 'id') || (!timestamps && TIMESTAMPS.has(k)) || (!autonumber && f?.autoNumber)) native.fields.delete(k);
  }
  return ctx.newObject((self as { t: 'Ref'; v: ApexObject }).v.type, native);
}

/** The fields, then parent and child records, that are set: a read-only Map (cases sobjects/050, 051). */
function populatedFields(ctx: NativeContext, self: Value): Value {
  const s = state(self);
  const entries: [Value, Value][] = [...orderedFields(s), ...s.parents.values(), ...s.children.values()].map((slot) => [string(slot.name), slot.value]);
  return readOnlyMap(ctx, { name: 'String', args: [] }, { name: 'Object', args: [] }, entries);
}

/** Whether a field is set: it holds a value (null included), or the query that made the record selected it. */
const isFieldSet = (s: SObjectState, key: string): boolean => s.fields.has(key) || !!s.queried?.has(key);

export const sobjectPlugin = definePlugin({
  name: 'stdlib/sobject',
  register(r) {
    r.defineClass('SObject', {
      copy: (_, self, copy) => copySObjectState(sobjectOf(self)!, copy),
      instance: {
        get: [
          { params: ['String'], returns: 'Object', impl: (_, self, [name]) => readField(state(self), field(state(self), name ?? null)) },
          { params: ['Schema.SObjectField'], returns: 'Object', impl: (_, self, [name]) => readField(state(self), field(state(self), name ?? null)) },
        ],
        // A field set to null is set (case describe/003); so is a field a query selected, whatever its value (case soql/142).
        isSet: [
          { params: ['String'], returns: 'Boolean', impl: (_, self, [name]) => (isEventId(state(self).describe, name?.t === 'String' ? name.v : '') ? boolean(state(self).eventId !== undefined) : boolean(isFieldSet(state(self), field(state(self), name ?? null).name.toLowerCase()))) },
          { params: ['Schema.SObjectField'], returns: 'Boolean', impl: (_, self, [name]) => boolean(isFieldSet(state(self), field(state(self), name ?? null, 'by name').name.toLowerCase())) },
        ],
        // Returns the value the field had (case sobjects/030); checks and converts the value (sobjects/042-046).
        put: [
          { params: ['String', 'Object'], returns: 'Object', impl: (_, self, [name, value]) => put(state(self), name ?? null, value ?? null) },
          { params: ['Schema.SObjectField', 'Object'], returns: 'Object', impl: (_, self, [name, value]) => put(state(self), name ?? null, value ?? null) },
        ],
        clone: [
          { params: [], returns: 'SObject', impl: (ctx, self) => cloneSObject(ctx, self, []) },
          { params: ['Boolean'], returns: 'SObject', impl: (ctx, self, a) => cloneSObject(ctx, self, a) },
          { params: ['Boolean', 'Boolean'], returns: 'SObject', impl: (ctx, self, a) => cloneSObject(ctx, self, a) },
          { params: ['Boolean', 'Boolean', 'Boolean'], returns: 'SObject', impl: (ctx, self, a) => cloneSObject(ctx, self, a) },
          { params: ['Boolean', 'Boolean', 'Boolean', 'Boolean'], returns: 'SObject', impl: (ctx, self, a) => cloneSObject(ctx, self, a) },
        ],
        getPopulatedFieldsAsMap: { params: [], returns: 'Map<String,Object>', impl: (ctx, self) => populatedFields(ctx, self) },
        getSObjectType: { params: [], returns: 'Schema.SObjectType', impl: (_, self) => sobjectTypeValue(state(self).describe.name) },
        // A DML statement ignores optAllOrNone: it still throws (case dml/300). allowFieldTruncation is kept for the save (case dml/310).
        setOptions: {
          params: ['Database.DmlOptions'],
          returns: 'void',
          impl: (_, self, [options]) => {
            if (options === null || options === undefined) throw new ApexException('System.NullPointerException', 'Argument cannot be null.');
            state(self).allowFieldTruncation = !!dmlOptionsOf(options).allowFieldTruncation;
            return null;
          },
        },
        // The record is not saved; DML reports FIELD_CUSTOM_VALIDATION_EXCEPTION (cases triggers/006-008, 017).
        // A trigger's read-only records take errors too.
        addError: [
          // First, so a null cast to String chooses it over the Boolean and SObjectField overloads, which accept a null (case sobjects/123).
          { params: ['String', 'String'], returns: 'void', impl: (ctx, self, [f, msg]) => addRecordError(ctx, self, errorFieldNamed(self, f ?? null), msg ?? null) },
          { params: ['String'], returns: 'void', impl: (ctx, self, [msg]) => addRecordError(ctx, self, null, msg ?? null) },
          { params: ['String', 'Boolean'], returns: 'void', impl: (ctx, self, [msg]) => addRecordError(ctx, self, null, msg ?? null) },
          { params: ['Exception'], returns: 'void', impl: (ctx, self, [msg]) => addRecordError(ctx, self, null, msg ?? null) },
          { params: ['Exception', 'Boolean'], returns: 'void', impl: (ctx, self, [msg]) => addRecordError(ctx, self, null, msg ?? null) },
          { params: ['Schema.SObjectField', 'String'], returns: 'void', impl: (ctx, self, [f, msg]) => addRecordError(ctx, self, errorField(self, f ?? null), msg ?? null) },
        ],
        hasErrors: { params: [], returns: 'Boolean', impl: (_, self) => hasErrors(self) },
        getErrors: { params: [], returns: 'List<Database.Error>', impl: (ctx, self) => getErrors(ctx, self) },
        getSObject: [
          { params: ['String'], returns: 'SObject', impl: (_, self, [name]) => getParentRecord(self, name ?? null) },
          { params: ['Schema.SObjectField'], returns: 'SObject', impl: (_, self, [name]) => getParentRecord(self, name ?? null) },
        ],
        getSObjects: { params: ['String'], returns: 'List<SObject>', impl: (_, self, [name]) => childRecords(self, name ?? null) },
        putSObject: [
          { params: ['String', 'SObject'], returns: 'SObject', impl: (_, self, [name, v]) => putParentRecord(self, name ?? null, v ?? null) },
          { params: ['Schema.SObjectField', 'SObject'], returns: 'SObject', impl: (_, self, [name, v]) => putParentRecord(self, name ?? null, v ?? null) },
        ],
        // `Account:{Name=x, NumberOfEmployees=12}`: fields in the order first set; parent records are not printed (cases sobjects/001, 018).
        toString: {
          params: [],
          returns: 'String',
          impl: (ctx: NativeContext, self: Value) => {
            const s = state(self);
            return string(`${s.describe.name}:{${orderedFields(s).map((f) => `${f.name}=${ctx.toString(f.value)}`).join(', ')}}`);
          },
        },
        // Same type and the same field values (cases sobjects/017, 020, 031).
        equals: {
          params: ['Object'],
          returns: 'Boolean',
          impl: (ctx, self, [other]) => {
            const a = state(self);
            const b = other?.t === 'Ref' ? sobjectOf(other.v) : undefined;
            if (!b || a.describe.name.toLowerCase() !== b.describe.name.toLowerCase()) return boolean(false);
            const fa = setFields(a);
            const fb = setFields(b);
            return boolean(fa.length === fb.length && fa.every(([k, slot]) => b.fields.has(k) && sameValue(ctx, slot.value, b.fields.get(k)!.value)));
          },
        },
        hashCode: {
          params: [],
          returns: 'Integer',
          impl: (ctx, self) => {
            const s = state(self);
            let h = javaHash(s.describe.name.toLowerCase());
            // Order-independent, as equals() is.
            for (const [k, slot] of setFields(s)) h = (h + (javaHash(k) ^ ctx.hashCode(slot.value))) | 0;
            return integer(h);
          },
        },
      },
    });

    r.defineClass('SObjectType', {
      namespace: 'Schema',
      instance: {
        // Debug prints the SObject's name (case sobjects/021).
        toString: { params: [], returns: 'String', impl: (_: NativeContext, self: Value) => string(typeName(self)) },
        equals: {
          params: ['Object'],
          returns: 'Boolean',
          impl: (_, self, [other]) => {
            const t = other?.t === 'Ref' ? sobjectTypeName(other.v) : undefined;
            return boolean(!!t && t.toLowerCase() === typeName(self).toLowerCase());
          },
        },
        hashCode: { params: [], returns: 'Integer', impl: (_, self) => integer(javaHash(typeName(self).toLowerCase())) },
      },
    });
  },
});

function typeName(self: Value): string {
  const t = self?.t === 'Ref' ? sobjectTypeName(self.v) : undefined;
  if (!t) throw new Error('SObjectType method on a value that is no SObjectType');
  return t;
}
