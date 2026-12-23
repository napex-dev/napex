// Static types: what the checker knows about an expression before it runs.

import type { SObjectDescribe } from '@napex/plugin-api';
import type { UserClass } from './classes.ts';

/**
 * `unknown` means the checker cannot tell (a gap in its knowledge, such as a
 * platform class the stdlib does not describe). It never causes a compile
 * error: the checker reports only what it is sure of.
 */
export type StaticType =
  | { kind: 'unknown' }
  | { kind: 'null' }
  | { kind: 'void' }
  /** Primitives and native classes by their canonical name ("Integer", "List"), user classes by qualified name. */
  | { kind: 'named'; name: string; args: StaticType[]; user?: UserClass; sobject?: SObjectDescribe };

export const UNKNOWN: StaticType = { kind: 'unknown' };
export const NULL: StaticType = { kind: 'null' };
export const VOID: StaticType = { kind: 'void' };

export const named = (name: string, args: StaticType[] = [], user?: UserClass): StaticType =>
  user ? { kind: 'named', name, args, user } : { kind: 'named', name, args };

/** An SObject type, with its describe from the mirror (docs/explanation/design/language.md). */
export const sobjectType = (d: SObjectDescribe): StaticType => ({ kind: 'named', name: d.name, args: [], sobject: d });

/** Primitive types by lowercase name, with their canonical spelling. */
export const PRIMITIVES: Record<string, string> = {
  integer: 'Integer',
  long: 'Long',
  decimal: 'Decimal',
  double: 'Double',
  string: 'String',
  boolean: 'Boolean',
};

/** Numeric types, narrowest first: arithmetic takes the wider operand's type. */
const NUMERIC_RANK = ['Integer', 'Long', 'Decimal', 'Double'];

export function isPrimitive(t: StaticType): t is Extract<StaticType, { kind: 'named' }> {
  return t.kind === 'named' && !t.user && PRIMITIVES[t.name.toLowerCase()] === t.name;
}

export function numericRank(t: StaticType): number {
  return t.kind === 'named' && !t.user ? NUMERIC_RANK.indexOf(t.name) : -1;
}

export function isNamed(t: StaticType, name: string): boolean {
  return t.kind === 'named' && !t.user && t.name.toLowerCase() === name.toLowerCase();
}

/** As compile errors print a type: "Integer", "List<String>", "NULL". */
export function formatStatic(t: StaticType): string {
  switch (t.kind) {
    case 'unknown':
      return 'Object';
    case 'null':
      return 'NULL';
    case 'void':
      return 'void';
    case 'named':
      return t.args.length ? `${t.name}<${t.args.map(formatStatic).join(',')}>` : t.name;
  }
}

/** A native type is one type with or without its namespace: `Schema.SObjectType` is `SObjectType` (inherit/036). */
const bareName = (t: Extract<StaticType, { kind: 'named' }>): string => (t.user ? t.name : t.name.replace(/^\w+\./, ''));

/** Whether one is an object and the other the class of its name, or both are the same collection of such: `Schema.Location` and `System.Location` (cases types/197-199). */
export function areNamesakes(a: StaticType, b: StaticType): boolean {
  if (a.kind !== 'named' || b.kind !== 'named' || a.user || b.user || bareName(a).toLowerCase() !== bareName(b).toLowerCase()) return false;
  if (a.args.length) return a.args.length === b.args.length && a.args.some((x, i) => areNamesakes(x, b.args[i]!));
  return !!a.sobject !== !!b.sobject && (a.sobject ? b : a).name.includes('.');
}

export function sameStatic(a: StaticType, b: StaticType): boolean {
  if (a.kind !== 'named' || b.kind !== 'named') return a.kind === b.kind && a.kind !== 'unknown';
  if (areNamesakes(a, b)) return false;
  return (
    bareName(a).toLowerCase() === bareName(b).toLowerCase() && a.args.length === b.args.length && a.args.every((x, i) => sameStatic(x, b.args[i]!))
  );
}
