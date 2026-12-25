// Interpreter: whether one type is a subtype of another as the type argument of a collection (List<a> is a List<b>).

import type * as A from '@napex/apex-parser';
import { NotImplementedError, formatType, type ApexType } from '@napex/apex-model';
import { numericTag } from '../operators/ops.ts';
import { sameType } from '../program/type-names.ts';
import { sobjectType, typeNames } from '../program/classes.ts';
import { Program } from '../program/program.ts';

function nestedListSubtype(program: Program, a: ApexType | undefined, b: ApexType | undefined, loc: A.Loc): boolean {
  if (a && b && a.name.toLowerCase() === 'sobject' && !a.args.length && !b.args.length && sobjectType(program, b.name)) return true;
  return subtype(program, a, b, loc);
}

const WIDENS_TO: Record<string, string[]> = { integer: ['long', 'decimal', 'double'], long: ['decimal', 'double'], decimal: ['double'], double: ['decimal'] };

export function assignableType(program: Program, to: ApexType, from: ApexType, loc: A.Loc): boolean {
  const target = to.name.toLowerCase();
  const source = from.name.toLowerCase();
  if (sameType(from, to) || (target === 'object' && !to.args.length)) return true;
  if (numericTag(source) && numericTag(target)) return WIDENS_TO[source]!.includes(target);
  if (from.args.length || to.args.length) {
    if (source !== target || from.args.length !== to.args.length) return false;
    if (target === 'list') return assignableType(program, to.args[0]!, from.args[0]!, loc);
    if (target === 'map') return sameType(from.args[0]!, to.args[0]!) && assignableType(program, to.args[1]!, from.args[1]!, loc);
    return false;
  }
  return subtype(program, from, to, loc);
}

export function subtype(program: Program, a: ApexType | undefined, b: ApexType | undefined, loc: A.Loc): boolean {
  if (!a || !b) throw new NotImplementedError('generic type without type arguments', loc);
  if (sameType(a, b)) return true;
  const wanted = b.name.toLowerCase();
  if (wanted === 'object' && !b.args.length) return true;
  if (a.name.toLowerCase() === 'list' && wanted === 'list' && a.args.length === 1 && b.args.length === 1) return nestedListSubtype(program, a.args[0], b.args[0], loc);
  if (a.args.length || b.args.length || (numericTag(a.name) && numericTag(wanted))) {
    throw new NotImplementedError(`whether ${formatType(a)} is a ${formatType(b)} as a type argument`, loc);
  }
  if (wanted === 'sobject' && !b.args.length && sobjectType(program, a.name)) return true;
  const user = program.world.named(a.name.toLowerCase());
  if (user) return typeNames(program, user).has(wanted);
  if (sobjectType(program, a.name)) return wanted === 'sobject' || wanted === a.name.toLowerCase();
  return program.natives.typeNames(program.natives.findClass(a.name)).has(wanted);
}
