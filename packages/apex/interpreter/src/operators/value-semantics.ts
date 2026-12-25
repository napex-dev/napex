// Interpreter: value semantics — `+` with toString(), equality, hashCode, String.valueOf, truthiness.

import type { Run } from '../run/run.ts';
import { NotImplementedError, defaultObjectString, nullPointer, string, toApexString, sameSecond, blobOf, type Value, javaHash } from '@napex/apex-model';
import { binary, looseEquals } from './ops.ts';
import { enumConstant, typeOf } from './literals.ts';
import { classOf } from '../program/classes.ts';
import { stubString } from '../calls/stubs.ts';
import { nativeMethod, callNative, invoke } from '../calls/frames.ts';
import { findByArity } from '../program/dispatch.ts';

export function arith(rt: Run, op: '+' | '-' | '*' | '/', a: Value, b: Value): Value {
  if (op === '+' && (a?.t === 'String' || b?.t === 'String')) return string(stringify(rt, a) + stringify(rt, b));
  return binary(op, a, b);
}

export function equals(rt: Run, a: Value, b: Value): boolean {
  if (a === null || b === null) return a === b;
  if (a.t !== 'Ref') return b.t === 'Ref' && a.t === 'String' && enumConstant(b.v) ? false : looseEquals(a, b);
  if (b.t === 'String' && enumConstant(a.v)) return false;
  if (sameSecond(a, b) === undefined) {
    const cls = classOf(rt.program, a.v);
    const eq = cls && findByArity(rt.program, cls, 'equals', 1);
    if (eq) return truthy(rt, invoke(rt, eq.m, [b], eq.owner, a.v));
    const native = nativeMethod(rt, a, 'equals', [b]);
    if (native) return truthy(rt, callNative(rt, native, a, [b], rt.here));
  }
  return looseEquals(a, b);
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
  if (ts) return toApexString(invoke(rt, ts.m, [], ts.owner, v.v));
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
      return (Math.imul(31, javaBigIntegerHash(v.v.unscaled)) + v.v.scale) | 0;
    case 'Ref': {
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
