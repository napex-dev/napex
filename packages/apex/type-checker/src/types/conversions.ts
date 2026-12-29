// Checker: conversions — what kind of type a value is, and whether the org ever takes one kind where another is wanted (cases compile/230-239, 244).

import type { Checker } from '../checker.ts';
import type { UserClass } from '../classes/classes.ts';
import { exceptionBase } from '../classes/declarations.ts';
import { fullNativeName, genericFits, platformEnum } from './typing.ts';
import { bareName, formatStatic, isCollectionOrMap, isNamed, isPrimitive, isScalar, sameStatic, takesChildRecords, type Named, type StaticType } from './static-type.ts';

interface Parents {
  readonly table: Checker['table'];
}

const knowsEveryParent = (ck: Parents, cls: UserClass): boolean => !ck.table.foreignBase(cls) && ck.table.interfacesKnown(cls);

type Kind = 'object' | 'scalar' | 'enum' | 'sobject' | 'collection' | 'exception' | 'user' | 'platform' | 'native';

export function kindOfValue(ck: Checker, t: Named): Kind | undefined {
  if (t.user) return 'user';
  if (t.sobject || isNamed(t, 'SObject')) return 'sobject';
  if (isNamed(t, 'Object')) return 'object';
  if (t.args.length) return isCollectionOrMap(t) ? 'collection' : /^(iterable|iterator|comparator)$/i.test(bareName(t)) ? 'native' : undefined;
  if (platformEnum(ck, t)) return 'enum';
  const { name } = t;
  if (isScalar(t) || isPrimitive(t)) return 'scalar';
  const native = ck.natives.findClass(name);
  if (native && /^(Schema\.|System\.Type$)/.test(fullNativeName(native))) return 'platform';
  if (!native) return undefined;
  return ck.natives.lineage(native).some((c) => c.name === 'Exception') ? 'exception' : 'native';
}

function mayImplement(ck: Checker, cls: UserClass, to: Named): boolean {
  if (ck.table.foreignBase(cls) && !exceptionBase(ck, cls)) return true;
  return [...ck.table.lineage(cls), ...ck.table.interfaces(cls)].some((c) =>
    c.decl.implements.some((i) => {
      if (ck.table.lookup(i.name, c.outer ?? c)) return false;
      const native = ck.natives.findClass(i.name);
      return !native || native === ck.natives.findClass(to.name);
    }),
  );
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
  if (source === 'collection' && (target === 'collection' || isNamed(to, 'Iterable'))) return refusedCollection(ck, from, to);
  if (!source || !target) return false;
  if (source === 'user') {
    if (target === 'native') return !mayImplement(ck, from.user!, to);
    if (target === 'exception') return !exceptionBase(ck, from.user!) || bareName(to).toLowerCase() !== 'exception';
    if (target === 'user') return !ck.table.isSubtype(from.user!, to.user!) && (knowsEveryParent(ck, from.user!) || (!!exceptionBase(ck, from.user!) && ck.table.interfacesKnown(from.user!)));
    return true;
  }
  if (source !== target) return true;
  if (source === 'native') return refusedNative(ck, from, to);
  if (source === 'exception') return !ck.natives.lineage(ck.natives.findClass(from.name)).includes(ck.natives.findClass(to.name)!);
  if (source === 'platform') return fullNativeName(ck.natives.findClass(from.name)!) !== fullNativeName(ck.natives.findClass(to.name)!);
  if (source === 'sobject') return !!to.sobject && from.sobject?.name !== to.sobject.name;
  return source === 'enum' && from.name !== to.name;
}

function refusedCollection(ck: Checker, from: Named, to: Named): boolean {
  if (genericFits(ck, from, to) === false) return true;
  const [held, wanted] = [from.args, to.args];
  if (held.length !== 1 || wanted.length !== 1) return false;
  const [a, b] = [held[0]!, wanted[0]!];
  if (a.kind !== 'named' || b.kind !== 'named') return false;
  return a.args.length || b.args.length || (!isNamed(a, 'Object') && kindOfValue(ck, a) !== kindOfValue(ck, b)) ? refusedKind(ck, a, b) : false;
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
