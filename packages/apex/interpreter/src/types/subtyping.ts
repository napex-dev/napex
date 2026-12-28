// Interpreter: whether one type is a subtype of another as the type argument of a collection (List<a> is a List<b>).

import type * as A from '@napex/apex-parser';
import { NotImplementedError, SCALAR_TYPE_NAMES, formatType, type ApexType } from '@napex/apex-model';
import { NUMBER_WIDENS } from '@napex/apex-type-checker';
import { numericTag } from '../operators/ops.ts';
import { sameType } from '../program/type-names.ts';
import { sobjectType, typeNames } from '../program/classes.ts';
import { Program } from '../program/program.ts';

const COLLECTIONS = new Set(['list', 'set', 'map']);

const ERASED = new Set(['iterable', 'iterator', 'comparator', 'batchable']);

export function erasesTypeArgs(program: Program, name: string): boolean {
  const native = program.natives.findClass(name);
  return !!native && !program.world.named(name.toLowerCase()) && ERASED.has(native.name.toLowerCase());
}

const isTextAndId = (a: ApexType, b: ApexType): boolean => [a.name, b.name].map((n) => n.toLowerCase()).sort().join() === 'id,string';

function elementSubtype(program: Program, a: ApexType, b: ApexType, loc: A.Loc): boolean {
  return isTextAndId(a, b) || subtype(program, a, b, loc);
}

function listElementSubtype(program: Program, a: ApexType, b: ApexType, loc: A.Loc): boolean {
  if (a.name.toLowerCase() === 'sobject' && !a.args.length && !b.args.length && sobjectType(program, b.name)) return true;
  return elementSubtype(program, a, b, loc);
}

function typeNamesOf(program: Program, type: ApexType): ReadonlySet<string> {
  const user = program.world.named(type.name.toLowerCase());
  return user ? typeNames(program, user) : program.natives.typeNames(program.natives.findClass(type.name));
}

export function subtype(program: Program, a: ApexType | undefined, b: ApexType | undefined, loc: A.Loc): boolean {
  if (!a || !b) throw new NotImplementedError('generic type without type arguments', loc);
  const from = a.name.toLowerCase();
  const wanted = b.name.toLowerCase();
  if (sameType(a, b) || (wanted === 'object' && !b.args.length)) return true;
  const scalar = (name: string) => SCALAR_TYPE_NAMES.has(name) || !!sobjectType(program, name);
  if ((COLLECTIONS.has(from) && scalar(wanted)) || (scalar(from) && COLLECTIONS.has(wanted))) return false;
  if (numericTag(from) && numericTag(wanted)) return NUMBER_WIDENS[from]!.includes(wanted);
  if (erasesTypeArgs(program, b.name)) return typeNamesOf(program, a).has(program.natives.findClass(b.name)!.name.toLowerCase());
  if (COLLECTIONS.has(wanted) && (erasesTypeArgs(program, a.name) || program.world.named(from))) return false;
  if ((COLLECTIONS.has(from) || erasesTypeArgs(program, a.name)) && program.world.named(wanted)) return false;
  if (COLLECTIONS.has(from) && COLLECTIONS.has(wanted)) {
    if (from !== wanted || !a.args.length || a.args.length !== b.args.length) return false;
    if (from === 'list') return listElementSubtype(program, a.args[0]!, b.args[0]!, loc);
    if (from === 'set') return sameType(a.args[0]!, b.args[0]!);
    return sameType(a.args[0]!, b.args[0]!) && elementSubtype(program, a.args[1]!, b.args[1]!, loc);
  }
  if (a.args.length || b.args.length) throw new NotImplementedError(`whether ${formatType(a)} is a ${formatType(b)} as a type argument`, loc);
  if (wanted === 'sobject' && sobjectType(program, a.name)) return true;
  const user = program.world.named(from);
  if (user) return typeNames(program, user).has(wanted);
  if (sobjectType(program, a.name)) return wanted === from;
  return typeNamesOf(program, a).has(wanted);
}
