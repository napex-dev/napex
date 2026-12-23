// Checker: calls — method candidates, overload choice, native signatures.

import type * as A from '@napex/parser';
import type { UserClass } from '../classes.ts';
import { UNKNOWN, VOID, formatStatic, named, sameStatic, sobjectType, type StaticType } from '../static-type.ts';
import { sobjectDescribe } from './soql.ts';
import { type NativeSig, type Candidate, type Ctx, Checker } from '../checker.ts';
import { checkCustomMetadataDml, checkEventPublish, checkUpsertField, isDatabaseDmlCall } from './dml.ts';
import { declaredTypeRefused, mostSpecific, type Rank } from '../overload-rules.ts';
import { targetOf } from './expressions.ts';
import { noteNativeCall } from './missing-members.ts';
import { refusesNativeStatic } from './native-statics.ts';
import { lacksMethod } from './unknown-methods.ts';
import { chooseAt } from './user-overloads.ts';
import { classType, nativeNamed, parseSig } from './typing.ts';

export function call(ck: Checker, e: A.CallExpr, ctx: Ctx): StaticType {
  // What an earlier check chose says nothing about this one.
  ck.choices.delete(e);
  if (e.target?.kind === 'Super') {
    const args = e.args.map((a) => ck.expr(a, ctx));
    const parent = ctx.owner && ck.table.superOf(ctx.owner);
    return parent ? choose(ck, candidates(ck, parent, e.name, false), args, e) ?? UNKNOWN : UNKNOWN;
  }
  const target = e.target ? targetOf(ck, e.target, ctx) : undefined;
  const args = e.args.map((a) => ck.expr(a, ctx));
  if (target) noteNativeCall(ck, e, target, ctx);
  const missing = (type: string) =>
    ck.report(`Method does not exist or incorrect signature: void ${e.name}(${args.map(formatStatic).join(', ')}) from the type ${type}`, e.loc);

  if (!target) {
    if (!ctx.owner) {
      const found = choose(ck, (ck.scriptMethods.get(e.name.toLowerCase()) ?? []).map((m) => ({ m, owner: undefined })), args, e);
      if (found === undefined) missing('anon');
      return found ?? UNKNOWN;
    }
    let foreign = false;
    // No overload of the name fits in a class: the search goes on in the enclosing class (inherit/048).
    let named: UserClass | undefined;
    for (let c: UserClass | undefined = ctx.owner; c; c = c.outer) {
      // Unqualified calls reach interface methods (in abstract classes) and the methods every object has.
      const cands = candidates(ck, c, e.name, true);
      const builtin = objectMethod(ck, c, e.name, args);
      const picked = cands.length ? choose(ck, cands, args, e) : undefined;
      if (picked) return picked;
      if (builtin) return builtin;
      if (cands.length) named ??= c;
      const base = baseHas(ck, c, e.name);
      if (base === 'has') return UNKNOWN;
      if (base === 'unknown') foreign = true;
    }
    // A name some class declares but no overload fits is an error whatever the superclass; a name nobody declares may be inherited from a foreign base.
    if (named || !foreign) missing((named ?? ctx.owner).name);
    return UNKNOWN;
  }
  if ('cls' in target) {
    const cls = target.cls;
    const cands = candidates(ck, cls, e.name, false);
    if (cands.length) return choose(ck, cands, args, e) ?? (missing(cls.name), UNKNOWN);
    if (cls.decl.typeKind === 'enum') return enumStatic(ck, cls, e.name, args) ?? (missing(cls.name), UNKNOWN);
    if (!ck.table.foreignBase(cls)) missing(cls.name);
    return UNKNOWN;
  }
  if ('native' in target && target.native.name === 'Database' && isDatabaseDmlCall(e.name) && args[0]) checkCustomMetadataDml(ck, e.name, args[0], e.loc);
  if ('native' in target && target.native.name === 'Database' && e.name.toLowerCase() === 'upsert' && e.args[1]) checkUpsertField(ck, e.args[1], e.loc);
  if ('native' in target && target.native.name === 'EventBus' && e.name.toLowerCase() === 'publish' && args[0]) checkEventPublish(ck, args[0], e.loc);
  if ('native' in target) {
    const removed = target.native.removedStatics?.get(e.name.toLowerCase());
    // A method removed after version N still compiles in a class whose own apiVersion is N or lower.
    if (removed !== undefined && (ctx.owner?.apiVersion ?? Infinity) > removed) ck.report(`Method was removed after version ${removed}.0: ${e.name}`, e.loc);
    if (target.native.absentStatics?.has(e.name.toLowerCase())) return missing(target.native.name), UNKNOWN;
    // numbers/110, 111: no overload takes these argument types.
    if (refusesNativeStatic(ck, target.native.statics, e.name, args)) return missing(target.native.name), UNKNOWN;
    return nativeCall(ck, target.native.statics, e.name, args, []) ?? UNKNOWN;
  }
  if ('foreign' in target) return settingInstance(ck, e) ?? UNKNOWN;
  comparatorMismatch(ck, target.type, e, args);
  return instanceCall(ck, target.type, e.name, args, missing, e);
}

