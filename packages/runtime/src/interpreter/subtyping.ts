// Interpreter: whether one type is a subtype of another as the type argument of a collection (List<a> is a List<b>).

import type * as A from '@napex/parser';
import { NotImplementedError, formatType, type ApexType } from '@napex/plugin-api';
import { numericTag } from '../ops.ts';
import { Interpreter, sameType } from '../interpreter.ts';
import { sobjectType, typeNames } from './classes.ts';

/** types/042: a List<SObject> built by add reads as a list of any SObject type; otherwise the element types decide. */
function nestedListSubtype(rt: Interpreter, a: ApexType | undefined, b: ApexType | undefined, loc: A.Loc): boolean {
  if (a && b && a.name.toLowerCase() === 'sobject' && !a.args.length && !b.args.length && sobjectType(rt, b.name)) return true;
  return subtype(rt, a, b, loc);
}

const WIDENS_TO: Record<string, string[]> = { integer: ['long', 'decimal', 'double'], long: ['decimal', 'double'], decimal: ['double'], double: ['decimal'] };

/**
 * Type.isAssignableFrom (case inherit/049): whether a value of type `from` can be assigned to `to`.
 * A number widens (Integer to Long, Decimal or Double), an SObject or class to its supertypes, a collection by its
 * type arguments: List values and Map values covariant, Set elements and Map keys not.
 */
export function assignableType(rt: Interpreter, to: ApexType, from: ApexType, loc: A.Loc): boolean {
  const target = to.name.toLowerCase();
  const source = from.name.toLowerCase();
  if (sameType(from, to) || (target === 'object' && !to.args.length)) return true;
  if (numericTag(source) && numericTag(target)) return WIDENS_TO[source]!.includes(target);
  if (from.args.length || to.args.length) {
    if (source !== target || from.args.length !== to.args.length) return false;
    if (target === 'list') return assignableType(rt, to.args[0]!, from.args[0]!, loc);
    if (target === 'map') return sameType(from.args[0]!, to.args[0]!) && assignableType(rt, to.args[1]!, from.args[1]!, loc);
    return false;
  }
  return subtype(rt, from, to, loc);
}

/** Whether a List<a> is a List<b>: b is a or one of its supertypes. */
export function subtype(rt: Interpreter, a: ApexType | undefined, b: ApexType | undefined, loc: A.Loc): boolean {
  if (!a || !b) throw new NotImplementedError('generic type without type arguments', loc);
  if (sameType(a, b)) return true;
  const wanted = b.name.toLowerCase();
  if (wanted === 'object' && !b.args.length) return true;
  if (a.name.toLowerCase() === 'list' && wanted === 'list' && a.args.length === 1 && b.args.length === 1) return nestedListSubtype(rt, a.args[0], b.args[0], loc);
  if (a.args.length || b.args.length || (numericTag(a.name) && numericTag(wanted))) {
    throw new NotImplementedError(`whether ${formatType(a)} is a ${formatType(b)} as a type argument`, loc);
  }
  // A user class never is an SObject, so a name that is both a class and an object (Nebula's LoggerSObjectProxy.AuthSession) is the object here.
  if (wanted === 'sobject' && !b.args.length && sobjectType(rt, a.name)) return true;
  const user = rt.world.named(a.name.toLowerCase());
  if (user) return typeNames(rt, user).has(wanted);
  if (sobjectType(rt, a.name)) return wanted === 'sobject' || wanted === a.name.toLowerCase();
  return rt.natives.typeNames(rt.natives.findClass(a.name)).has(wanted);
}
