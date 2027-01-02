// JSON.deserialize of one SObject field's value: the JSON forms the org takes for each field type, and a Gap for the rest (cases json/114, 166, 167, 169).

import {
  Decimal,
  NotImplementedError,
  boolean,
  decimal,
  fieldApexType,
  idOfAnyForm,
  string,
  systemError,
  type ApexType,
  type FieldDescribe,
  type NativeContext,
  type Value,
} from '@napex/apex-model';
import { jsonError } from '@napex/apex-values';
import type { Node } from '@napex/apex-values';
import { leadPlace, placeAfter } from './json-places.ts';
import { heldWhole, trimmed, typeNameOf, wrappedWhole, type Bits } from './json-whole.ts';

export type ReadValue = (ctx: NativeContext, n: Node, type: ApexType, strict: boolean) => Value;

export interface RowPlace {
  throughTree: boolean;
  polymorphic: boolean;
  below: 'no parent' | 'a parent' | 'a polymorphic parent' | 'a polymorphic parent in a tree';
}

const NO_PLACE = '[Source: N/A; line: -1, column: -1][line:-1, column:-1]';

function where(ctx: NativeContext, n: Node): string {
  if (!n.lead) throw new NotImplementedError('the position of a JSON value', ctx.loc);
  return leadPlace(n.lead);
}

function readWholeField(ctx: NativeContext, n: Extract<Node, { k: 'num' | 'str' }>, bits: Bits, { throughTree, below }: RowPlace): Value {
  const value = n.k === 'num' && throughTree ? wrappedWhole(n.text, bits) : n.k === 'str' && trimmed(n.v) === '' ? wrappedWhole('0', bits) : heldWhole(n, bits);
  if (value !== undefined) return value;
  if (below === 'a polymorphic parent in a tree') throw systemError();
  const text = n.k === 'num' ? n.text : n.v;
  const token = n.k === 'str' ? 'VALUE_STRING' : INTEGER.test(text) ? 'VALUE_NUMBER_INT' : 'VALUE_NUMBER_FLOAT';
  const found = below === 'a polymorphic parent' ? 'null value null' : `${token} value ${text}`;
  const place = throughTree ? NO_PLACE : n.k === 'num' ? placeAfter(n) : where(ctx, n);
  throw jsonError(`Cannot deserialize instance of ${below === 'no parent' ? typeNameOf(bits) : '<unknown>'} from ${found} or request may be missing a required field at ${place}`);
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
    case 'Long':
      if (n.k === 'num' || n.k === 'str') return readWholeField(ctx, n, type === 'Integer' ? 32 : 64, row);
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
