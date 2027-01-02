// Interpreter: conversion — a value as a slot of a written type holds it.

import type * as A from '@napex/apex-parser';
import { ApexException, asString, datetimeOfDate, toId, type Value } from '@napex/apex-model';
import type { UserClass } from '@napex/apex-type-checker';
import { formatTypeTight } from '../program/type-names.ts';
import { coerce } from '../operators/ops.ts';
import { conforms, knownType, onlyRow } from './typing.ts';
import { sobjectType } from '../program/classes.ts';
import { Program } from '../program/program.ts';

export type Converter = (program: Program, v: Value) => Value;

const converters = new Map<string, Converter>();

export function converter(typeName: string): Converter {
  let made = converters.get(typeName);
  if (!made) converters.set(typeName, (made = makeConverter(typeName)));
  return made;
}

function makeConverter(typeName: string): Converter {
  const lower = typeName.toLowerCase();
  const bare = lower.replace(/^system\./, '');
  const takesId = bare === 'id';
  const takesString = bare === 'string';
  const takesDatetime = bare === 'datetime';
  const takesNumber = lower === 'long' || lower === 'decimal' || lower === 'double';
  return (program, v) => {
    if (v === null) return null;
    switch (v.t) {
      case 'Ref':
        if (v.v.queryResult) {
          if (lower === 'sobject' || sobjectType(program, typeName)) return onlyRow(v.v);
          v.v.queryResult = false;
        }
        return takesDatetime ? (datetimeOfDate(v) ?? v) : v;
      case 'String': {
        if (!takesId) return takesString ? asString(v) : v;
        return toId(v);
      }
      case 'Boolean':
        return v;
      default:
        return takesNumber ? coerce(v, typeName) : v;
    }
  };
}

export const convert = (program: Program, v: Value, typeName: string): Value => converter(typeName)(program, v);

export const asElement = (given: Value, converted: Value): Value => (given?.t === 'String' && !given.id ? asString(converted) : converted);

export function slotConverter(type: A.TypeRef): (program: Program, v: Value, owner: UserClass | undefined) => Value {
  const plain = converter(type.name);
  if (type.args.length !== 1) return plain;
  return (program, v, owner) => {
    if (v?.t === 'Ref' && v.v.queryResult && program.natives.findClass(type.name)?.name.toLowerCase() === 'list' && !conforms(program, v, type, owner)) {
      throw new ApexException('System.TypeException', `Invalid conversion from runtime type ${formatTypeTight(v.v.type)} to ${formatTypeTight(knownType(program, type, owner))}`);
    }
    return plain(program, v);
  };
}
