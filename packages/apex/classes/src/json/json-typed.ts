// A Node tree into Apex values (cases json/004, 007-020): deserializeUntyped's Object tree and deserialize's typing, with the shape errors.

import {
  ApexException,
  Decimal,
  NotImplementedError,
  blobValue,
  boolean,
  decimal,
  denotedType,
  double,
  formatType,
  idValue,
  integer,
  long,
  pow10,
  string,
  type ApexType,
  type NativeContext,
  type Value,
} from '@napex/apex-model';
import { deserializeDatabaseResult } from './json-results.ts';
import { deserializeApprovalResult } from './approval-results.ts';
import { deserializeInvocableResult } from '../flows/invocable-results.ts';
import { deserializeNamedSObject, deserializeSObject } from './json-sobject.ts';
import { deserializeTemporal } from './json-dates.ts';

import { at, jsonError } from '@napex/apex-values';
import type { Node } from '@napex/apex-values';

const INT_MIN = -(2 ** 31);
const INT_MAX = 2 ** 31 - 1;

function untypedNumber(text: string): Value {
  if (/^-?\d+$/.test(text)) {
    const b = BigInt(text);
    if (b >= BigInt(INT_MIN) && b <= BigInt(INT_MAX)) return integer(Number(b));
    if (b >= -(2n ** 63n) && b < 2n ** 63n) return long(b);
  }
  return decimal(parseDecimal(text));
}

export function parseDecimal(text: string): Decimal {
  const m = /^(-?\d+(?:\.\d+)?)(?:[eE]([+-]?\d+))?$/.exec(text)!;
  const base = Decimal.parse(m[1]!);
  const exp = Number(m[2] ?? 0);
  return new Decimal(base.unscaled, base.scale - exp);
}

function truncated(text: string): bigint {
  const { unscaled, scale } = parseDecimal(text);
  return scale >= 0 ? unscaled / pow10(scale) : unscaled * pow10(-scale);
}

const bare = (name: string) => name.toLowerCase().replace(/^system\./, '');

const OBJECT: ApexType = { name: 'Object', args: [] };
const STRING: ApexType = { name: 'String', args: [] };

function keyOf(keys: Map<string, Value>, name: string): Value {
  let key = keys.get(name);
  if (key === undefined) keys.set(name, (key = string(name)));
  return key;
}

export function untyped(ctx: NativeContext, n: Node, keys = new Map<string, Value>()): Value {
  switch (n.k) {
    case 'null':
      return null;
    case 'bool':
      return boolean(n.v);
    case 'num':
      return untypedNumber(n.text);
    case 'str':
      return string(n.v);
    case 'arr': {
      return ctx.listOf(OBJECT, n.items.map((x) => untyped(ctx, x, keys)));
    }
    case 'obj': {
      return ctx.mapOf(STRING, OBJECT, n.entries.map(([k, v]) => [keyOf(keys, k), untyped(ctx, v, keys)]));
    }
  }
}

function positionOf(ctx: NativeContext, lead: NonNullable<Node['lead']>): string {
  const { ch, i, src } = lead;
  if (src.includes('\n')) throw new NotImplementedError('a shape error in JSON of several lines', ctx.loc);
  return at(src, ch === ',' ? i - 1 : i);
}

