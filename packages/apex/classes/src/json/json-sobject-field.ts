// JSON.deserialize of one SObject field's value: the JSON forms the org takes for each field type, and a Gap for the rest (case json/114).

import {
  Decimal,
  NotImplementedError,
  boolean,
  decimal,
  fieldApexType,
  integer,
  string,
  type ApexType,
  type FieldDescribe,
  type NativeContext,
  type Value,
} from '@napex/apex-model';
import { at, jsonError } from '@napex/apex-values';
import type { Node } from '@napex/apex-values';

export type ReadValue = (ctx: NativeContext, n: Node, type: ApexType, strict: boolean) => Value;

function where(ctx: NativeContext, n: Node): string {
  if (!n.lead || n.lead.src.includes('\n')) throw new NotImplementedError('the position of a JSON value', ctx.loc);
  return at(n.lead.src, n.lead.ch === ',' ? n.lead.i - 1 : n.lead.i);
}

const TEMPORAL: Record<string, RegExp> = {
  time: /^\d\d:\d\d:\d\d(\.\d+)?Z?$/,
  date: /^\d{4}-\d\d-\d\d$/,
  datetime: /^\d{4}-\d\d-\d\d(T\d\d:\d\d:\d\d(\.\d+)?(Z|[+-]\d\d:?\d\d)?)?$/,
};

const INTEGER = /^-?\d+$/;
const NUMBER = /^-?\d+(\.\d+)?$/;

export function readSObjectField(ctx: NativeContext, n: Node, field: FieldDescribe, strict: boolean, read: ReadValue): Value {
  const type = fieldApexType(field);
  const value = () => read(ctx, n, { name: type, args: [] }, strict);
  if (n.k === 'null') return value();
  const gap = () => new NotImplementedError(`JSON.deserialize of ${n.k === 'str' ? `the text '${n.v}'` : `a JSON ${n.k}`} into the ${field.type} field ${field.name}`, ctx.loc);
  switch (field.type) {
    case 'location':
    case 'address':
      throw gap();
    case 'reference':
      if (n.k === 'str') return string(n.v);
      if (n.k === 'num') return string(n.text);
      if (n.k === 'bool') return string(String(n.v));
      throw jsonError(`Cannot deserialize instance of reference from START_${n.k === 'obj' ? 'OBJECT value { or request may be missing a required field at ' : 'ARRAY value '}${where(ctx, n)}`);
    case 'time':
    case 'date':
    case 'datetime':
      if (n.k === 'str' && field.type === 'datetime' && n.v === '') return null;
      if (n.k === 'str' && TEMPORAL[field.type]!.test(n.v)) return value();
      throw gap();
  }
  switch (type) {
    case 'String':
      if (n.k === 'str') return value();
      if (n.k === 'num') return string(n.text);
      if (n.k === 'bool') return string(String(n.v));
      if (field.type !== 'string' && field.type !== 'picklist') throw gap();
      throw jsonError(`Cannot deserialize instance of ${field.type} from START_${n.k === 'obj' ? 'OBJECT value { or request may be missing a required field at ' : 'ARRAY value '}${where(ctx, n)}`);
    case 'Boolean':
      if (n.k === 'bool') return value();
      if (n.k === 'str' && (n.v === 'true' || n.v === 'false' || n.v === '')) return boolean(n.v === 'true');
      throw gap();
    case 'Integer':
      if (n.k === 'num') return INTEGER.test(n.text) ? value() : integer(Math.trunc(Number(n.text)));
      if (n.k === 'str' && n.v === '') return integer(0);
      if (n.k === 'str' && INTEGER.test(n.v) && Math.abs(Number(n.v)) <= 2147483647) return value();
      if (n.k === 'str') throw jsonError(`Cannot deserialize instance of int from VALUE_STRING value ${n.v} or request may be missing a required field at ${where(ctx, n)}`);
      throw gap();
    case 'Decimal':
      if (n.k === 'num') return decimal(Decimal.fromDouble(Number(n.text)));
      if (n.k === 'str' && n.v === '') return decimal(Decimal.parse('0.0'));
      if (n.k === 'str' && NUMBER.test(n.v)) return value();
      throw gap();
    default:
      return value();
  }
}
