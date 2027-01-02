// SObject and Schema.SObjectType: the methods of every SObject value, such as get, put, equality and format (cases sobjects/*).
import { dmlOptionsOf } from '../database/dml-options.ts';
import {
  ApexException,
  NotImplementedError,
  boolean,
  copySObjectState,
  defineNativeClasses,
  findField,
  isEventId,
  javaHash,
  getField,
  readField,
  integer,
  putField,
  sobjectOf,
  orderedFields,
  nullArgument, sobjectFieldOf,
  sobjectTypeName,
  sobjectTypeValue,
  typedByField,
  string,
  temporalOf,
  type ApexObject,
  type NativeContext,
  type SObjectState,
  type Value,
} from '@napex/apex-model';
import { javaText, readOnlyMap } from '@napex/apex-values';
import { childRecords } from './sobject-children.ts';
import { addExceptionError, addRecordError, errorField, errorFieldNamed, getErrors, getParentRecord, hasErrors, putParentRecord } from './sobject-errors.ts';

const shownIn = (ctx: NativeContext, row: SObjectState, v: Value): string => (row.describe.name === 'AggregateResult' && temporalOf(v)?.kind === 'Date' ? javaText(v)! : ctx.toString(v));

function state(self: Value): SObjectState {
  const s = self?.t === 'Ref' ? sobjectOf(self.v) : undefined;
  if (!s) throw new Error('SObject method on a value that is no SObject');
  return s;
}