/** `Setting__c.getInstance()`, `getOrgDefaults()`, `getValues(id)`: a record of the custom setting, so a field read off it has its field's type (dlrs casts one to Integer). */
function settingInstance(ck: Checker, e: A.CallExpr): StaticType | undefined {
  if (e.target?.kind !== 'Name' || !/^(getinstance|getorgdefaults|getvalues)$/i.test(e.name)) return undefined;
  const d = sobjectDescribe(ck, e.target.name);
  return d?.customSetting ? sobjectType(d) : undefined;
}

/**
 * `list.sort(comparator)` where the comparator compares another type than the
 * list holds (cases stubs/016, 018-021): a compile error unless the
 * comparator's type is Object. Reported only for primitive element types.
 */
function comparatorMismatch(ck: Checker, receiver: StaticType, e: A.CallExpr, args: StaticType[]): void {
  const list = receiver.kind === 'named' && !receiver.user && receiver.name.toLowerCase() === 'list' ? receiver.args[0] : undefined;
  const arg = args[0];
  if (e.name.toLowerCase() !== 'sort' || args.length !== 1 || list?.kind !== 'named' || arg?.kind !== 'named') return;
  let compares: string | undefined;
  if (arg.user) {
    const implemented = arg.user.decl.implements.find((t) => /^(system\.)?comparator$/i.test(t.name));
    compares = implemented?.args[0]?.name;
  } else if (/^comparator$/i.test(arg.name) && arg.args[0]?.kind === 'named') compares = arg.args[0].name;
  if (!compares) return;
  const [elem, cmp] = [list.name.toLowerCase(), compares.toLowerCase()];
  if (cmp === elem || cmp === 'object') return;
  if (!(PRIMITIVE_NAMES.has(elem) || PRIMITIVE_NAMES.has(cmp))) return;
  ck.report(`Incompatible Comparator argument type: ${compares}, for collection: List<${list.name}>`, e.loc);
}

const PRIMITIVE_NAMES = new Set(['integer', 'long', 'decimal', 'double', 'string', 'boolean']);

