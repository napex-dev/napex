// How Apex writes a type, and which primitive a value conforms to.

import type * as A from '@napex/apex-parser';
import type { ApexType, Value } from '@napex/apex-model';

export function sameType(a: ApexType | undefined, b: ApexType | undefined): boolean {
  if (!a || !b) return a === b;
  return a.name.toLowerCase() === b.name.toLowerCase() && a.args.length === b.args.length && a.args.every((x, i) => sameType(x, b.args[i]));
}

export function formatTypeTight(t: ApexType): string {
  return t.args.length ? `${t.name}<${t.args.map(formatTypeTight).join(',')}>` : t.name;
}

export function anyType(loc: A.Loc): A.TypeRef {
  return { name: 'Object', args: [], loc };
}

export const PRIMITIVE_NAMES: Record<string, true> = { integer: true, long: true, decimal: true, double: true, string: true, boolean: true, id: true };

export const PRIMITIVE_CONFORMS: Record<Exclude<Value, null>['t'], string[]> = {
  Integer: ['integer', 'long', 'decimal', 'double'],
  Long: ['long', 'decimal', 'double'],
  Decimal: ['decimal', 'double'],
  Double: ['double', 'decimal'],
  String: ['string'],
  Boolean: ['boolean'],
  Ref: [],
};
