// What a literal in the source denotes, and what a value says of itself.

import type * as A from '@napex/apex-parser';
import { type ApexObject, Decimal, type Value, decimal, double, integer, long, typeNameOf, string, boolean } from '@napex/apex-model';

export interface EnumConstant {
  name: string;
  ordinal: number;
}

export function enumConstant(obj: ApexObject): EnumConstant | undefined {
  const n = obj.native as Partial<EnumConstant> | undefined;
  return n && typeof n.name === 'string' && typeof n.ordinal === 'number' ? (n as EnumConstant) : undefined;
}

export function typeOf(v: Value): string {
  return v === null ? 'null' : typeNameOf(v);
}

export function literal(e: A.Literal): Value {
  switch (e.type) {
    case 'Integer':
      return integer(Number(e.value));
    case 'Long':
      return long(BigInt(e.value as string));
    case 'Decimal':
      return decimal(Decimal.parse(e.value as string));
    case 'Double':
      return double(Number(e.value));
    case 'String':
      return string(e.value as string);
    case 'Boolean':
      return boolean(e.value as boolean);
    case 'Null':
      return null;
  }
}