export function instanceCall(ck: Checker, t: StaticType, name: string, args: StaticType[], missing: (type: string) => void, at?: A.CallExpr): StaticType {
  if (t.kind !== 'named') return UNKNOWN;
  const cls = t.user;
  if (!cls) {
    // A record has SObject's methods, whatever class shares its object's name (cases sobjects/188-190).
    const sobject = t.sobject && ck.natives.findClass('SObject');
    if (at && sobject && lacksMethod(ck.natives, sobject, at)) return missing(formatStatic(t)), UNKNOWN;
    const native = t.sobject ? undefined : ck.natives.findClass(t.name);
    // A record's `get` is SObject's, an Object, so a null it gives takes an Object overload (`Date.valueOf(c.get(field))`, case dates/073).
    if (!native && t.sobject && name.toLowerCase() === 'get' && args.length === 1) return named('Object');
    if (!native) return UNKNOWN;
    // Java's Map.entrySet() is there and hidden (types/088).
    if (at && !args.length && native.name.toLowerCase() === 'map' && name.toLowerCase() === 'entryset') {
      ck.report(`Method is not visible: Object ${formatStatic(t)}.entrySet()`, at.loc);
      return UNKNOWN;
    }
    // A name Apex does not have (types/036, 081-087, 089).
    if (at && lacksMethod(ck.natives, native, at)) return missing(formatStatic(t)), UNKNOWN;
    // Set.removeAll requires matching element types even when String converts to Id (collections/116).
    if (native.name.toLowerCase() === 'set' && name.toLowerCase() === 'removeall' && args[0]?.kind === 'named') {
      const element = t.args[0];
      const source = args[0].args[0];
      if (element?.kind === 'named' && source?.kind === 'named' && !sameStatic(element, source)) return missing(formatStatic(t)), UNKNOWN;
    }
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

/**
 * What the non-user superclass at the top of a class's lineage says about a method name: 'has' it,
 * 'lacks' it (the registry knows the native class), or 'unknown' (the base is not in the registry);
 * undefined when the lineage ends in a user class.
 */
function baseHas(ck: Checker, cls: UserClass, name: string): 'has' | 'lacks' | 'unknown' | undefined {
  const base = ck.table.foreignBase(cls);
  if (!base) return undefined;
  const native = ck.natives.findClass(base.name);
  if (!native) return 'unknown';
  const key = name.toLowerCase();
  return ck.natives.lineage(native).some((n) => n.instance.has(key) || n.statics.has(key)) ? 'has' : 'lacks';
}

/** Methods every object has, and those every enum constant has. */
export function objectMethod(ck: Checker, cls: UserClass, name: string, args: StaticType[]): StaticType | undefined {
  const key = `${name.toLowerCase()}/${args.length}`;
  const common: Record<string, string> = { 'equals/1': 'Boolean', 'hashcode/0': 'Integer', 'tostring/0': 'String' };
  const enums: Record<string, string> = { 'name/0': 'String', 'ordinal/0': 'Integer' };
  // clone() gives a shallow copy of the same class (case objects/031).
  if (key === 'clone/0' && cls.decl.typeKind === 'class') return classType(ck, cls);
  const r = common[key] ?? (cls.decl.typeKind === 'enum' ? enums[key] : undefined);
  return r ? named(r) : undefined;
}

export function enumStatic(ck: Checker, cls: UserClass, name: string, args: StaticType[]): StaticType | undefined {
  const key = `${name.toLowerCase()}/${args.length}`;
  if (key === 'values/0') return nativeNamed(ck, 'List', [classType(ck, cls)]);
  if (key === 'valueof/1') return classType(ck, cls);
  return undefined;
}

/** User methods by name over the class's lineage, and its interfaces when called on a value. */
export function candidates(ck: Checker, cls: UserClass, name: string, withInterfaces: boolean): Candidate[] {
  const key = name.toLowerCase();
  const owners = [...ck.table.lineage(cls), ...(withInterfaces ? ck.table.interfaces(cls) : [])];
  return owners.flatMap((owner) => (owner.methods.get(key) ?? []).map((m) => ({ m, owner })));
}

/**
 * The return type of the overload that fits the arguments; undefined when
 * none can fit. Where the call takes one of them for certain, its type; else
 * fits that disagree give unknown. With `at`, the choice is kept for the call,
 * and fits where no overload is at least as specific as all the others are
 * reported as ambiguous (cases objects/101-103).
 */
export function choose(ck: Checker, cands: Candidate[], args: StaticType[], at?: A.CallExpr): StaticType | undefined {
  const owner = (c: Candidate) => c.owner;
  const fits = cands.filter(
    (c) => c.m.params.length === args.length && c.m.params.every((p, i) => ck.assignable(args[i]!, ck.resolveRef(p.type, owner(c))) !== 'no'),
  );
  if (!fits.length) return undefined;
  if (at && ambiguous(ck, fits, args)) ck.report(`Ambiguous method signature: void ${at.name}(${args.map(formatStatic).join(', ')})`, at.loc);
  const chosen = at && chooseAt(ck, at, fits, args);
  const returns = (chosen ? [chosen] : fits).map((c) => (c.m.returnType ? ck.resolveRef(c.m.returnType, owner(c)) : VOID));
  return returns.every((r) => sameStatic(r, returns[0]!)) ? returns[0]! : UNKNOWN;
}

/**
 * Whether the fitting overloads certainly have no best one. Reported only when
 * every fit surely accepts the arguments and every parameter comparison is
 * decided; anything the checker cannot decide stays silent.
 */
function ambiguous(ck: Checker, fits: Candidate[], args: StaticType[]): boolean {
  if (fits.length < 2) return false;
  const params = (c: Candidate) => c.m.params.map((p) => ck.resolveRef(p.type, c.owner));
  const all = fits.map(params);
  if (!fits.every((c, k) => all[k]!.every((p, i) => ck.assignable(args[i]!, p) === 'yes'))) return false;
  // Object accepts every type and is accepted by none but itself.
  const isObject = (c: Candidate, i: number) => /^(system\.)?object$/i.test(c.m.params[i]!.type.name);
  const rank = (x: Candidate, y: Candidate): Rank[] => {
    const xs = all[fits.indexOf(x)]!;
    const ys = all[fits.indexOf(y)]!;
    return xs.map((t, i) => (isObject(y, i) ? 'yes' : isObject(x, i) ? 'no' : ck.assignable(t, ys[i]!)));
  };
  if (fits.some((x) => fits.some((y) => x !== y && rank(x, y).includes('maybe')))) return false;
  // An overload that every other one accepts parameter by parameter is the best.
  return mostSpecific(fits, rank, false).length === 0;
}

/** A native method's return type, with type variables bound to the receiver's type arguments. Never reports. */
export function nativeCall(ck: Checker, methods: Map<string, NativeSig[]>, name: string, args: StaticType[], typeArgs: StaticType[], typeParams: string[] = []): StaticType | undefined {
  const bind = (v: string) => typeArgs[typeParams.indexOf(v)];
  const sigs = (methods.get(name.toLowerCase()) ?? []).filter((s) => s.params.length === args.length);
  // The declared types decide the overload, as the org's compile does: `Math.ceil` of a Decimal is the Decimal one, not the Double one (the rule the runtime shares, case numbers/112).
  const refusedBy = (p: string, a: StaticType) => a.kind === 'named' && declaredTypeRefused(a.name, p);
  const fits = sigs.filter((s) => s.params.every((p, i) => !refusedBy(p, args[i]!) && ck.assignable(args[i]!, parseSig(ck, p, bind)) !== 'no'));
  if (!fits.length) return undefined;
  const returns = fits.map((s) => parseSig(ck, s.returns, bind));
  return returns.every((r) => sameStatic(r, returns[0]!)) ? returns[0]! : UNKNOWN;
}
