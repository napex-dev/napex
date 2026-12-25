// Interpreter: what the shared overload rules ask of a run — subtypes, the parameter types a method writes, and the type arguments values carry.

import type * as A from '@napex/apex-parser';
import type { ApexType, Value } from '@napex/apex-model';
import { atLeastAsSpecific, bareName, mostSpecific, type Named, type Subtype, type UserClass } from '@napex/apex-type-checker';
import { sobjectType, typeNames, typeOfRef } from '../program/classes.ts';
import { Program } from '../program/program.ts';

const bare = (name: string): string => name.toLowerCase().replace(/^(system|schema)\./, '');

export function subtypes(program: Program): Subtype {
  return (a, b) => {
    const wanted = (b.user ? b.name : bareName(b)).toLowerCase();
    if (a.user) return typeNames(program, a.user).has(wanted) ? 'yes' : 'no';
    if (b.user) return 'no';
    if (wanted.includes('__') && a.name.toLowerCase().endsWith(`__${wanted}`)) return 'yes';
    if (a.sobject) return wanted === 'sobject' ? 'yes' : 'no';
    const native = program.natives.findClass(a.name);
    return native && program.natives.typeNames(native).has(wanted) ? 'yes' : 'no';
  };
}

export const paramTypes = (program: Program, m: { params: A.Param[] }, owner: UserClass | undefined): Named[] => m.params.map((p) => typeOfRef(program, p.type, owner));

export function mostSpecificOverload<T extends { params: A.Param[] }>(program: Program, fits: T[], owner: UserClass | undefined): T | undefined {
  const subtype = subtypes(program);
  const rank = (x: T, y: T) => {
    const above = paramTypes(program, y, owner);
    return paramTypes(program, x, owner).map((p, i) => atLeastAsSpecific(p, above[i]!, subtype));
  };
  const wins = mostSpecific(fits, rank, true);
  return wins.length === 1 ? wins[0] : undefined;
}

export function fitsTypeArgs(program: Program, param: A.TypeRef, v: Value): boolean {
  if (v?.t !== 'Ref' || !param.args.length) return true;
  const actual = v.v.type.args;
  if (actual.length !== param.args.length) return true;
  const fits = (p: A.TypeRef, a: ApexType): boolean => {
    const pn = bare(p.name);
    if (pn === 'object') return v.v.type.name.toLowerCase() !== 'set' || a.name.toLowerCase() === 'object';
    if (pn === 'sobject' && sobjectType(program, a.name)) return true;
    const an = bare(a.name);
    if (v.v.type.name.toLowerCase() === 'list' && an === 'sobject' && sobjectType(program, p.name)) return true;
    if (pn !== an && !an.endsWith(`.${pn}`) && !pn.endsWith(`.${an}`)) return false;
    return p.args.length === a.args.length && p.args.every((x, i) => fits(x, a.args[i]!));
  };
  return param.args.every((p, i) => fits(p, actual[i]!));
}
