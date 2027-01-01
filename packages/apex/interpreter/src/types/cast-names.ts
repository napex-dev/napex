// Interpreter: how the message of a failed cast names a type: a platform class as a recording prints it, and a Gap where none does.

import { NotImplementedError, formatRuntimeType, type ApexObject, type ApexType, type Value, sobjectOf, runtimeTypeName } from '@napex/apex-model';
import type * as A from '@napex/apex-parser';
import type { UserClass } from '@napex/apex-type-checker';
import { classOf, lookupClass, sobjectType } from '../program/classes.ts';
import type { Program } from '../program/program.ts';
import { RECORDED_CAST_NAMES } from './recorded-cast-names.ts';

const RECORDED = new Map(RECORDED_CAST_NAMES.map((name) => [name.toLowerCase(), name]));

const ERASED = /^(system\.)?(iterable|iterator|comparator)$/i;

const SOBJECTS_TOO = /^(domain|site)$/i;

interface Naming {
  readonly program: Program;
  readonly owner: UserClass | undefined;
  readonly loc: A.Loc;
}

function platformName({ program, owner, loc }: Naming, name: string, written: string): string {
  const native = lookupClass(program, name, owner) ? undefined : program.natives.findClass(name);
  if (!native || (native.name.toLowerCase() !== name.toLowerCase() && sobjectType(program, name))) return name;
  if (SOBJECTS_TOO.test(native.name)) return /^system\./i.test(written) ? `System.${native.name}` : native.name;
  const qualified = native.namespace ? `${native.namespace}.${native.name}` : native.name;
  const known = [written, `System.${written}`, qualified, ...native.aliases, ...(native.namespace === 'System' ? [native.name] : [])];
  const spelled = known.map((k) => RECORDED.get(k.toLowerCase())).find((s) => s !== undefined);
  if (spelled) return spelled;
  throw new NotImplementedError(`the message of a failed cast that names ${qualified}`, loc);
}

interface Written {
  readonly name: string;
  readonly args: readonly Written[];
}

function named(naming: Naming, type: ApexType, written?: Written): ApexType {
  if (type.name === 'Object' || (type.args.length && ERASED.test(type.name))) return type;
  return { name: platformName(naming, type.name, written?.name ?? type.name), args: type.args.map((a, i) => named(naming, a, written?.args[i])) };
}

export function castTargetName(program: Program, written: A.TypeRef, type: ApexType, owner: UserClass | undefined): string {
  return formatRuntimeType(named({ program, owner, loc: written.loc }, type, written));
}

export function castSourceName(program: Program, v: Exclude<Value, null>, owner: UserClass | undefined, loc: A.Loc): string {
  if (v.t !== 'Ref') return runtimeTypeName(v);
  const obj: ApexObject = v.v;
  if (classOf(program, obj) || sobjectOf(obj)) return formatRuntimeType({ name: obj.type.name, args: obj.type.args });
  return formatRuntimeType(named({ program, owner, loc }, obj.type, { name: `System.${obj.type.name}`, args: [] }));
}
