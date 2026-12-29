// Checker: calls — method candidates, overload choice, native signatures.

import type * as A from '@napex/apex-parser';
import { isStatic, type UserClass } from '../classes/classes.ts';
import { UNKNOWN, VOID, formatStatic, isNamed, isPrimitive, isTextAndId, isTextOrId, refusesTextAndId, named, sameStatic, sobjectType, type Named, type StaticType } from '../types/static-type.ts';
import { sobjectDescribe } from '../database/soql.ts';
import { type NativeSig, type NativeTypeInfo, type Candidate, type Ctx, Checker, signature } from '../checker.ts';
import { checkDatabaseCall, checkEventPublish, checkUpsertField, isDatabaseDmlCall } from '../database/dml.ts';
import { declaredTypeRefused, mostSpecific, nearestNative, type Rank } from '../types/overload-rules.ts';
import { checkSplitAfterType, missingName, targetOf } from './expressions.ts';
import { isTrigger, lackedStaticOwner, objectLacksStatic, unknownBeforeSafeDot, unknownQualifier } from './unknown-names.ts';
import { refusesNativeArguments, shownNative } from '../references/native-arguments.ts';
import { noteNativeCall } from '../references/missing-members.ts';
import { checkDatabaseArguments, checkNullNumbers, refusesSystemComparison } from '../references/native-statics.ts';
import { lacksMethod } from '../references/unknown-methods.ts';
import { refusesEnumThroughType, refusesInstanceThroughType, refusesStaticThroughValue } from '../references/wrong-receiver.ts';
import { chooseAt, takesArgument } from '../types/user-overloads.ts';
import { exceptionBase } from '../classes/declarations.ts';
import { refusedKind, shownType } from '../types/conversions.ts';
import { argumentAssignable, classType, enumName, nativeNamed, parseSig } from '../types/typing.ts';

