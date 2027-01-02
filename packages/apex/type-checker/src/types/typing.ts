// Checker: types — invalid type refs, class and native types, native signatures, and whether one generic type is another for assignments, casts and instanceof (cases compile/169-171; `undefined` is a pair no case records).

import type * as A from '@napex/apex-parser';
import { SCALAR_TYPE_NAMES } from '@napex/apex-model';
import type { UserClass } from '../classes/classes.ts';
import { PRIMITIVES, UNKNOWN, VOID, bareName, isCollectionOrMap, isPrimitive, isNamed, named, refusedScalars, sameStatic, sobjectType, type Named, type StaticType } from './static-type.ts';
import { takesAnyArgument } from './overload-rules.ts';
import { Checker, type NativeTypeInfo, hasUnknown, splitTop } from '../checker.ts';
import { sobjectDescribe } from '../database/soql.ts';
import { exceptionBase } from '../classes/declarations.ts';
import { kindOfValue, knowsEveryParent, mayImplement, refusedKind } from './conversions.ts';

export const classOfObjectName = <T>(natives: { findClass(name: string): T | undefined }, name: string, isObject: boolean): T | undefined => (isObject ? natives.findClass(`System.${name}`) : undefined);

export function isInvalidType(ck: Checker, t: A.TypeRef, from: UserClass | undefined): boolean {
  if (!ck.orgTypes || ck.invalid.has(t)) return false;
  const parts = t.name.split('.');
  if (parts.length === 1) {
    for (let c = from; c; c = c.outer) if (ck.table.foreignBase(c)) return false;
  }
  if (ck.flows && parts.length === 3 && parts[0]!.toLowerCase() === 'flow' && parts[1]!.toLowerCase() === 'interview') {
    if (ck.flows.has(parts[2]!.toLowerCase())) return false;
    ck.invalid.add(t);
    return true;
  }
  const unqualified = ck.natives.namespaceRequired(t.name);
  for (let i = 1; !unqualified && i < parts.length; i++) {
    const left = parts.slice(0, i).join('.');
    if (ck.table.lookup(left, from) || ck.natives.findClass(left)) return false;
  }
  if (!unqualified && ck.orgTypes.mayBeType(t.name)) return false;
  ck.invalid.add(t);
  return true;
}

const NOT_WRITTEN_WITH_SYSTEM = /^system\.(integer|long|double|decimal|string|boolean|id|date|datetime|time|blob|object|sobject|list|set|map)$/i;

export const isWrittenWithRefusedSystem = (t: A.TypeRef): boolean => NOT_WRITTEN_WITH_SYSTEM.test(t.name);

export function refuseSystemName(ck: Checker, t: A.TypeRef): void {
  if (!NOT_WRITTEN_WITH_SYSTEM.test(t.name)) return t.args.forEach((a) => refuseSystemName(ck, a));
  if (ck.invalid.has(t)) return;
  ck.invalid.add(t);
  ck.report(`Invalid type: ${t.name}`, t.loc);
}

export function classType(ck: Checker, cls: UserClass): StaticType {
  return named(cls.name, [], cls);
}

export const fullNativeName = ({ namespace, name }: { namespace?: string; name: string }): string => (namespace ? `${namespace}.${name}` : name);

export const enumName = (native: NativeTypeInfo): string => (native.name.includes('.') ? native.name : fullNativeName(native));

export function platformEnum(ck: Checker, t: StaticType): NativeTypeInfo | undefined {
  if (t.kind !== 'named' || t.user || t.sobject) return undefined;
  const native = ck.natives.findClass(t.name);
  return native?.enumConstants ? native : undefined;
}

export function nativeNamed(ck: Checker, name: string, args: StaticType[] = []): StaticType {
  const native = ck.natives.findClass(name);
  return native ? named(native.name, args) : UNKNOWN;
}

export function parseSig(ck: Checker, s: string, bind: (v: string) => StaticType | undefined): StaticType {
  const text = s.trim();
  if (text === 'void') return VOID;
  if (/^[A-Z]$/.test(text)) return bind(text) ?? UNKNOWN;
  const m = /^([\w.]+)(?:<(.*)>)?$/.exec(text);
  if (!m) return UNKNOWN;
  const args = m[2] ? splitTop(m[2]).map((a) => parseSig(ck, a, bind)) : [];
  const key = m[1]!.toLowerCase().replace(/^system\./, '');
  if (PRIMITIVES[key]) return named(PRIMITIVES[key]);
  if (key === 'object') return named('Object');
  const native = ck.natives.findClass(m[1]!);
  if (native) return named(native.name, args);
  const sobject = sobjectDescribe(ck, m[1]!);
  return sobject ? sobjectType(sobject) : UNKNOWN;
}

