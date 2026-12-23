// Interpreter: conversion — a value as a slot of a written type holds it.

import type * as A from '@napex/parser';
import { ApexException, datetimeOfDate, idFromText, string, type ApexObject, type Value } from '@napex/plugin-api';
import type { UserClass } from '@napex/types';
import { formatTypeTight, type Interpreter } from '../interpreter.ts';
import { coerce } from '../ops.ts';
import { conforms, knownType, sobjectType } from './typing.ts';

export type Converter = (rt: Interpreter, v: Value) => Value;

const converters = new Map<string, Converter>();

/** The conversion into a slot of the named type: numbers widen; a query result becomes its one row for an SObject slot. */
export function converter(typeName: string): Converter {
  let made = converters.get(typeName);
  if (!made) converters.set(typeName, (made = makeConverter(typeName)));
  return made;
}

function makeConverter(typeName: string): Converter {
  const lower = typeName.toLowerCase();
  const bare = lower.replace(/^system\./, '');
  const takesId = bare === 'id';
  const takesDatetime = bare === 'datetime';
  const takesNumber = lower === 'long' || lower === 'decimal' || lower === 'double';
  return (rt, v) => {
    if (v === null) return null;
    switch (v.t) {
      case 'Ref':
        if (v.v.queryResult) {
          if (lower === 'sobject' || sobjectType(rt, typeName)) return onlyRow(v.v);
          // Stored as a List, it is a List from here on.
          v.v.queryResult = false;
        }
        // A Date in a Datetime slot is the Datetime at its midnight, GMT (case dates/008).
        return takesDatetime ? (datetimeOfDate(v) ?? v) : v;
      case 'String': {
        // An Id slot holds the 18-character Id of a text (cases sobjects/053-058).
        if (!takesId) return v;
        const id = idFromText(v.v);
        return id === v.v ? v : string(id);
      }
      case 'Boolean':
        return v;
      default:
        return takesNumber ? coerce(v, typeName) : v;
    }
  };
}

/** The one row of a query result. */
export function onlyRow(list: ApexObject): Value {
  const rows = (list.native as { items: Value[] }).items;
  if (rows.length === 0) throw new ApexException('System.QueryException', 'List has no rows for assignment to SObject');
  if (rows.length > 1) throw new ApexException('System.QueryException', 'List has more than 1 row for assignment to SObject');
  return rows[0]!;
}

export const convert = (rt: Interpreter, v: Value, typeName: string): Value => converter(typeName)(rt, v);

/** A conversion into a slot of a written type: a query result is a List of its object, so a List slot of another SObject refuses it, even when empty (cases soql/077). */
export function slotConverter(type: A.TypeRef): (rt: Interpreter, v: Value, owner: UserClass | undefined) => Value {
  const plain = converter(type.name);
  if (type.args.length !== 1) return plain;
  return (rt, v, owner) => {
    if (v?.t === 'Ref' && v.v.queryResult && rt.natives.findClass(type.name)?.name.toLowerCase() === 'list' && !conforms(rt, v, type, owner)) {
      throw new ApexException('System.TypeException', `Invalid conversion from runtime type ${formatTypeTight(v.v.type)} to ${formatTypeTight(knownType(rt, type, owner))}`);
    }
    return plain(rt, v);
  };
}