export function call(ck: Checker, e: A.CallExpr, ctx: Ctx): StaticType {
  ck.choices.delete(e);
  if (e.target?.kind === 'Super') {
    const args = e.args.map((a) => ck.expr(a, ctx));
    return superCall(ck, e, args, ctx);
  }
  const target = e.target ? targetOf(ck, e.target, e.target.kind === 'Name' ? { ...ctx, initializing: undefined } : ctx) : undefined;
  const unsafe = !!target && !!e.safe && !('type' in target) && unknownBeforeSafeDot(ck, e.target!, ctx);
  if (unsafe && e.target!.kind === 'Name') missingName(ck, e.target!.name, e.loc, ctx);
  else if (!unsafe && target && 'foreign' in target) unknownQualifier(ck, e.target!, ctx);
  const before = ck.problems.length;
  const args = e.args.map((a) => ck.expr(a, ctx));
  const argumentsRefused = ck.problems.length > before;
  if (unsafe) return UNKNOWN;
  if (target) checkSplitAfterType(ck, e, target, ctx);
  if (target) noteNativeCall(ck, e, target, ctx);
  const missing = (type: string) => {
    if (argumentsRefused) return;
    const shown = settingStaticOfRecord(target, e.name, args.length) ? e.name : `void ${e.name}(${args.map((a) => shownType(ck, a)).join(', ')})`;
    ck.report(`Method does not exist or incorrect signature: ${shown} from the type ${type}`, e.loc);
  };

  if (!target) {
    if (!ctx.owner) {
      const found = choose(ck, (ck.scriptMethods.get(e.name.toLowerCase()) ?? []).map((m) => ({ m, owner: undefined })), args, e);
      if (found === undefined) missing('anon');
      return found ?? UNKNOWN;
    }
    let foreign = false;
    let named: UserClass | undefined;
    for (let c: UserClass | undefined = ctx.owner; c; c = c.outer) {
      const cands = candidates(ck, c, e.name, true);
      const builtin = objectMethod(ck, c, e.name, args);
      const picked = cands.length ? choose(ck, cands, args, e) : undefined;
      if (picked && c === ctx.owner && !ctx.instance) refuseNonStatic(ck, c, cands, args, e);
      if (picked) return picked;
      if (builtin) return builtin;
      if (cands.length) named ??= c;
      const base = baseHas(ck, c, e.name);
      if (base === 'has') return UNKNOWN;
      if (base === 'unknown') foreign = true;
    }
    if (named || !foreign) missing((named ?? ctx.owner).name);
    return UNKNOWN;
  }
  if ('cls' in target) {
    const cls = target.cls;
    const cands = candidates(ck, cls, e.name, false);
    const picked = cands.length ? choose(ck, cands, args, e) : undefined;
    if (picked) refuseNonStatic(ck, cls, cands, args, e);
    if (cands.length) return picked ?? (missing(cls.name), UNKNOWN);
    if (cls.decl.typeKind === 'enum') return enumStatic(ck, cls, e.name, args) ?? (missing(cls.name), UNKNOWN);
    const outer = outerStatics(ck, cls, e.name);
    if (outer.length) return choose(ck, outer, args, e) ?? (missing(cls.name), UNKNOWN);
    if (!ck.table.foreignBase(cls)) missing(cls.name);
    return UNKNOWN;
  }
  if ('native' in target && target.native.name === 'Database' && isDatabaseDmlCall(e.name) && args[0]) checkDatabaseCall(ck, e.name, args[0], e.loc);
  if ('native' in target && target.native.name === 'Database' && e.name.toLowerCase() === 'upsert' && e.args[1]) checkUpsertField(ck, e.args[1], e.loc);
  if ('native' in target && target.native.name === 'Database') checkDatabaseArguments(ck, e, args);
  if ('native' in target && target.native.name === 'EventBus' && e.name.toLowerCase() === 'publish' && args[0]) checkEventPublish(ck, args[0], e.loc);
  if ('native' in target) {
    if (refusesEnumThroughType(ck, target.native, e, args)) return UNKNOWN;
    if (target.native.absentStatics?.has(e.name.toLowerCase())) return missing(target.native.name), UNKNOWN;
    if (isTrigger(ck, e.target!, ctx) && !target.native.statics.has(e.name.toLowerCase())) return missingName(ck, e.target!.kind === 'Name' ? e.target!.name : e.name, e.loc, ctx), UNKNOWN;
    if (lacksMethod(ck.natives, target.native, e)) return missing(shownNative(target.native)), UNKNOWN;
    if (refusesInstanceThroughType(ck, target.native, e, args, ctx)) return UNKNOWN;
    if (refusesSystemComparison(ck, target.native, e, args)) return UNKNOWN;
    if (refusesStaticArguments(ck, target.native, args, e, ctx.owner?.apiVersion)) return UNKNOWN;
    const lacking = lackedStaticOwner(ck, target.native, e);
    if (lacking) return missing(lacking), UNKNOWN;
    const removed = target.native.removedStatics?.get(e.name.toLowerCase());
    if (removed !== undefined && (ctx.owner?.apiVersion ?? Infinity) > removed) ck.report(`Method was removed after version ${removed}.0: ${e.name}`, e.loc);
    if (target.native.name === 'Math') checkNullNumbers(ck, target.native.statics, e, args);
    return nativeCall(ck, target.native.statics, e.name, args, []) ?? UNKNOWN;
  }
  if ('foreign' in target) {
    const object = objectLacksStatic(ck, e, ctx);
    if (object) return missing(object.name), UNKNOWN;
    return settingInstance(ck, e) ?? UNKNOWN;
  }
  comparatorMismatch(ck, target.type, e, args);
  return instanceCall(ck, target.type, e.name, args, missing, e);
}

function outerStatics(ck: Checker, cls: UserClass, name: string): Candidate[] {
  for (let c = cls.outer; c; c = c.outer) {
    const found = candidates(ck, c, name, false).filter((x) => isStatic(x.m));
    if (found.length) return found;
  }
  return [];
}

function superCall(ck: Checker, e: A.CallExpr, args: StaticType[], ctx: Ctx): StaticType {
  if (!ctx.owner) return UNKNOWN;
  if (!ctx.instance) {
    ck.report('Super cannot be referenced in a static context', e.loc);
    return UNKNOWN;
  }
  const parent = ck.table.superOf(ctx.owner);
  const cands = parent ? candidates(ck, parent, e.name, false) : [];
  const picked = cands.length ? choose(ck, cands, args, e) : undefined;
  if (picked) return picked;
  const exception = exceptionBase(ck, ctx.owner);
  if (!exception) return UNKNOWN;
  const inherited = nativeCall(ck, exception.instance, e.name, args, []);
  if (inherited) return inherited;
  const from = parent?.name ?? (/^(system\.)?exception$/i.test(ck.table.foreignBase(ctx.owner)?.name ?? '') ? 'System.ApexBaseException' : undefined);
  if (!cands.length && from) ck.report(`Method does not exist or incorrect signature: void ${e.name}(${args.map(formatStatic).join(', ')}) from the type ${from}`, e.loc);
  return UNKNOWN;
}

