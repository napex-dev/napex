// Static types: what the checker knows about an expression before it runs.

import type { SObjectDescribe } from '@napex/apex-model';
import type { UserClass } from '../classes/classes.ts';

export type StaticType =
  | { kind: 'unknown' }
  | { kind: 'null' }
  | { kind: 'void' }
  | { kind: 'named'; name: string; args: StaticType[]; user?: UserClass; sobject?: SObjectDescribe; childRecords?: true };

export type Named = Extract<StaticType, { kind: 'named' }>;

export const UNKNOWN: StaticType = { kind: 'unknown' };
export const NULL: StaticType = { kind: 'null' };
export const VOID: StaticType = { kind: 'void' };

export const named = (name: string, args: StaticType[] = [], user?: UserClass): StaticType =>
  user ? { kind: 'named', name, args, user } : { kind: 'named', name, args };

export const sobjectType = (d: SObjectDescribe): StaticType => ({ kind: 'named', name: d.name, args: [], sobject: d });

export function takesChildRecords(from: StaticType, to: StaticType): boolean {
  if (from.kind !== 'named' || to.kind !== 'named' || !from.childRecords) return false;
  const [record] = from.args;
  return isNamed(to, 'SObject') || (!!to.sobject && record?.kind === 'named' && to.name === record.name);
}

export const PRIMITIVES: Record<string, string> = {
  integer: 'Integer',
  long: 'Long',
  decimal: 'Decimal',
  double: 'Double',
  string: 'String',
  boolean: 'Boolean',
};

export const NUMERIC_RANK = ['Integer', 'Long', 'Decimal', 'Double'];

export function isPrimitive(t: StaticType): t is Extract<StaticType, { kind: 'named' }> {
  return t.kind === 'named' && !t.user && PRIMITIVES[t.name.toLowerCase()] === t.name;
}

export const isTextOrId = (t: StaticType): boolean => isNamed(t, 'String') || isNamed(t, 'Id');

export const isTextAndId = (a: StaticType, b: StaticType): boolean => isTextOrId(a) && isTextOrId(b) && !sameStatic(a, b);

export const refusesTextAndId = (to: Named): boolean => !to.user && (!!to.sobject || ['sobject', 'iterable'].includes(bareName(to).toLowerCase()));

const SEALED_SCALARS = new Set(['string', 'id', 'boolean', 'integer', 'long', 'decimal', 'double', 'date', 'datetime', 'time', 'blob', 'system.address', 'sobjectfield', 'sobjecttype']);

export function isScalar(t: StaticType): boolean {
  return t.kind === 'named' && !t.user && SEALED_SCALARS.has(t.name.toLowerCase());
}

const SCALAR_CONVERSIONS = new Set([
  'string>id',
  'id>string',
  'integer>long',
  'integer>decimal',
  'integer>double',
  'long>decimal',
  'long>double',
  'decimal>double',
  'double>decimal',
  'date>datetime',
]);

const scalarName = (name: string): string => {
  const key = name.toLowerCase().replace(/^schema\./, '');
  return key === 'address' ? 'system.address' : key;
};

export function refusedScalars(from: Extract<StaticType, { kind: 'named' }>, to: Extract<StaticType, { kind: 'named' }>): boolean {
  const a = scalarName(from.name);
  const b = scalarName(to.name);
  return a !== b && SEALED_SCALARS.has(a) && SEALED_SCALARS.has(b) && !SCALAR_CONVERSIONS.has(`${a}>${b}`);
}

export function numericRank(t: StaticType): number {
  return t.kind === 'named' && !t.user ? NUMERIC_RANK.indexOf(t.name) : -1;
}

export function isNamed(t: StaticType, name: string): boolean {
  return t.kind === 'named' && !t.user && t.name.toLowerCase() === name.toLowerCase();
}

export function formatStatic(t: StaticType): string {
  switch (t.kind) {
    case 'unknown':
      return 'Object';
    case 'null':
      return 'NULL';
    case 'void':
      return 'void';
    case 'named':
      if (!t.user && /^\w+Exception$/.test(t.name)) return `System.${t.name}`;
      return t.args.length ? `${/^(Iterable|Iterator|Comparator)$/.test(t.name) ? `System.${t.name}` : t.name}<${t.args.map(formatStatic).join(',')}>` : t.name;
  }
}

export const bareName = (t: Named): string => (t.user ? t.name : t.name.replace(/^\w+\./, ''));

export const isCollectionOrMap = (t: Named): boolean => !t.user && !!t.args.length && ['list', 'set', 'map'].includes(bareName(t).toLowerCase());

export function areNamesakes(a: StaticType, b: StaticType): boolean {
  if (a.kind !== 'named' || b.kind !== 'named' || a.user || b.user || bareName(a).toLowerCase() !== bareName(b).toLowerCase()) return false;
  if (a.args.length) return a.args.length === b.args.length && a.args.some((x, i) => areNamesakes(x, b.args[i]!));
  const spaces = [a, b].map((t) => (t.name.includes('.') ? t.name.slice(0, t.name.indexOf('.')).toLowerCase() : undefined));
  if (spaces.includes('system') && spaces.every(Boolean) && spaces[0] !== spaces[1]) return true;
  return !!a.sobject !== !!b.sobject && (a.sobject ? b : a).name.includes('.');
}

export function sameStatic(a: StaticType, b: StaticType): boolean {
  if (a.kind !== 'named' || b.kind !== 'named') return a.kind === b.kind && a.kind !== 'unknown';
  if (areNamesakes(a, b)) return false;
  return (
    bareName(a).toLowerCase() === bareName(b).toLowerCase() && a.args.length === b.args.length && a.args.every((x, i) => sameStatic(x, b.args[i]!))
  );
}
