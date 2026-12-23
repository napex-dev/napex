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
  integer,
  long,
  string,
  type ApexType,
  type NativeContext,
  type Value,
} from '@napex/plugin-api';
import { deserializeDatabaseResult } from './json-results.ts';
import { deserializeApprovalResult } from './approval-results.ts';
import { deserializeInvocableResult } from './invocable-results.ts';
import { deserializeNamedSObject, deserializeSObject } from './json-sobject.ts';
import { deserializeTemporal } from './json-dates.ts';

import { at, jsonError } from './json-read.ts';
import type { Node } from './json.ts';

const INT_MIN = -(2 ** 31);
const INT_MAX = 2 ** 31 - 1;

/** A number as deserializeUntyped gives it: Integer, else Long, else Decimal (case json/004). */
function untypedNumber(text: string): Value {
  if (/^-?\d+$/.test(text)) {
    const b = BigInt(text);
    if (b >= BigInt(INT_MIN) && b <= BigInt(INT_MAX)) return integer(Number(b));
    if (b >= -(2n ** 63n) && b < 2n ** 63n) return long(b);
  }
  return decimal(parseDecimal(text));
}

/** `1.50` keeps its scale; `1e2` is 1 with scale -2, printed 1E+2 (case json/004). */
export function parseDecimal(text: string): Decimal {
  const m = /^(-?\d+(?:\.\d+)?)(?:[eE]([+-]?\d+))?$/.exec(text)!;
  const base = Decimal.parse(m[1]!);
  const exp = Number(m[2] ?? 0);
  return new Decimal(base.unscaled, base.scale - exp);
}

const OBJECT: ApexType = { name: 'Object', args: [] };
const STRING: ApexType = { name: 'String', args: [] };

export function untyped(ctx: NativeContext, n: Node): Value {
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
      const list = ctx.construct({ name: 'List', args: [OBJECT] }, []);
      for (const x of n.items) ctx.call(list, 'add', [untyped(ctx, x)]);
      return list;
    }
    case 'obj': {
      const map = ctx.construct({ name: 'Map', args: [STRING, OBJECT] }, []);
      for (const [k, v] of n.entries) ctx.call(map, 'put', [string(k), untyped(ctx, v)]);
      return map;
    }
  }
}

// ---------- Typed ----------

/**
 * The error for a value of the wrong shape (cases json/013-015, tests/Tst_JsonInner): at the top
 * it is "Malformed JSON"; inside another value it names the type and where the parser stood.
 */
function shapeError(ctx: NativeContext, n: Node, expected: ApexType, top: () => ApexException): ApexException {
  if (!n.lead) return top();
  const { ch, i, src } = n.lead;
  if (src.includes('\n')) throw new NotImplementedError('a shape error in JSON of several lines', ctx.loc);
  const where = at(src, ch === ',' ? i - 1 : i);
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
      found = 'null at ';
      break;
    case 'bool':
      found = `${n.v} at `;
      break;
    default:
      throw new NotImplementedError('a shape error at this value', ctx.loc);
  }
  return jsonError(`Expected ${formatType(expected)} but found ${found}${where}`);
}

const malformedObject = () => jsonError("Malformed JSON: Expected '{' at the beginning of object");

/** A node read as an Apex type; text that went wrong inside it is an error once the values before it are read (case json/026). */
export function typed(ctx: NativeContext, n: Node, type: ApexType, strict: boolean): Value {
  const value = typedValue(ctx, n, type, strict);
  if ((n.k === 'obj' || n.k === 'arr') && n.fail) throw n.fail;
  return value;
}