function refusesArguments(ck: Checker, native: NativeTypeInfo, receiver: Named, args: StaticType[], at: A.CallExpr): boolean {
  const key = at.name.toLowerCase();
  const built = ck.natives.lineage(native).flatMap((n) => n.instance.get(key) ?? []);
  if (!built.length) return false;
  return refusesNativeArguments({ ck, at, receiver, args }, native, built, shownNative(native));
}

function refusesStaticArguments(ck: Checker, native: NativeTypeInfo, args: StaticType[], at: A.CallExpr, apiVersion: number | undefined): boolean {
  const known = native.statics.get(at.name.toLowerCase());
  return !!known && refusesNativeArguments({ ck, at, receiver: named(native.name) as Named, args, isStatic: true, apiVersion }, native, known, shownNative(native));
}

const SETTING_STATIC_ARITY: Record<string, number> = { getall: 0, getinstance: 0, getvalues: 1, getorgdefaults: 0 };

function settingStaticOfRecord(target: ReturnType<typeof targetOf> | undefined, name: string, arity: number): boolean {
  return !!target && 'type' in target && target.type.kind === 'named' && !!target.type.sobject && SETTING_STATIC_ARITY[name.toLowerCase()] === arity;
}

function settingInstance(ck: Checker, e: A.CallExpr): StaticType | undefined {
  if (e.target?.kind !== 'Name' || !/^(getinstance|getorgdefaults|getvalues)$/i.test(e.name)) return undefined;
  const d = sobjectDescribe(ck, e.target.name);
  return d?.customSetting ? sobjectType(d) : undefined;
}

function comparatorMismatch(ck: Checker, receiver: StaticType, e: A.CallExpr, args: StaticType[]): void {
  const list = receiver.kind === 'named' && !receiver.user && receiver.name.toLowerCase() === 'list' ? receiver.args[0] : undefined;
  const arg = args[0];
  if (e.name.toLowerCase() !== 'sort' || args.length !== 1 || list?.kind !== 'named' || arg?.kind !== 'named') return;
  let compares: string | undefined;
  if (arg.user) {
    const implemented = arg.user.decl.implements.find((t) => /^(system\.)?comparator$/i.test(t.name));
    compares = implemented?.args[0]?.name;
  } else if (/^(system\.)?comparator$/i.test(arg.name) && arg.args[0]?.kind === 'named') compares = arg.args[0].name;
  if (!compares) return;
  const [elem, cmp] = [list.name.toLowerCase(), compares.toLowerCase()];
  if (cmp === elem || cmp === 'object') return;
  if (!(PRIMITIVE_NAMES.has(elem) || PRIMITIVE_NAMES.has(cmp))) return;
  ck.report(`Incompatible Comparator argument type: ${compares}, for collection: List<${list.name}>`, e.loc);
}

const PRIMITIVE_NAMES = new Set(['integer', 'long', 'decimal', 'double', 'string', 'boolean']);

function instanceCall(ck: Checker, t: StaticType, name: string, args: StaticType[], missing: (type: string) => void, at?: A.CallExpr): StaticType {
  if (t.kind !== 'named') return UNKNOWN;
  const cls = t.user;
  if (!cls) {
    const sobject = t.sobject && ck.natives.findClass('SObject');
    if (at && sobject && lacksMethod(ck.natives, sobject, at)) return missing(formatStatic(t)), UNKNOWN;
    if (at && sobject && refusesArguments(ck, sobject, t, args, at)) return UNKNOWN;
    const native = t.sobject ? undefined : ck.natives.findClass(t.name);
    if (!native && t.sobject && name.toLowerCase() === 'get' && args.length === 1) return named('Object');
    if (!native && t.sobject && name.toLowerCase() === 'getsobjecttype' && !args.length) return named('Schema.SObjectType');
    if (sobject && name.toLowerCase() === 'clone') return t;
    if (sobject) return nativeCall(ck, sobject.instance, name, args, []) ?? UNKNOWN;
    if (!native) return UNKNOWN;
    if (at && native.enumConstants && !native.instance.has(name.toLowerCase())) return enumCall(ck, native, t, at, args, missing);
    if (at && !args.length && native.name.toLowerCase() === 'map' && name.toLowerCase() === 'entryset') {
      ck.report(`Method is not visible: Object ${formatStatic(t)}.entrySet()`, at.loc);
      return UNKNOWN;
    }
    if (at && lacksMethod(ck.natives, native, at)) return missing(formatStatic(t)), UNKNOWN;
    if (at && !args.length && native.noClone && name.toLowerCase() === 'clone') return missing(`System.${native.name}`), UNKNOWN;
    if (at && refusesStaticThroughValue(ck, native, at, args)) return UNKNOWN;
    if (at && refusesArguments(ck, native, t, args, at)) return UNKNOWN;
    for (const n of ck.natives.lineage(native)) {
      const r = nativeCall(ck, n.instance, name, args, t.args, n.typeParams);
      if (r) return r;
    }
    return UNKNOWN;
  }
  const cands = [...candidates(ck, cls, name, true)];
  const builtin = objectMethod(ck, cls, name, args);
  if (cands.length) {
    const r = choose(ck, cands, args, at);
    if (r) return r;
    if (builtin) return builtin;
    missing(cls.name);
    return UNKNOWN;
  }
  if (builtin) return builtin;
  if (!ck.table.foreignBase(cls) && ck.table.interfacesKnown(cls)) missing(cls.name);
  return UNKNOWN;
}

