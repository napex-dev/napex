// Interpreter: value semantics — `+` with toString(), equality, hashCode, String.valueOf, truthiness.

import type { Run } from '../run/run.ts';
import { holdsNaN, NotImplementedError, defaultObjectString, nullPointer, string, toApexString, sameSecond, blobOf, type Value, javaHash, enumConstant, nullArgumentAt, sameBoxed, denotedType, formatType, sobjectOf, type ApexObject } from '@napex/apex-model';
import { binary, isNumber, looseEquals } from './ops.ts';
import { typeOf } from './literals.ts';
import { classOf, enumName, hasPlainName, isException } from '../program/classes.ts';
import { stubString } from '../calls/stubs.ts';
import { nativeMethod, callNative, invoke } from '../calls/frames.ts';
import { findByArity, findEqualsObject } from '../program/dispatch.ts';
import { spellOutIds } from '@napex/apex-values';

export function joined(rt: Run, text: string): Value {
  rt.allocate(text.length);
  return string(text);
}

export function arith(rt: Run, op: '+' | '-' | '*' | '/', a: Value, b: Value): Value {
  if (op === '+' && (a?.t === 'String' || b?.t === 'String')) return joined(rt, stringify(rt, a) + stringify(rt, b));
  return binary(op, a, b);
}

export function equals(rt: Run, a: Value, b: Value): boolean {
  if (a === null || b === null) return a === b;
  if (a.t !== 'Ref') return b.t === 'Ref' && a.t === 'String' && enumConstant(b.v) ? false : looseEquals(a, b);
  if (b.t === 'String' && enumConstant(a.v)) return false;
  spellOutIds(a);
  spellOutIds(b);
  return (sameSecond(a, b) === undefined ? equalsMethod(rt, a, b) : undefined) ?? looseEquals(a, b);
}

export function numberObjectEquals(rt: Run, a: Value, b: Value): boolean | undefined {
  const other = isNumber(a) && b?.t === 'Ref' ? b : isNumber(b) && a?.t === 'Ref' ? a : undefined;
  if (other?.t !== 'Ref') return undefined;
  const cls = classOf(rt.program, other.v);
  if (!cls && !isRecordedBesideNumbers(rt, other.v)) throw new NotImplementedError(`== between a number and a ${typeOf(other)}`, rt.here);
  const own = cls && other === a && findEqualsObject(rt.program, cls);
  return own ? truthy(rt, invoke(rt, own.m, [b], own.owner, other.v)) : false;
}

const RECORDED_BESIDE_NUMBERS = new Set(
  [
    'List Set Map Date Datetime Time Blob Type SelectOption Version HttpRequest HttpResponse PageReference Url Pattern Matcher UUID TimeZone',
    'System.Location SObjectType SObjectField Schema.DescribeSObjectResult Schema.DescribeFieldResult Schema.PicklistEntry Schema.RecordTypeInfo',
    'Schema.ChildRelationship Database.SaveResult Database.Error Database.QueryLocator Savepoint JSONGenerator JSONParser XmlStreamWriter',
    'dom.Document RestRequest RestResponse SingleEmailMessage',
  ].flatMap((line) => line.split(' ')),
);

const isRecordedBesideNumbers = (rt: Run, obj: ApexObject): boolean =>
  RECORDED_BESIDE_NUMBERS.has(obj.type.name) || !!sobjectOf(obj) || !!enumConstant(obj) || rt.program.natives.findClass(obj.type.name)?.superclass === 'Exception';

export function equalsMethod(rt: Run, a: Value, b: Value): boolean | undefined {
  if (a?.t !== 'Ref') return undefined;
  const own = ownEquals(rt, a.v, b);
  if (own !== undefined) return own;
  const native = nativeMethod(rt, a, 'equals', [b]);
  return native && truthy(rt, callNative(rt, native, a, [b], rt.here));
}

function ownEquals(rt: Run, self: ApexObject, other: Value): boolean | undefined {
  const cls = classOf(rt.program, self);
  const own = cls && findByArity(rt.program, cls, 'equals', 1);
  return own && truthy(rt, invoke(rt, own.m, [other], own.owner, self));
}

export function systemEquals(rt: Run, a: Value, b: Value): boolean {
  if (a === null) throw nullArgumentAt(1);
  if (b === null) return a.t === 'Ref' && (ownEquals(rt, a.v, b) ?? false);
  if (a.t === 'Double' && isNumber(b)) return Object.is(a.v, b.t === 'Decimal' ? b.v.toNumber() : Number(b.v));
  if (a.t === 'String' && b.t === 'String' && differByCapitals(a.v, b.v)) throw new NotImplementedError('System.equals of texts equal in capitals only', rt.here);
  refuseUnrecorded(rt, a, 'equals', [b]);
  if (holdsNaN(a) || holdsNaN(b)) return holdsNaN(a) && holdsNaN(b);
  return sameBoxed(a, b) ?? equals(rt, a, b);
}

