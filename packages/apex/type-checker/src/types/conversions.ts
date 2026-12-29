// Checker: conversions — what kind of type a value is, and whether the org ever takes one kind where another is wanted (cases compile/230-239, 244).

import type { Checker, NativeTypeInfo } from '../checker.ts';
import type { UserClass } from '../classes/classes.ts';
import { exceptionBase } from '../classes/declarations.ts';
import { fullNativeName, genericFits, platformEnum } from './typing.ts';
import { bareName, formatStatic, isCollectionOrMap, isNamed, isPrimitive, isScalar, sameStatic, takesChildRecords, type Named, type StaticType } from './static-type.ts';

const namedNatives = (ck: Checker, cls: UserClass): (NativeTypeInfo | undefined)[] =>
  [...ck.table.lineage(cls), ...ck.table.interfaces(cls)].flatMap((c) => c.decl.implements.filter((i) => !ck.table.lookup(i.name, c.outer ?? c)).map((i) => ck.natives.findClass(i.name)));

const knowsEveryInterface = (ck: Checker, cls: UserClass): boolean => namedNatives(ck, cls).every(Boolean);

export const knowsEveryParent = (ck: Checker, cls: UserClass): boolean => !ck.table.foreignBase(cls) && knowsEveryInterface(ck, cls);

type Kind = 'object' | 'scalar' | 'enum' | 'sobject' | 'collection' | 'exception' | 'user' | 'platform' | 'native';

export function kindOfValue(ck: Checker, t: Named): Kind | undefined {
  if (t.user) return 'user';
  if (t.sobject || isNamed(t, 'SObject')) return 'sobject';
  if (isNamed(t, 'Object')) return 'object';
  if (t.args.length) return isCollectionOrMap(t) ? 'collection' : ck.natives.findClass(t.name) ? 'native' : undefined;
  if (platformEnum(ck, t)) return 'enum';
  const { name } = t;
  if (isScalar(t) || isPrimitive(t)) return 'scalar';
  const native = ck.natives.findClass(name);
  if (native && /^(Schema\.|System\.Type$)/.test(fullNativeName(native))) return 'platform';
  if (!native) return undefined;
  return ck.natives.lineage(native).some((c) => c.name === 'Exception') ? 'exception' : 'native';
}

export function mayImplement(ck: Checker, cls: UserClass, to: Named): boolean {
  if (ck.table.foreignBase(cls) && !exceptionBase(ck, cls)) return true;
  const wanted = ck.natives.findClass(to.name)?.name.toLowerCase();
  return namedNatives(ck, cls).some((native) => !native || (!!wanted && ck.natives.typeNames(native).has(wanted)));
}

function refusedNative(ck: Checker, from: Named, to: Named): boolean {
  const wanted = ck.natives.findClass(to.name);
  if (from.args.length && to.args.length && bareName(from) === bareName(to)) return genericFits(ck, from, to) === false;
  if (bareName(from) === 'Iterator' && bareName(to) === 'Iterable') return true;
  return !!wanted?.constructors?.length && !ck.natives.lineage(ck.natives.findClass(from.name)).includes(wanted);
}

export function refusedKind(ck: Checker, from: Named, to: Named): boolean {
  if (isNamed(to, 'Object') || sameStatic(from, to) || takesChildRecords(from, to)) return false;
  const [source, target] = [kindOfValue(ck, from), kindOfValue(ck, to)];
  if (source === 'collection' && (target === 'collection' || isNamed(to, 'Iterable'))) return genericFits(ck, from, to) === false;
  if (!source || !target) return false;
  if (source === 'user') {
    if (target === 'native') return !mayImplement(ck, from.user!, to);
    if (target === 'exception') return !exceptionBase(ck, from.user!) || bareName(to).toLowerCase() !== 'exception';
    if (target === 'user') return !ck.table.isSubtype(from.user!, to.user!) && (knowsEveryParent(ck, from.user!) || (!!exceptionBase(ck, from.user!) && knowsEveryInterface(ck, from.user!)));
    return true;
  }
  if (source !== target) return true;
  if (source === 'native') return refusedNative(ck, from, to);
  if (source === 'exception') return !ck.natives.lineage(ck.natives.findClass(from.name)).includes(ck.natives.findClass(to.name)!);
  if (source === 'platform') return fullNativeName(ck.natives.findClass(from.name)!) !== fullNativeName(ck.natives.findClass(to.name)!);
  if (source === 'sobject') return !!to.sobject && from.sobject?.name !== to.sobject.name;
  return source === 'enum' && from.name !== to.name;
}

export function shownType(ck: Checker, t: StaticType): string {
  if (t.kind === 'named' && t.args.length) return formatStatic(t).replace(/<.*/, () => `<${t.args.map((a) => shownType(ck, a)).join(',')}>`);
  if (t.kind === 'named' && ['platform', 'native'].includes(kindOfValue(ck, t)!)) {
    const native = ck.natives.findClass(t.name);
    if (native) return fullNativeName(native);
  }
  return formatStatic(t);
}

export function mayBeInterface(ck: Checker, t: Named): boolean {
  if (t.user) return t.user.decl.typeKind === 'interface';
  return kindOfValue(ck, t) === 'native' && !ck.natives.findClass(t.name)?.constructors?.length;
}