function shapeError(ctx: NativeContext, n: Node, expected: ApexType, top: () => ApexException): ApexException {
  if (!n.lead) return top();
  const where = positionOf(ctx, n.lead);
  let found: string;
  switch (n.k) {
    case 'obj':
      found = '{ at ';
      break;
    case 'arr':
      found = '';
      break;
    case 'str':
      if (/["\\]/.test(n.v)) throw new NotImplementedError('a shape error at a string with quotes or backslashes', ctx.loc);
      found = `"${n.v}" at `;
      break;
    case 'num':
    case 'null':
      found = 'null at ';
      break;
    case 'bool':
      found = `${n.v} at `;
      break;
  }
  return jsonError(`Expected ${shapeName(ctx, expected)} but found ${found}${where}`);
}

const PLATFORM_INTERFACES = new Map(
  ['System.Callable', 'System.Comparable', 'System.Finalizer', 'System.HttpCalloutMock', 'System.Iterable', 'System.Iterator', 'System.Queueable', 'System.Schedulable', 'Database.Batchable'].map((name) => [bare(name), name]),
);
const NULL_WANTS_AN_OBJECT = new Map(['Invocable.Action.Result', 'Invocable.Action.Error', 'Exception', 'System.Type', 'System.Pattern', 'System.AsyncOptions'].map((name) => [bare(name), name]));
const NULL_IS_UNSUPPORTED = new Map(['System.HttpRequest', 'System.SelectOption', 'System.Savepoint', 'Schema.SObjectType'].map((name) => [bare(name), name]));
NULL_IS_UNSUPPORTED.set('sobjecttype', 'Schema.SObjectType');
const NULL_STAYS = new Set(['string', 'integer', 'long', 'decimal', 'double', 'boolean', 'date', 'datetime', 'time', 'id', 'blob', 'sobject']);

const bareName = (t: ApexType) => bare(t.name);
const isCollection = (t: ApexType) => ['list', 'set', 'map'].includes(bareName(t));

function abstractName(ctx: NativeContext, type: ApexType): string | undefined {
  const user = ctx.userClass(type);
  if (user) return user.abstract ? user.name : undefined;
  return PLATFORM_INTERFACES.get(bareName(type));
}

function shapeName(ctx: NativeContext, type: ApexType): string {
  if (type.args.length && isCollection(type)) return `${type.name}<${type.args.map((a) => (bareName(a) === 'object' ? 'ANY' : shapeName(ctx, a))).join(',')}>`;
  const platform = PLATFORM_INTERFACES.get(bareName(type)) ?? NULL_WANTS_AN_OBJECT.get(bareName(type));
  return (!ctx.userClass(type) && platform) || formatType(type);
}

function nullElement(ctx: NativeContext, n: Node, type: ApexType): Value {
  const name = bareName(type);
  if (name === 'object') throw unsupportedType('Object');
  if (isCollection(type) || ctx.userClass(type) || PLATFORM_INTERFACES.has(name) || NULL_WANTS_AN_OBJECT.has(name)) throw shapeError(ctx, n, type, malformedObject);
  const unsupported = NULL_IS_UNSUPPORTED.get(name);
  if (unsupported) throw unsupportedType(unsupported);
  if (NULL_STAYS.has(name) || ctx.sobject(type.name) || ctx.enumType(type.name)) return null;
  throw new NotImplementedError(`JSON.deserialize of null into a List, Set or Map of ${formatType(type)}`, ctx.loc);
}

const member = (ctx: NativeContext, n: Node, type: ApexType, strict: boolean): Value => (n.k === 'null' ? nullElement(ctx, n, type) : typed(ctx, n, type, strict));

function refuseAbstract(ctx: NativeContext, n: Node, type: ApexType, name: string): never {
  if (n.lead && n.k !== 'obj') throw shapeError(ctx, n, type, malformedObject);
  throw new ApexException('System.TypeException', `Cannot deserialize JSON as abstract type: ${name}`);
}

const unsupportedType = (name: string) => jsonError(`Apex Type unsupported in JSON: ${name}`);

const malformedObject = () => jsonError("Malformed JSON: Expected '{' at the beginning of object");

const RECORDED_ENUMS = [
  'ApexPages.Severity', 'Dom.XmlNodeType', 'Messaging.AttachmentRetrievalOption', 'Metadata.DeployStatus', 'Schema.DisplayType', 'Schema.FieldDescribeOptions', 'Schema.SoapType', 'Schema.SObjectDescribeOptions',
  'System.AccessType', 'System.DomainType', 'System.JSONToken', 'System.LoggingLevel', 'System.ParentJobResult', 'System.Quiddity', 'System.RoundingMode', 'System.TriggerOperation',
  'cache.Visibility', 'formulaeval.FormulaGlobal', 'formulaeval.FormulaReturnType',
];

function enumTypeName(ctx: NativeContext, type: ApexType, native: string | undefined): string {
  if (native === undefined) return formatType(type);
  const recorded = RECORDED_ENUMS.find((name) => name.toLowerCase() === native.toLowerCase());
  if (!recorded) throw new NotImplementedError(`JSON.deserialize into the enum ${native}`, ctx.loc);
  return recorded;
}

function deserializeEnum(ctx: NativeContext, n: Exclude<Node, { k: 'null' }>, type: ApexType, { native, constants }: NonNullable<ReturnType<NativeContext['enumType']>>, strict: boolean): Value {
  const name = enumTypeName(ctx, type, native);
  if (!n.lead) {
    if (n.k !== 'obj') throw malformedObject();
    const first = n.entries[0];
    if (strict && first) throw jsonError(`Unknown field: ${name}.${first[0]}`);
    return null;
  }
  if (n.k === 'obj' || n.k === 'arr') throw jsonError('Illegal value for primitive');
  const text = n.k === 'str' ? n.v : n.k === 'num' ? n.text : String(n.v);
  const constant = constants.find((c) => ctx.enumName((c as Extract<Value, { t: 'Ref' }>).v)!.toLowerCase() === text.toLowerCase());
  if (constant) return constant;
  throw jsonError(`The type ${name} does not have an enum value ${text} at ${positionOf(ctx, n.lead)}`);
}

export function typed(ctx: NativeContext, n: Node, type: ApexType, strict: boolean): Value {
  const value = typedValue(ctx, n, type, strict);
  if ((n.k === 'obj' || n.k === 'arr') && n.fail) throw n.fail;
  return value;
}

function typedValue(ctx: NativeContext, n: Node, type: ApexType, strict: boolean): Value {
  if (n.k === 'null') return null;
  const name = bareName(type);
  const unsupported = (): never => {
    throw new NotImplementedError(`JSON.deserialize of ${n.k === 'obj' ? 'an object' : n.k === 'arr' ? 'an array' : `a ${n.k}`} into ${formatType(type)}`, ctx.loc);
  };
  switch (name) {
    case 'object':
      throw unsupportedType('Object');
    case 'finalizercontext':
      if (n.k !== 'obj') return unsupported();
      throw new ApexException('System.TypeException', 'Cannot deserialize JSON as abstract type: System.FinalizerContext');
    case 'sobject':
      return deserializeNamedSObject(ctx, n, strict, typed);
    case 'string':
    case 'id':
      if (n.k === 'obj' || (n.k === 'arr' && name === 'string')) throw jsonError('Illegal value for primitive');
      if (name === 'string' && n.k === 'num') return string(n.text);
      if (name === 'string' && n.k === 'bool') return string(String(n.v));
      return n.k !== 'str' ? unsupported() : name === 'id' ? idValue(n.v) : string(n.v);
    case 'blob': {
      if (n.k !== 'str') return unsupported();
      const bad = /[^A-Za-z0-9+/=]/.exec(n.v);
      if (bad) throw new ApexException('System.StringException', `Unrecognized base64 character: ${bad[0]}`);
      return blobValue(Buffer.from(n.v, 'base64'));
    }
    case 'boolean':
      return n.k === 'bool' ? boolean(n.v) : unsupported();
    case 'integer':
    case 'long':
    case 'decimal':
    case 'double': {
      if (name === 'integer' && n.k === 'str' && n.lead && !n.lead.src.includes('\n') && /^[a-z]+$/i.test(n.v)) throw jsonError(`For input string: "${n.v}" at ${positionOf(ctx, n.lead)}`);
      const text = n.k === 'num' ? n.text : n.k === 'str' && /^-?\d+(\.\d+)?$/.test(n.v) ? n.v : unsupported();
      if (name === 'decimal') return decimal(parseDecimal(text));
      if (name === 'double') return double(Number(text));
      if (!/^-?\d+$/.test(text)) {
        if (n.k !== 'num') return unsupported();
        if (n.lead) throw jsonError(`For input string: "${text}" at ${positionOf(ctx, n.lead)}`);
        const whole = truncated(text);
        const limit = 2n ** (name === 'integer' ? 31n : 63n);
        if (whole < -limit || whole >= limit) return unsupported();
        return name === 'integer' ? integer(Number(whole)) : long(whole);
      }
      return name === 'integer' ? integer(Number(text)) : long(BigInt(text));
    }
    case 'date':
    case 'datetime':
    case 'time': {
      if (n.k !== 'str') return unsupported();
      return deserializeTemporal(ctx, n.v, name);
    }
    case 'list':
    case 'set': {
      if (n.k !== 'arr') {
        if (n.k === 'obj' || n.k === 'str' || n.k === 'num' || n.k === 'bool') throw shapeError(ctx, n, type, () => jsonError("Malformed JSON: Expected '[' at the beginning of List/Set"));
        return unsupported();
      }
      const out = ctx.construct(type, []);
      for (const x of n.items) ctx.call(out, 'add', [member(ctx, x, type.args[0] ?? OBJECT, strict)]);
      return out;
    }
    case 'map': {
      if (n.k === 'arr' && !n.lead) throw jsonError("Malformed JSON: Expected '{' at the beginning of Map");
      const keyType = (type.args[0]?.name ?? '').toLowerCase();
      if (!['string', 'id', 'integer'].includes(keyType)) return unsupported();
      if (n.k === 'num') throw shapeError(ctx, n, type, () => jsonError("Malformed JSON: Expected '{' at the beginning of Map"));
      if (n.k !== 'obj') return unsupported();
      const integerKey = (k: string, first: boolean): Value => {
        if (/^-?\d+$/.test(k) && Number(k) >= INT_MIN && Number(k) <= INT_MAX) return integer(Number(k));
        if (!first || n.lead || k.startsWith('+')) return unsupported();
        throw jsonError(`For input string: "${k}" at [line:1, column:2]`);
      };
      const out = ctx.construct(type, []);
      for (const [i, [k, v]] of [...n.entries].entries()) ctx.call(out, 'put', [keyType === 'integer' ? integerKey(k, i === 0) : string(k), member(ctx, v, type.args[1] ?? OBJECT, strict)]);
      return out;
    }
  }
  const abstract = abstractName(ctx, type);
  if (abstract !== undefined) return refuseAbstract(ctx, n, type, abstract);
  const dbResult = deserializeDatabaseResult(ctx, n, type);
  if (dbResult !== undefined) return dbResult;
  const approvalResult = deserializeApprovalResult(ctx, n, type);
  if (approvalResult !== undefined) return approvalResult;
  const invocableResult = deserializeInvocableResult(ctx, n, type);
  if (invocableResult !== undefined) return invocableResult;
  const describe = ctx.sobject(type.name);
  if (describe) {
    return deserializeSObject(ctx, n, type.name, strict, typed);
  }
  const enumType = ctx.enumType(type.name);
  if (enumType) return deserializeEnum(ctx, n, type, enumType, strict);
  const obj = ctx.blankObject(type);
  if (obj?.t !== 'Ref') return unsupported();
  if (n.k !== 'obj') throw shapeError(ctx, n, type, malformedObject);
  const fields = ctx.userFields(obj.v)!;
  for (const [k, v] of n.entries) {
    const f = fields.find((x) => x.name.toLowerCase() === k.toLowerCase());
    if (!f || f.transient) {
      if (strict) throw jsonError(`Unknown field: ${ctx.userClass(type)!.name}.${k}`);
      continue;
    }
    f.set(typed(ctx, v, f.type, strict));
  }
  return obj;
}

export function typeOf(ctx: NativeContext, t: Value): ApexType {
  const denoted = t?.t === 'Ref' ? denotedType(t.v) : undefined;
  if (!denoted) throw new ApexException('System.NullPointerException', 'Attempt to de-reference a null object');
  return denoted;
}