function field(s: SObjectState, name: Value, foreignToken: 'refuse' | 'by name' = 'refuse') {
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

function token(name: Value | undefined): Value {
  if (name === null || name === undefined) throw nullArgument();
  return name;
}

function childRecordsOfField(ctx: NativeContext): never {
  throw new NotImplementedError('SObject.getSObjects of a field token', ctx.loc);
}

const setFields = (s: SObjectState) => [...s.fields].filter(([key, slot]) => slot.value !== null || (!s.queried?.has(key) && key !== 'id'));

function sameValue(ctx: NativeContext, a: Value, b: Value): boolean {
  if (a?.t === 'String' && b?.t === 'String') return a.v === b.v;
  return ctx.equals(a, b);
}

function put(ctx: NativeContext, s: SObjectState, name: Value, value: Value): Value {
  const f = field(s, name);
  const old = getField(s, f);
  putField(ctx, s, f, value);
  return old;
}

const TIMESTAMPS = new Set(['createdbyid', 'createddate', 'lastmodifiedbyid', 'lastmodifieddate', 'systemmodstamp']);

function cloneSObject(ctx: NativeContext, self: Value, flags: Value[]): Value {
  const [preserveId, deep, timestamps, autonumber] = [0, 1, 2, 3].map((i) => flags[i]?.t === 'Boolean' && flags[i]!.v === true) as [boolean, boolean, boolean, boolean];
  const s = state(self);
  const copy = (v: Value): Value => {
    if (!deep || v?.t !== 'Ref') return v;
    if (sobjectOf(v.v)) return cloneSObject(ctx, v, [boolean(true), boolean(true), boolean(timestamps), boolean(autonumber)]);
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

function populatedFields(ctx: NativeContext, self: Value): Value {
  const s = state(self);
  const fields = orderedFields(s).map((slot): [Value, Value] => {
    const f = findField(s.describe, slot.name);
    return [string(slot.name), f ? typedByField(f, slot.value) : slot.value];
  });
  const related = [...s.parents.values(), ...s.children.values()].map((slot): [Value, Value] => [string(slot.name), slot.value]);
  const entries = [...fields, ...related];
  return readOnlyMap(ctx, { name: 'String', args: [] }, { name: 'Object', args: [] }, entries);
}

const isFieldSet = (s: SObjectState, key: string): boolean => s.fields.has(key) || !!s.queried?.has(key);

export const sobjectClasses = defineNativeClasses({
  name: 'apex-classes/sobject',
  register(r) {
    r.defineClass('SObject', {
      copy: (_, self, copy) => copySObjectState(sobjectOf(self)!, copy),
      instance: {
        get: [
          { params: ['String'], returns: 'Object', impl: (_, self, [name]) => readField(state(self), field(state(self), name ?? null)) },
          { params: ['Schema.SObjectField'], returns: 'Object', impl: (_, self, [name]) => readField(state(self), field(state(self), token(name))) },
        ],
        isSet: [
          { params: ['String'], returns: 'Boolean', impl: (_, self, [name]) => (isEventId(state(self).describe, name?.t === 'String' ? name.v : '') ? boolean(state(self).eventId !== undefined) : boolean(isFieldSet(state(self), field(state(self), name ?? null).name.toLowerCase()))) },
          { params: ['Schema.SObjectField'], returns: 'Boolean', impl: (_, self, [name]) => boolean(isFieldSet(state(self), field(state(self), token(name), 'by name').name.toLowerCase())) },
        ],
        put: [
          { params: ['String', 'Object'], returns: 'Object', impl: (ctx, self, [name, value]) => put(ctx, state(self), name ?? null, value ?? null) },
          { params: ['Schema.SObjectField', 'Object'], returns: 'Object', impl: (ctx, self, [name, value]) => put(ctx, state(self), token(name), value ?? null) },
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
        setOptions: {
          params: ['Database.DmlOptions'],
          returns: 'void',
          impl: (_, self, [options]) => {
            if (options === null || options === undefined) throw new ApexException('System.NullPointerException', 'Argument cannot be null.');
            const given = dmlOptionsOf(options);
            state(self).allowFieldTruncation = !!given.allowFieldTruncation;
            state(self).asksRules = given.asksRules;
            return null;
          },
        },
        addError: [
          { params: ['String', 'String'], returns: 'void', impl: (ctx, self, [f, msg]) => addRecordError(ctx, self, errorFieldNamed(self, f ?? null), msg ?? null) },
          { params: ['String'], returns: 'void', impl: (ctx, self, [msg]) => addRecordError(ctx, self, null, msg ?? null) },
          { params: ['String', 'Boolean'], returns: 'void', impl: (ctx, self, [msg]) => addRecordError(ctx, self, null, msg ?? null) },
          { params: ['Exception'], returns: 'void', impl: (ctx, self, [x]) => addExceptionError(ctx, self, x ?? null) },
          { params: ['Exception', 'Boolean'], returns: 'void', impl: (ctx, self, [x]) => addExceptionError(ctx, self, x ?? null) },
          { params: ['Schema.SObjectField', 'String'], returns: 'void', impl: (ctx, self, [f, msg]) => addRecordError(ctx, self, f ? errorField(self, f) : null, msg ?? null) },
        ],
        hasErrors: { params: [], returns: 'Boolean', impl: (_, self) => hasErrors(self) },
        getErrors: { params: [], returns: 'List<Database.Error>', impl: (ctx, self) => getErrors(ctx, self) },
        getSObject: [
          { params: ['String'], returns: 'SObject', impl: (_, self, [name]) => getParentRecord(self, name ?? null) },
          { params: ['Schema.SObjectField'], returns: 'SObject', impl: (_, self, [name]) => getParentRecord(self, name ?? null) },
        ],
        getSObjects: [
          { params: ['String'], returns: 'List<SObject>', impl: (ctx, self, [name]) => childRecords(ctx, self, name ?? null) },
          { params: ['Schema.SObjectField'], returns: 'List<SObject>', impl: childRecordsOfField },
        ],
        putSObject: [
          { params: ['String', 'SObject'], returns: 'SObject', impl: (_, self, [name, v]) => putParentRecord(self, name ?? null, v ?? null) },
          { params: ['Schema.SObjectField', 'SObject'], returns: 'SObject', impl: (_, self, [name, v]) => putParentRecord(self, name ?? null, v ?? null) },
        ],
        toString: {
          params: [],
          returns: 'String',
          impl: (ctx: NativeContext, self: Value) => {
            const s = state(self);
            return string(`${s.describe.name}:{${orderedFields(s).map((f) => `${f.name}=${shownIn(ctx, s, f.value)}`).join(', ')}}`);
          },
        },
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
            return integer(orderedFields(state(self)).reduce((h, f) => (h + (javaHash(f.name) ^ ctx.hashCode(f.value))) | 0, 0));
          },
        },
      },
    });

    r.defineClass('SObjectType', {
      namespace: 'Schema',
      instance: {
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