function enumCall(ck: Checker, native: NativeTypeInfo, t: StaticType, e: A.CallExpr, args: StaticType[], missing: (type: string) => void): StaticType {
  const key = `${e.name.toLowerCase()}/${args.length}`;
  const returns = ENUM_INSTANCE_METHODS[key];
  if (returns) return named(returns);
  const type = enumName(native);
  const throughType = e.target?.kind === 'Name' && e.target.name.toLowerCase() === native.name.toLowerCase();
  if (key === 'values/0' || key === 'valueof/1') {
    const method = key === 'values/0' ? `List<${type}> ${type}.values()` : `${type} ${type}.valueOf(String)`;
    if (!throughType) ck.report(`Static method cannot be referenced from a non static context: ${method}`, e.loc);
    return UNKNOWN;
  }
  missing(formatStatic(t));
  return UNKNOWN;
}

const ENUM_INSTANCE_METHODS: Record<string, string> = { 'name/0': 'String', 'tostring/0': 'String', 'ordinal/0': 'Integer', 'hashcode/0': 'Integer', 'equals/1': 'Boolean' };

function baseHas(ck: Checker, cls: UserClass, name: string): 'has' | 'lacks' | 'unknown' | undefined {
  const base = ck.table.foreignBase(cls);
  if (!base) return undefined;
  const native = ck.natives.findClass(base.name);
  if (!native) return 'unknown';
  const key = name.toLowerCase();
  return ck.natives.lineage(native).some((n) => n.instance.has(key) || n.statics.has(key)) ? 'has' : 'lacks';
}

function objectMethod(ck: Checker, cls: UserClass, name: string, args: StaticType[]): StaticType | undefined {
  const key = `${name.toLowerCase()}/${args.length}`;
  const common: Record<string, string> = { 'equals/1': 'Boolean', 'hashcode/0': 'Integer', 'tostring/0': 'String' };
  const enums: Record<string, string> = { 'name/0': 'String', 'ordinal/0': 'Integer' };
  if (key === 'clone/0' && cls.decl.typeKind === 'class') return classType(ck, cls);
  const r = common[key] ?? (cls.decl.typeKind === 'enum' ? enums[key] : undefined);
  return r ? named(r) : undefined;
}

function enumStatic(ck: Checker, cls: UserClass, name: string, args: StaticType[]): StaticType | undefined {
  const key = `${name.toLowerCase()}/${args.length}`;
  if (key === 'values/0') return nativeNamed(ck, 'List', [classType(ck, cls)]);
  if (key === 'valueof/1') return classType(ck, cls);
  return undefined;
}

function candidates(ck: Checker, cls: UserClass, name: string, withInterfaces: boolean): Candidate[] {
  const key = name.toLowerCase();
  const owners = [...ck.table.lineage(cls), ...(withInterfaces ? ck.table.interfaces(cls) : [])];
  return owners.flatMap((owner) => (owner.methods.get(key) ?? []).map((m) => ({ m, owner })));
}

