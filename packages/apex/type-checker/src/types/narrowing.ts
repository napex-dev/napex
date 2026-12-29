// Checker: assignments and returns — whether the org refuses a value for a type, with what `assignable` leaves open for overloads and native results refused for a declared value (cases compile/141, 153, 154, 157, 158, 159, 162, 200-208, 242).

import type * as A from '@napex/apex-parser';
import type { ClassTable, UserClass } from '../classes/classes.ts';
import { isCollectionOrMap, isNamed, isScalar, named, refusedScalars, type Named, type StaticType } from './static-type.ts';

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

function refusedElement(ck: Assignments, collection: 'list' | 'set', from: Named, to: Named): boolean {
  if (isScalar(from) && isScalar(to)) return collection === 'set' ? from.name !== to.name : refusedScalars(from, to);
  if (collection === 'set') return false;
  if (isNamed(from, 'Object')) return isScalar(to) || !!to.sobject || anySObject(to);
  return !!from.user && !!to.user && from.user !== to.user && ck.table.isSubtype(to.user, from.user);
}

export const knowsEveryParent = (ck: Assignments, cls: UserClass): boolean => !ck.table.foreignBase(cls) && ck.table.interfacesKnown(cls);

function neverNarrows(ck: Assignments, from: Named, to: Named): boolean {
  if (isNamed(from, 'Object')) return !isNamed(to, 'Object');
  if (from.user) return to.user ? !ck.table.isSubtype(from.user, to.user) && knowsEveryParent(ck, from.user) : !!to.sobject;
  if (from.sobject) return to.sobject ? from.sobject.name !== to.sobject.name : isScalar(to) || isCollectionOrMap(to);
  return isCollectionOrMap(from) && !!to.sobject;
}

function narrows(ck: Assignments, from: StaticType, to: StaticType): boolean {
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

function refusesDeclaredValue(ck: Assignments, value: A.Expr, from: StaticType, to: StaticType): boolean {
  if (to.kind !== 'named') return false;
  if (from.kind === 'void') return true;
  return declaredByUser(ck, value) && narrows(ck, from, to);
}

export function refusedType(ck: Assignments, value: A.Expr, type: StaticType, to: StaticType): StaticType | undefined {
  const [held, from] = besideNull(ck, value, type);
  if (from.kind === 'void' && addsToList(ck, held)) return to.kind === 'named' && !isNamed(to, 'Object') ? named('Object') : undefined;
  return ck.assignable(from, to) === 'no' || refusesDeclaredValue(ck, held, from, to) ? from : undefined;
}

export function refuseUntypedCollection(ck: Assignments, t: A.TypeRef, from: UserClass | undefined): void {
  const written = t.name.toLowerCase().replace(/^system\./, '');
  const collection = ['List', 'Set', 'Map'].find((c) => c.toLowerCase() === written);
  if (collection && !t.args.length && !ck.table.lookup(t.name, from)) ck.report(`No type arguments provided for a parameterized type: ${collection}`, t.loc);
}