function typedValue(ctx: NativeContext, n: Node, type: ApexType, strict: boolean): Value {
  if (n.k === 'null') return null;
  const name = type.name.toLowerCase().replace(/^system\./, '');
  const unsupported = (): never => {
    throw new NotImplementedError(`JSON.deserialize of ${n.k === 'obj' ? 'an object' : n.k === 'arr' ? 'an array' : `a ${n.k}`} into ${formatType(type)}`, ctx.loc);
  };
  switch (name) {
    case 'object':
      throw jsonError('Apex Type unsupported in JSON: Object');
    case 'sobject':
      return deserializeNamedSObject(ctx, n, strict, typed);
    case 'string':
    case 'id':
      if (n.k === 'obj' || (n.k === 'arr' && name === 'string')) throw jsonError('Illegal value for primitive'); // cases json/014, 023
      if (name === 'string' && n.k === 'num') return string(n.text); // a number or boolean reads as its text (case json/023)
      if (name === 'string' && n.k === 'bool') return string(String(n.v));
      return n.k === 'str' ? string(n.v) : unsupported();
    case 'blob': {
      // A bare Blob, one in a Map or a List is its base64 text (case json/037).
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
      // A text that is no number, inside an object, is an Integer's NumberFormatException with the place of the value's separator (case json/012). The other types are unrecorded.
      if (name === 'integer' && n.k === 'str' && n.lead && !n.lead.src.includes('\n') && /^[a-z]+$/i.test(n.v)) throw jsonError(`For input string: "${n.v}" at ${at(n.lead.src, n.lead.ch === ',' ? n.lead.i - 1 : n.lead.i)}`);
      // A number in quotes is read as one (case json/006).
      const text = n.k === 'num' ? n.text : n.k === 'str' && /^-?\d+(\.\d+)?$/.test(n.v) ? n.v : unsupported();
      if (name === 'decimal') return decimal(parseDecimal(text));
      if (name === 'double') return double(Number(text));
      if (!/^-?\d+$/.test(text)) return unsupported();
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
      for (const x of n.items) ctx.call(out, 'add', [typed(ctx, x, type.args[0] ?? OBJECT, strict)]);
      return out;
    }
    case 'map': {
      if (n.k !== 'obj') return unsupported();
      // The keys are the object's names, read as text, as Ids (case json/051) or as Integers (case json/113).
      const keyType = (type.args[0]?.name ?? '').toLowerCase();
      if (!['string', 'id', 'integer'].includes(keyType)) return unsupported();
      const integerKey = (k: string, first: boolean): Value => {
        if (/^-?\d+$/.test(k) && Number(k) >= INT_MIN && Number(k) <= INT_MAX) return integer(Number(k));
        // Only the place of a top-level object's first name is recorded.
        if (!first || n.lead || k.startsWith('+')) return unsupported();
        throw jsonError(`For input string: "${k}" at [line:1, column:2]`);
      };
      const out = ctx.construct(type, []);
      for (const [i, [k, v]] of [...n.entries].entries()) ctx.call(out, 'put', [keyType === 'integer' ? integerKey(k, i === 0) : string(k), typed(ctx, v, type.args[1] ?? OBJECT, strict)]);
      return out;
    }
  }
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
  if (n.k === 'str') {
    const constant = ctx.userEnumValue(type.name, n.v);
    if (constant) return constant;
  }
  const obj = ctx.blankObject(type);
  if (obj?.t !== 'Ref') return unsupported();
  if (n.k !== 'obj') throw shapeError(ctx, n, type, malformedObject);
  const fields = ctx.userFields(obj.v)!;
  for (const [k, v] of n.entries) {
    const f = fields.find((x) => x.name.toLowerCase() === k.toLowerCase());
    if (!f || f.transient) {
      if (strict) throw jsonError(`Unknown field: ${simpleName(type)}.${k}`);
      continue;
    }
    f.set(typed(ctx, v, f.type, strict));
  }
  return obj;
}

const simpleName = (t: ApexType) => t.name.slice(t.name.lastIndexOf('.') + 1);

export function typeOf(ctx: NativeContext, t: Value): ApexType {
  const denoted = t?.t === 'Ref' ? denotedType(t.v) : undefined;
  if (!denoted) throw new ApexException('System.NullPointerException', 'Attempt to de-reference a null object'); // case json/018
  return denoted;
}
