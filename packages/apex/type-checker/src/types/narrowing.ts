// Checker: assignments and returns — whether the org refuses a value for a type, with what `assignable` leaves open for overloads refused for a value of a known type (cases compile/141, 153, 154, 157, 158, 159, 162, 200-208, 242, 243).

import type * as A from '@napex/apex-parser';
import type { Checker } from '../checker.ts';
import type { ClassTable, UserClass } from '../classes/classes.ts';
import { qualifiedName } from '../classes/qualified-name.ts';
import { kindOfValue, refusedKind } from './conversions.ts';
import { isNamed, isScalar, named, refusedScalars, type Named, type StaticType } from './static-type.ts';

interface Assignments {
  readonly types: WeakMap<A.Expr, StaticType>;
  readonly table: ClassTable;
  readonly choices: WeakMap<A.Expr, object>;
  assignable(from: StaticType, to: StaticType): 'yes' | 'no' | 'maybe';
  report(message: string, loc: A.Loc): void;
}

export function declaredByUser(ck: Assignments, value: A.Expr): boolean {
  switch (value.kind) {
    case 'Name':
    case 'New':
      return true;
    case 'Dot':
      return value.target.kind === 'This';
    case 'Index':
      return declaredByUser(ck, value.target);
    case 'Call': {
      const chosen = ck.choices.get(value);
      if (chosen && 'returnType' in chosen) return true;
      return value.name.toLowerCase() === 'get' && !!value.target && declaredByUser(ck, value.target);
    }
    default:
      return false;
  }
}

export function besideNull(ck: Assignments, value: A.Expr, type: StaticType): [A.Expr, StaticType] {
  if (value.kind !== 'Conditional' || type.kind !== 'unknown') return [value, type];
  const isNull = (e: A.Expr) => ck.types.get(e)?.kind === 'null';
  const other = isNull(value.else) ? value.then : isNull(value.then) ? value.else : undefined;
  return other ? [other, ck.types.get(other) ?? type] : [value, type];
}

const anySObject = (t: StaticType): boolean => isNamed(t, 'SObject') && t.kind === 'named' && !t.sobject;

const collectionOf = (t: StaticType): 'list' | 'set' | undefined =>
  t.kind === 'named' && !t.user && t.args.length === 1 ? (['list', 'set'] as const).find((c) => c === t.name.toLowerCase()) : undefined;

function refusedElement(ck: Checker, collection: 'list' | 'set', from: Named, to: Named): boolean {
  if (isScalar(from) && isScalar(to)) return collection === 'set' ? from.name !== to.name : refusedScalars(from, to);
  if (collection === 'set') return false;
  if (kindOfValue(ck, from) === 'exception') return refusedKind(ck, from, to);
  if (isNamed(from, 'Object')) return isScalar(to) || !!to.sobject || anySObject(to);
  return !!from.user && !!to.user && from.user !== to.user && ck.table.isSubtype(to.user, from.user);
}

function neverNarrows(ck: Checker, from: Named, to: Named): boolean {
  if (isNamed(from, 'Object')) return !isNamed(to, 'Object');
  return !(from.args.length && to.args.length) && refusedKind(ck, from, to);
}

function narrows(ck: Checker, from: StaticType, to: StaticType): boolean {
  if (from.kind === 'named' && to.kind === 'named' && neverNarrows(ck, from, to)) return true;
  if (anySObject(from)) return to.kind === 'named' && !!to.sobject;
  const collection = collectionOf(from);
  if (!collection || collectionOf(to) !== collection) return false;
  const [element, wanted] = [(from as Named).args[0]!, (to as Named).args[0]!];
  return element.kind === 'named' && wanted.kind === 'named' && refusedElement(ck, collection, element, wanted);
}

function addsToList(ck: Assignments, value: A.Expr): boolean {
  if (value.kind !== 'Call' || value.name.toLowerCase() !== 'add' || !value.target) return false;
  const target = ck.types.get(value.target);
  return !!target && collectionOf(target) === 'list';
}

export const trusted = (value: A.Expr): boolean =>
  value.kind !== 'Call' || !/^query(withbinds)?$/i.test(value.name) || !value.target || !/(^|\.)database$/i.test(qualifiedName(value.target) ?? '');

export const narrowsTrusted = (ck: Checker, value: A.Expr, from: StaticType, to: StaticType): boolean => to.kind === 'named' && trusted(value) && narrows(ck, from, to);

function refusesDeclaredValue(ck: Checker, value: A.Expr, from: StaticType, to: StaticType): boolean {
  if (to.kind !== 'named') return false;
  return from.kind === 'void' || narrowsTrusted(ck, value, from, to);
}

export function refusedType(ck: Checker, value: A.Expr, type: StaticType, to: StaticType): StaticType | undefined {
  const [held, from] = besideNull(ck, value, type);
  if (from.kind === 'void' && addsToList(ck, held)) return to.kind === 'named' && !isNamed(to, 'Object') ? named('Object') : undefined;
  return ck.assignable(from, to) === 'no' || refusesDeclaredValue(ck, held, from, to) ? from : undefined;
}

export function refuseUntypedCollection(ck: Assignments, t: A.TypeRef, from: UserClass | undefined): void {
  const written = t.name.toLowerCase().replace(/^system\./, '');
  const collection = ['List', 'Set', 'Map'].find((c) => c.toLowerCase() === written);
  if (collection && !t.args.length && !ck.table.lookup(t.name, from)) ck.report(`No type arguments provided for a parameterized type: ${collection}`, t.loc);
}