const TYPE_ARGUMENTS: Record<string, number> = { List: 1, Set: 1, Map: 2 };

export function valueOfSig(ck: Checker, s: string, bind: (v: string) => StaticType | undefined = () => undefined): StaticType {
  const t = parseSig(ck, s, bind);
  const erased = t.kind === 'named' && !t.user && !t.args.length ? TYPE_ARGUMENTS[t.name] : undefined;
  return erased ? named((t as Named).name, Array<StaticType>(erased).fill(UNKNOWN)) : t;
}

export function genericInterfaceMismatch(ck: Checker, from: StaticType, to: StaticType): boolean {
  if (from.kind !== 'named' || to.kind !== 'named' || !from.user || to.user || !to.args.length) return false;
  let mismatch = false;
  for (const c of ck.table.lineage(from.user)) {
    for (const i of c.decl.implements) {
      const native = ck.natives.findClass(i.name);
      if (!native || qualifiedNative(native, i.name) !== to.name || i.args.length !== to.args.length) continue;
      const args = i.args.map((a) => ck.resolveRef(a, c));
      if (args.some(hasUnknown) || to.args.some(hasUnknown)) return false;
      if (args.every((a, k) => sameStatic(a, to.args[k]!))) return false;
      mismatch = true;
    }
  }
  return mismatch;
}

export function qualifiedNative(native: NativeTypeInfo, written: string): string {
  return native.namespace && written.toLowerCase() === `${native.namespace}.${native.name}`.toLowerCase() ? `${native.namespace}.${native.name}` : native.name;
}

type Kind = 'list' | 'set' | 'map' | 'iterable' | 'iterator' | 'comparator' | 'batchable';

const KINDS = new Set<string>(['list', 'set', 'map', 'iterable', 'iterator', 'comparator', 'batchable']);

export const NUMBER_WIDENS: Record<string, string[]> = { integer: ['long', 'decimal', 'double'], long: ['decimal', 'double'], decimal: ['double'], double: ['decimal'] };

const kindOf = (t: StaticType): Kind | undefined => {
  if (t.kind !== 'named' || t.user || !t.args.length) return undefined;
  const name = bareName(t).toLowerCase();
  return KINDS.has(name) ? (name as Kind) : undefined;
};

const isCollection = (k: Kind | undefined): boolean => k === 'list' || k === 'set' || k === 'map';

const isObject = (t: Named): boolean => !t.user && !t.args.length && bareName(t).toLowerCase() === 'object';

const isScalarElement = (t: Named): boolean => !t.user && !t.args.length && (!!t.sobject || SCALAR_TYPE_NAMES.has(bareName(t).toLowerCase()));

export const isSObjectList = (t: StaticType): boolean => {
  const element = t.kind === 'named' && kindOf(t) === 'list' ? t.args[0] : undefined;
  return element?.kind === 'named' && !element.user && (!!element.sobject || bareName(element).toLowerCase() === 'sobject');
};

export const narrowsElements = (from: Named, to: Named): boolean => {
  const element = to.args[0];
  return kindOf(to) === 'list' && !!from.args[0] && from.args[0].kind === 'named' && !from.args[0].sobject && element?.kind === 'named' && !!element.sobject;
};

const both = (a: boolean | undefined, b: boolean | undefined): boolean | undefined => (a === false || b === false ? false : a && b);

function implemented(ck: Checker, cls: UserClass, to: Named): StaticType[] | undefined {
  for (const c of [...ck.table.lineage(cls), ...ck.table.interfaces(cls)]) {
    for (const i of c.decl.implements) {
      const native = ck.natives.findClass(i.name);
      if (native && i.args.length === to.args.length && qualifiedNative(native, i.name) === to.name) return i.args.map((a) => ck.resolveRef(a, c));
    }
  }
  return undefined;
}

export function comparedType(ck: Checker, comparator: Named): StaticType | undefined {
  if (!comparator.user) return kindOf(comparator) === 'comparator' ? comparator.args[0] : undefined;
  const written = (name: string) => implemented(ck, comparator.user!, named(name, [UNKNOWN]) as Named);
  return (written('Comparator') ?? written('System.Comparator'))?.[0];
}