export function systemHashCode(rt: Run, v: Value): number {
  if (v === null) throw nullArgumentAt(1);
  if (v.t === 'Decimal') return javaDoubleHash(holdsNaN(v) ? NaN : v.v.toNumber());
  refuseUnrecorded(rt, v, 'hashCode', []);
  const type = v.t === 'Ref' ? denotedType(v.v) : undefined;
  if (type && !hasPlainName(rt.program, type)) throw new NotImplementedError(`System.hashCode of the Type ${formatType(type)}`, rt.here);
  return hashCode(rt, v);
}

const differByCapitals = (a: string, b: string): boolean => a.toLowerCase() !== b.toLowerCase() && a.toUpperCase() === b.toUpperCase();

function refuseUnrecorded(rt: Run, v: Exclude<Value, null>, method: string, args: Value[]): void {
  if (v.t !== 'Ref' || classOf(rt.program, v.v) || enumConstant(v.v) || nativeMethod(rt, v, method, args)) return;
  throw new NotImplementedError(`System.${method} of a ${typeOf(v)}`, rt.here);
}

export function stringify(rt: Run, v: Value): string {
  if (v?.t !== 'Ref') return toApexString(v);
  const constant = enumConstant(v.v);
  if (constant) return constant.name;
  const blob = blobOf(v);
  if (blob) return `Blob[${blob.length}]`;
  const stub = stubString(v.v, (x) => stringify(rt, x));
  if (stub !== undefined) return stub;
  const cls = classOf(rt.program, v.v);
  const ts = cls && findByArity(rt.program, cls, 'tostring', 0);
  if (ts) {
    const own = toApexString(invoke(rt, ts.m, [], ts.owner, v.v));
    return isException(rt.program, cls) ? `${own}: ${toApexString(rawMessage(rt, v))}` : own;
  }
  if (printing.has(v.v)) return '(already output)';
  printing.add(v.v);
  try {
    const native = nativeMethod(rt, v, 'toString', []);
    if (native) return toApexString(callNative(rt, native, v, [], rt.here));
    return defaultObjectString(v.v, (x) => stringify(rt, x));
  } finally {
    printing.delete(v.v);
  }
}

const printing = new Set<object>();

function rawMessage(rt: Run, v: Value & { t: 'Ref' }): Value {
  return callNative(rt, nativeMethod(rt, v, 'getMessage', [])!, v, [], rt.here);
}

export function hashCode(rt: Run, v: Value): number {
  if (v === null) return 0;
  switch (v.t) {
    case 'Integer':
      return v.v;
    case 'Long':
      return Number(BigInt.asIntN(32, v.v ^ (v.v >> 32n)));
    case 'Boolean':
      return v.v ? 1231 : 1237;
    case 'String':
      return javaHash(v.v);
    case 'Double':
      return javaDoubleHash(v.v);
    case 'Decimal':
      if (holdsNaN(v)) return javaDoubleHash(NaN);
      return (Math.imul(31, javaBigIntegerHash(v.v.unscaled)) + v.v.scale) | 0;
    case 'Ref': {
      const constant = enumConstant(v.v);
      if (constant) return enumHash(enumName(rt.program, v.v, rt.here), constant.ordinal);
      const cls = classOf(rt.program, v.v);
      const user = cls && findByArity(rt.program, cls, 'hashcode', 0);
      const native = !user && nativeMethod(rt, v, 'hashCode', []);
      const h = user ? invoke(rt, user.m, [], user.owner, v.v) : native ? callNative(rt, native, v, [], rt.here) : undefined;
      if (h === undefined) return rt.identityHash(v.v);
      if (h === null) throw nullPointer();
      if (h.t !== 'Integer') throw new NotImplementedError(`hashCode() returning ${typeOf(h)}`, rt.here);
      return h.v;
    }
  }
}

const enumHash = (name: string, ordinal: number): number => (Math.imul(31, 31 + javaHash(name)) + ordinal) | 0;

function javaDoubleHash(value: number): number {
  const bits = new DataView(new ArrayBuffer(8));
  bits.setFloat64(0, value);
  return bits.getInt32(0) ^ bits.getInt32(4);
}

function javaBigIntegerHash(value: bigint): number {
  const sign = value < 0n ? -1 : 1;
  const hex = (value < 0n ? -value : value).toString(16);
  const words = hex.padStart(Math.ceil(hex.length / 8) * 8, '0').match(/.{8}/g)!;
  return Math.imul(words.reduce((h, w) => (Math.imul(31, h) + parseInt(w, 16)) | 0, 0), sign);
}

export function truthy(rt: Run, v: Value): boolean {
  if (v === null) throw nullPointer();
  if (v.t !== 'Boolean') throw new NotImplementedError(`${v.t} used as a condition`);
  return v.v;
}
