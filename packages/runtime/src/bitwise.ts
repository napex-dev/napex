// Bitwise operators & | ^ << >> >>> and ~ on Integer, Long and Boolean (case ops/100).

import { SHIFT_OPS, type BitwiseOp } from '@napex/parser';
import { NotImplementedError, boolean, integer, long, nullPointer, type Value } from '@napex/plugin-api';


const kind = (v: NonNullable<Value>): string => v.t;

/** `~x`: Integer and Long only. */
export function bitwiseNot(v: Value): Value {
  if (v === null) throw nullPointer();
  if (v.t === 'Integer') return integer(~v.v);
  if (v.t === 'Long') return long(BigInt.asIntN(64, ~v.v));
  throw new NotImplementedError(`operator ~ on ${kind(v)}`);
}

export function bitwise(op: BitwiseOp, a: Value, b: Value): Value {
  if (a === null || b === null) throw nullPointer();
  if (a.t === 'Boolean' && b.t === 'Boolean' && (op === '&' || op === '|' || op === '^')) {
    return boolean(op === '&' ? a.v && b.v : op === '|' ? a.v || b.v : a.v !== b.v);
  }
  const shift = SHIFT_OPS.includes(op);
  if (a.t === 'Integer' && b.t === 'Integer') return integer(int32(op, a.v, b.v));
  if (a.t === 'Long' && (b.t === 'Integer' || (b.t === 'Long' && !shift))) {
    return long(int64(op, a.v, BigInt(b.v)));
  }
  throw new NotImplementedError(`operator ${op} on ${kind(a)} and ${kind(b)}`);
}

/** Java's int operators: the shift count uses its low 5 bits. */
function int32(op: BitwiseOp, x: number, y: number): number {
  switch (op) {
    case '&':
      return x & y;
    case '|':
      return x | y;
    case '^':
      return x ^ y;
    case '<<':
      return x << y;
    case '>>':
      return x >> y;
    case '>>>':
      return (x >>> y) | 0;
  }
}

/** Java's long operators: the shift count uses its low 6 bits. */
function int64(op: BitwiseOp, x: bigint, y: bigint): bigint {
  const n = y & 63n;
  switch (op) {
    case '&':
      return x & y;
    case '|':
      return x | y;
    case '^':
      return x ^ y;
    case '<<':
      return BigInt.asIntN(64, x << n);
    case '>>':
      return x >> n;
    case '>>>':
      return BigInt.asIntN(64, BigInt.asUintN(64, x) >> n);
  }
}