export function elementFits(ck: Checker, from: StaticType, to: StaticType, inList: boolean): boolean | undefined {
  if (from.kind !== 'named' || to.kind !== 'named' || hasUnknown(from) || hasUnknown(to)) return undefined;
  if (isObject(to) || sameStatic(from, to)) return true;
  if (kindOf(from) || kindOf(to)) {
    if (isObject(from) || isScalarElement(from) || isScalarElement(to)) return false;
    return genericFits(ck, from, to) ?? (refusedKind(ck, from, to) ? false : undefined);
  }
  if (!from.user && !to.user) {
    const a = bareName(from).toLowerCase();
    const b = bareName(to).toLowerCase();
    if (NUMBER_WIDENS[a] && NUMBER_WIDENS[b]) return NUMBER_WIDENS[a].includes(b);
    if ([a, b].sort().join() === 'id,string') return true;
    if (from.sobject && b === 'sobject') return true;
    if (a === 'sobject' && to.sobject) return inList;
    if ((PRIMITIVES[a] && PRIMITIVES[b]) || refusedScalars(from, to)) return false;
  }
  if (from.user && to.user && ck.table.isSubtype(from.user, to.user)) return true;
  if (from.user && kindOfValue(ck, to) === 'native' && knowsEveryParent(ck, from.user) && mayImplement(ck, from.user, to) && !to.args.length) return true;
  if (refusedKind(ck, from, to)) return false;
  return kindOfValue(ck, to) === 'exception' ? true : undefined;
}

export function genericFits(ck: Checker, from: StaticType, to: StaticType): boolean | undefined {
  if (from.kind !== 'named' || to.kind !== 'named') return undefined;
  const source = kindOf(from);
  const target = kindOf(to);
  if (isCollection(source) && isCollection(target) && source !== target) return false;
  if (hasUnknown(from) || hasUnknown(to)) return undefined;
  if (isObject(to)) return true;
  if (!target) return source && to.user ? false : undefined;
  if (from.user) {
    if (isCollection(target)) return false;
    const args = implemented(ck, from.user, to);
    if (!args) return knowsEveryParent(ck, from.user) && !mayImplement(ck, from.user, to) ? false : undefined;
    if (target === 'iterable') return elementFits(ck, args[0]!, to.args[0]!, false);
    return args.every((a, i) => sameStatic(a, to.args[i]!));
  }
  if (isObject(from)) return target === 'iterable' ? false : undefined;
  if (!source) return undefined;
  if (sameStatic(from, to)) return true;
  if (source !== target) {
    return target === 'iterable' && (source === 'list' || source === 'set') ? elementFits(ck, from.args[0]!, to.args[0]!, false) : false;
  }
  if (source === 'list') return elementFits(ck, from.args[0]!, to.args[0]!, true);
  if (source === 'iterable') return elementFits(ck, from.args[0]!, to.args[0]!, false);
  if (source === 'map') return both(sameStatic(from.args[0]!, to.args[0]!), elementFits(ck, from.args[1]!, to.args[1]!, false));
  return false;
}

const ERASED = new Set<Kind | undefined>(['iterable', 'iterator', 'comparator']);
const ITERATES = new Set<Kind | undefined>(['iterable', 'iterator']);

export function argumentAssignable(ck: Checker, arg: StaticType, param: StaticType): 'yes' | 'no' | 'maybe' {
  if (arg.kind === 'named' && param.kind === 'named' && kindOf(arg) && takesAnyArgument(arg, param)) return 'yes';
  const [from, to] = [kindOf(arg), kindOf(param)];
  return ITERATES.has(from) && ITERATES.has(to) ? 'no' : ck.assignable(arg, param);
}

export const erasedArguments = (t: StaticType): StaticType => (t.kind === 'named' && ERASED.has(kindOf(t)) ? named(t.name) : t);

const concrete = (t: Named): boolean => (t.user ? t.user.decl.typeKind !== 'interface' : isCollectionOrMap(t));

export const unrelatedCollections = (ck: Checker, from: Named, to: Named): boolean =>
  concrete(from) && isCollectionOrMap(to) && genericFits(ck, from, to) === false && genericFits(ck, to, from) === false;

export function isScriptOfSource(ck: Checker, from: Named, to: Named): boolean {
  if (from.user || to.user) return false;
  return ck.natives.findClass(from.name)?.superclass === 'dataweave.Script' && ck.natives.findClass(to.name)?.name === 'dataweave.Script';
}

function isException(ck: Checker, t: StaticType): boolean {
  if (t.kind !== 'named') return false;
  if (t.user) return !!exceptionBase(ck, t.user);
  return ck.natives.lineage(ck.natives.findClass(t.name)).some((n) => n.name === 'Exception');
}

export const isPrimitiveBesideException = (ck: Checker, a: StaticType, b: StaticType): boolean => (isPrimitiveOrScalar(a) && isException(ck, b)) || (isPrimitiveOrScalar(b) && isException(ck, a));

export const isPrimitiveOrScalar = (t: StaticType): boolean => isPrimitive(t) || ['id', 'date', 'datetime', 'time', 'blob'].some((name) => isNamed(t, name));
