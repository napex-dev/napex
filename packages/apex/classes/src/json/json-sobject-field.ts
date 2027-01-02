// JSON.deserialize of one SObject field's value: the JSON forms the org takes for each field type, and a Gap for the rest (case json/114).

import {
  Decimal,
  NotImplementedError,
  boolean,
  decimal,
  fieldApexType,
  idOfAnyForm,
  integer,
  string,
  wholeOfDouble,
  type ApexType,
  type FieldDescribe,
  type NativeContext,
  type Value,
} from '@napex/apex-model';
import { jsonError } from '@napex/apex-values';
import type { Node } from '@napex/apex-values';
import { leadPlace, placeAfter } from './json-places.ts';
import { holds, truncatedDouble } from './json-whole.ts';

export type ReadValue = (ctx: NativeContext, n: Node, type: ApexType, strict: boolean) => Value;

export interface RowPlace {
  tree: boolean;
  polymorphic: boolean;
  refusedAs?: 'field' | 'unknown' | 'nothing';
}

const NO_PLACE = '[Source: N/A; line: -1, column: -1][line:-1, column:-1]';

function where(ctx: NativeContext, n: Node): string {
  if (!n.lead) throw new NotImplementedError('the position of a JSON value', ctx.loc);
  return leadPlace(n.lead);
}

function readInteger(ctx: NativeContext, n: Extract<Node, { k: 'num' | 'str' }>, field: FieldDescribe, row: RowPlace): Value {
  const text = n.k === 'num' ? n.text : n.v;
  if (text === '') return integer(0);
  const exact = INTEGER.test(text) ? BigInt(text) : undefined;
  if (n.k === 'num' && row.tree) return integer(Number(exact === undefined ? wholeOfDouble(Number(text), 32) : BigInt.asIntN(32, exact)));
  const whole = exact ?? (n.k === 'num' ? truncatedDouble(text, 32) : undefined);
  if (whole !== undefined && holds(whole, 32)) return integer(Number(whole));
  if (!row.refusedAs) throw new NotImplementedError(`JSON.deserialize of ${text} into ${field.name} of a record this deep in others`, ctx.loc);
  const token = n.k === 'str' ? 'VALUE_STRING' : exact === undefined ? 'VALUE_NUMBER_FLOAT' : 'VALUE_NUMBER_INT';
  const found = row.refusedAs === 'nothing' ? 'null value null' : `${token} value ${text}`;
  const place = row.tree ? NO_PLACE : n.k === 'num' ? placeAfter(n) : where(ctx, n);
  throw jsonError(`Cannot deserialize instance of ${row.refusedAs === 'field' ? 'int' : '<unknown>'} from ${found} or request may be missing a required field at ${place}`);
}

const TEMPORAL: Record<string, RegExp> = {
  time: /^\d\d:\d\d:\d\d(\.\d+)?Z?$/,
  date: /^\d{4}-\d\d-\d\d$/,
  datetime: /^\d{4}-\d\d-\d\d(T\d\d:\d\d:\d\d(\.\d+)?(Z|[+-]\d\d:?\d\d)?)?$/,
};

const INTEGER = /^-?\d+$/;
const NUMBER = /^-?\d+(\.\d+)?$/;

export function readSObjectField(ctx: NativeContext, n: Node, field: FieldDescribe, strict: boolean, read: ReadValue, row: RowPlace): Value {
  const type = fieldApexType(field);
  const value = () => read(ctx, n, { name: type, args: [] }, strict);
  if (n.k === 'null') return value();
  const gap = () => new NotImplementedError(`JSON.deserialize of ${n.k === 'str' ? `the text '${n.v}'` : `a JSON ${n.k}`} into the ${field.type} field ${field.name}`, ctx.loc);
  switch (field.type) {
    case 'location':
    case 'address':
      throw gap();
    case 'id':
    case 'reference':
      if (n.k === 'str') return string(idOfAnyForm(n.v));
      if (n.k === 'num') return string(idOfAnyForm(n.text));
      if (n.k === 'bool') return string(String(n.v));
      throw jsonError(`Cannot deserialize instance of ${field.type} from START_${n.k === 'obj' ? 'OBJECT value { or request may be missing a required field at ' : 'ARRAY value '}${where(ctx, n)}`);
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
      if (n.k === 'num' || n.k === 'str') return readInteger(ctx, n, field, row);
      throw gap();
    case 'Long': {
      const text = n.k === 'num' ? n.text : n.k === 'str' ? n.v : '';
      if (INTEGER.test(text) && holds(BigInt(text), 64)) return value();
      throw gap();
    }
    case 'Decimal':
      if (n.k === 'num') return decimal(Decimal.fromDouble(Number(n.text)));
      if (n.k === 'str' && n.v === '') return decimal(Decimal.parse('0.0'));
      if (n.k === 'str' && NUMBER.test(n.v)) return value();
      throw gap();
    default:
      return value();
  }
}
