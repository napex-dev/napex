// Interpreter: value semantics — `+` with toString(), equality, hashCode, String.valueOf, truthiness.

import {
  NotImplementedError,
  defaultObjectString,
  nullPointer,
  string,
  toApexString,
  sameSecond,
  type ApexObject,
  blobOf,
  type Value,
} from '@napex/plugin-api';
import { binary, looseEquals } from '../ops.ts';
import { Interpreter, enumConstant, stringHash, typeOf } from '../interpreter.ts';
import { classOf } from './classes.ts';
import { stubString } from './stubs.ts';
import { nativeMethod, callNative, invoke } from './calls.ts';
import { findByArity } from './user-overloads.ts';

/** Arithmetic; `+` with a String operand concatenates using toString() overrides. */
export function arith(rt: Interpreter, op: '+' | '-' | '*' | '/', a: Value, b: Value): Value {
  if (op === '+' && (a?.t === 'String' || b?.t === 'String')) return string(stringify(rt, a) + stringify(rt, b));
  return binary(op, a, b);
}

/** Apex `==`: objects with an `equals(Object)` override are compared by it (case objects/011). */
export function equals(rt: Interpreter, a: Value, b: Value): boolean {
  if (a === null || b === null) return a === b;
  if (a.t !== 'Ref') return b.t === 'Ref' && a.t === 'String' && enumConstant(b.v) ? false : looseEquals(a, b);
  if (b.t === 'String' && enumConstant(a.v)) return false;
  // A Datetime's equals is to the second, `==` of two to the millisecond (case dates/116).
  if (sameSecond(a, b) === undefined) {
    const cls = classOf(rt, a.v);
    const eq = cls && findByArity(rt, cls, 'equals', 1);
    if (eq) return truthy(rt, invoke(rt, eq.m, [b], eq.owner, a.v));
    // Native classes with value equality, such as List (case collections/019).
    const native = nativeMethod(rt, a, 'equals', [b]);
    if (native) return truthy(rt, callNative(rt, native, a, [b], rt.here));
  }
  return looseEquals(a, b);
}

/** String.valueOf: `toString()` overrides first, then Apex's default object format. */
export function stringify(rt: Interpreter, v: Value): string {
  if (v?.t !== 'Ref') return toApexString(v);
  const constant = enumConstant(v.v);
  if (constant) return constant.name;
  const blob = blobOf(v);
  if (blob) return `Blob[${blob.length}]`;
  const stub = stubString(v.v, (x) => stringify(rt, x));
  if (stub !== undefined) return stub;
  const cls = classOf(rt, v.v);
  const ts = cls && findByArity(rt, cls, 'tostring', 0);
  if (ts) return toApexString(invoke(rt, ts.m, [], ts.owner, v.v));
  // The platform prints an object it is already printing as `(already output)` (objects/123).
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

/** The objects `stringify` is printing right now, to cut a cycle. */
const printing = new Set<object>();

/**
 * Apex hashCode(): a user override, then the native class's hashCode, then
 * identity. Primitive hashes follow Java where cheap (Integer, Boolean,
 * String); they decide bucketing only and are not checked against the org.
 */
export function hashCode(rt: Interpreter, v: Value): number {
  if (v === null) return 0;
  switch (v.t) {
    case 'Integer':
      return v.v;
    case 'Long':
      return Number(BigInt.asIntN(32, v.v ^ (v.v >> 32n)));
    case 'Boolean':
      return v.v ? 1231 : 1237;
    case 'String':
      return stringHash(v.v);
    case 'Double':
      return stringHash(String(v.v));
    case 'Decimal':
      return (Math.imul(31, stringHash(v.v.unscaled.toString())) + v.v.scale) | 0;
    case 'Ref': {
      const cls = classOf(rt, v.v);
      const user = cls && findByArity(rt, cls, 'hashcode', 0);
      const native = !user && nativeMethod(rt, v, 'hashCode', []);
      const h = user ? invoke(rt, user.m, [], user.owner, v.v) : native ? callNative(rt, native, v, [], rt.here) : undefined;
      if (h === undefined) return identityHash(rt, v.v);
      if (h === null) throw nullPointer();
      if (h.t !== 'Integer') throw new NotImplementedError(`hashCode() returning ${typeOf(h)}`, rt.here);
      return h.v;
    }
  }
}

export function identityHash(rt: Interpreter, obj: ApexObject): number {
  let h = rt.identityHashes.get(obj);
  if (h === undefined) {
    h = rt.nextIdentityHash++;
    rt.identityHashes.set(obj, h);
  }
  return h;
}

export function truthy(rt: Interpreter, v: Value): boolean {
  if (v === null) throw nullPointer();
  if (v.t !== 'Boolean') throw new NotImplementedError(`${v.t} used as a condition`);
  return v.v;
}