const fitting = (ck: Checker, cands: Candidate[], args: StaticType[], written?: A.Expr[]): Candidate[] =>
  cands.filter(
    (c) =>
      c.m.params.length === args.length &&
      c.m.params.every((p, i) => {
        const param = ck.resolveRef(p.type, c.owner);
        return !refusesObject(args[i]!, param) && takesArgument(ck, written?.[i], args[i]!, param);
      }),
  );

const refusesObject = (arg: StaticType, param: StaticType): boolean => isNamed(arg, 'Object') && (isPrimitive(param) || isTextOrId(param));

function refuseNonStatic(ck: Checker, cls: UserClass, cands: Candidate[], args: StaticType[], e: A.CallExpr): void {
  const [only, ...others] = fitting(ck, cands, args, e.args);
  if (!only || others.length || only.owner !== cls || cls.decl.typeKind !== 'class' || isStatic(only.m)) return;
  ck.report(`Non static method cannot be referenced from a static context: ${signature(only.m, cls.name)}`, e.loc);
}

function choose(ck: Checker, cands: Candidate[], args: StaticType[], at?: A.CallExpr): StaticType | undefined {
  const owner = (c: Candidate) => c.owner;
  const fits = fitting(ck, cands, args, at?.args);
  if (!fits.length) return undefined;
  if (at && ambiguous(ck, fits, args)) ck.report(`Ambiguous method signature: void ${at.name}(${args.map(formatStatic).join(', ')})`, at.loc);
  const chosen = at && chooseAt(ck, at, fits, args);
  const returns = (chosen ? [chosen] : fits).map((c) => (c.m.returnType ? ck.resolveRef(c.m.returnType, owner(c)) : VOID));
  return returns.every((r) => sameStatic(r, returns[0]!)) ? returns[0]! : UNKNOWN;
}

function ambiguous(ck: Checker, fits: Candidate[], args: StaticType[]): boolean {
  if (fits.length < 2) return false;
  const params = (c: Candidate) => c.m.params.map((p) => ck.resolveRef(p.type, c.owner));
  const all = fits.map(params);
  if (!fits.every((c, k) => all[k]!.every((p, i) => isTextAndId(args[i]!, p) || argumentAssignable(ck, args[i]!, p) === 'yes'))) return false;
  const isObject = (c: Candidate, i: number) => isNamed(all[fits.indexOf(c)]![i]!, 'Object');
  const rank = (x: Candidate, y: Candidate): Rank[] => {
    const xs = all[fits.indexOf(x)]!;
    const ys = all[fits.indexOf(y)]!;
    return xs.map((t, i) => (isObject(y, i) ? 'yes' : isObject(x, i) || apart(t, ys[i]!) ? 'no' : ck.assignable(t, ys[i]!)));
  };
  if (fits.some((x) => fits.some((y) => x !== y && rank(x, y).includes('maybe')))) return false;
  return mostSpecific(fits, rank, false).length === 0;
}

const apart = (a: StaticType, b: StaticType): boolean =>
  a.kind === 'named' && b.kind === 'named' && ((isTextOrId(a) && refusesTextAndId(b)) || (isTextOrId(b) && refusesTextAndId(a)));

const surelyTakes = (ck: Checker, arg: StaticType, param: StaticType): boolean => !(arg.kind === 'named' && param.kind === 'named' && refusedKind(ck, arg, param));

function nativeCall(ck: Checker, methods: ReadonlyMap<string, NativeSig[]>, name: string, args: StaticType[], typeArgs: StaticType[], typeParams: readonly string[] = []): StaticType | undefined {
  const bind = (v: string) => typeArgs[typeParams.indexOf(v)];
  const sigs = (methods.get(name.toLowerCase()) ?? []).filter((s) => s.params.length === args.length);
  const refusedBy = (p: string, a: StaticType) => a.kind === 'named' && declaredTypeRefused(a, p);
  const fits = sigs.filter((s) => s.params.every((p, i) => !refusedBy(p, args[i]!) && ck.assignable(args[i]!, parseSig(ck, p, bind)) !== 'no'));
  if (!fits.length) return undefined;
  const nearest = args.every((a) => a.kind === 'named') ? nearestNative(fits) : undefined;
  const chosen = nearest ? [nearest] : fits;
  const sure = chosen.every((s) => s.params.every((p, i) => surelyTakes(ck, args[i]!, parseSig(ck, p, bind))));
  const returns = (sure ? chosen : sigs).map((s) => parseSig(ck, s.returns, bind));
  return returns.every((r) => sameStatic(r, returns[0]!)) ? returns[0]! : UNKNOWN;
}
