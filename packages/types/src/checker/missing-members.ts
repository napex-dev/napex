// Checker: missing members — the native methods, properties, constructors and classes the code uses and the registry lacks, for `napex gaps`. Never a compile error (docs/explanation/design/language.md).

import type * as A from '@napex/parser';
import { CUSTOM_METADATA_CLASS, CUSTOM_SETTING_CLASS } from '@napex/plugin-api';
import { named, type StaticType } from '../static-type.ts';
import type { Checker, Ctx, NativeSig, NativeTypeInfo, Target } from '../checker.ts';
import { qualifiedName } from '../qualified-name.ts';
import { sobjectDescribe } from './soql.ts';
import { lacksMethod } from './unknown-methods.ts';

/** A native member the code uses and the registry lacks: `System.abortJob`, `new Http(1 argument)`. */
export interface MissingMember {
  member: string;
  loc: A.Loc;
}

/** What a check saw of the uses of native classes. */
export interface NativeUse {
  /** The calls on a native class or an unknown type, the properties read of a native one, and the `new` of either. */
  uses: number;
  /** Those whose receiver's type the checker cannot tell: they may be missing too. */
  unresolved: number;
  missing: MissingMember[];
}

type Verdict = 'has' | 'unresolved' | { missing: string };

const noted = new WeakMap<Checker, WeakSet<A.Expr>>();

/** Counts a use once, however often the checker visits its expression. */
function note(ck: Checker, e: A.CallExpr | A.NewExpr | A.DotExpr, verdict: Verdict): void {
  let seen = noted.get(ck);
  if (!seen) noted.set(ck, (seen = new WeakSet()));
  if (seen.has(e)) return;
  seen.add(e);
  ck.nativeUse.uses++;
  if (verdict === 'unresolved') ck.nativeUse.unresolved++;
  else if (verdict !== 'has') ck.nativeUse.missing.push({ member: verdict.missing, loc: e.loc });
}

const takes = (sigs: { params: string[] }[] | undefined, arity: number): boolean => !!sigs?.some((s) => s.params.length === arity);

/** The member as a user would search for it; the number of arguments is named only when the name itself is known. */
function lacking(member: string, known: { params: string[] }[] | undefined, arity: number): Verdict {
  return { missing: known?.length ? `${member}(${arity} argument${arity === 1 ? '' : 's'})` : member };
}

/** Judges `target.name(args)` by the rules the runtime dispatches with. Calls on user classes are not native uses. */
export function noteNativeCall(ck: Checker, e: A.CallExpr, target: Target, ctx: Ctx): void {
  if ('cls' in target) return;
  if ('native' in target) return note(ck, e, staticVerdict(target.native, e));
  if ('foreign' in target) return note(ck, e, foreignVerdict(ck, e, ctx));
  const type = target.type;
  if (type.kind === 'named' && type.user) return;
  // The org has no such method either: the compile error, not a gap.
  const native = type.kind === 'named' ? ck.natives.findClass(type.sobject ? 'SObject' : type.name) : undefined;
  note(ck, e, native && lacksMethod(ck.natives, native, e) ? 'has' : instanceVerdict(ck, type, e));
}

function staticVerdict(native: NativeTypeInfo, e: A.CallExpr): Verdict {
  const key = e.name.toLowerCase();
  // The org has no such method either: a compile error, not a gap.
  if (native.absentStatics?.has(key) || native.removedStatics?.has(key)) return 'has';
  const sigs = native.statics.get(key);
  if (takes(sigs, e.args.length)) return 'has';
  if (native.enumConstants && ENUM_STATICS.has(`${key}/${e.args.length}`)) return 'has';
  return lacking(`${native.name}.${e.name}`, sigs, e.args.length);
}

const ENUM_STATICS = new Set(['values/0', 'valueof/1']);
const ENUM_METHODS = new Set(['name/0', 'tostring/0', 'ordinal/0', 'equals/1']);

function instanceVerdict(ck: Checker, t: StaticType, e: A.CallExpr): Verdict {
  if (t.kind !== 'named') return 'unresolved';
  const key = e.name.toLowerCase();
  const native = ck.natives.findClass(t.sobject ? 'SObject' : t.name);
  if (!native) return 'unresolved';
  // `record.Field.addError(...)` marks the record; the field's own type has no such method.
  if (key === 'adderror' && e.target?.kind === 'Dot') return 'has';
  if (native.enumConstants) return ENUM_METHODS.has(`${key}/${e.args.length}`) ? 'has' : { missing: `${native.name}.${e.name}` };
  // An Id is held as a String at run time, and has its methods.
  const lineage = [...ck.natives.lineage(native), ...(native.name === 'Id' ? ck.natives.lineage(ck.natives.findClass('String')) : [])];
  // An interface: the class that implements it has the method.
  if (lineage.every((c) => !c.instance.size && !c.constructors?.length)) return 'unresolved';
  const sigs = lineage.flatMap((c): NativeSig[] => c.instance.get(key) ?? []);
  if (takes(sigs, e.args.length) || (key === 'tostring' && !e.args.length && !t.sobject)) return 'has';
  if (!t.sobject && isObjectToo(ck, native)) return 'unresolved';
  return lacking(`${native.name}.${e.name}`, sigs, e.args.length);
}

/** A call on a name that is no variable, user class or native class: an object's own statics, or a class the registry lacks. */
function foreignVerdict(ck: Checker, e: A.CallExpr, ctx: Ctx): Verdict {
  const written = e.target && qualifiedName(e.target);
  if (!written) return 'unresolved';
  const object = sobjectDescribe(ck, written.replace(/^schema\./i, ''));
  if (object) {
    const key = e.name.toLowerCase();
    if (key === 'getsobjecttype' && !e.args.length) return 'has';
    const statics = /__mdt$/i.test(object.name) ? CUSTOM_METADATA_CLASS : object.customSetting ? CUSTOM_SETTING_CLASS : undefined;
    // A custom object whose source does not say it is a setting: the definition may be a package's that the project does not hold.
    if (!statics && /__c$/i.test(object.name)) return 'unresolved';
    const sigs = statics && ck.natives.findClass(statics)?.statics.get(key);
    // Those statics take the object's name first.
    return takes(sigs, e.args.length + 1) ? 'has' : { missing: `${object.name}.${e.name}` };
  }
  // A label is a String, whether or not the project has its source.
  if (/^(system\.)?label\./i.test(written)) return instanceVerdict(ck, named('String'), e);
  // `Account.SObjectType.getDescribe()`, `System.LoggingLevel.ERROR.name()`: a member of something known, whose type the checker does not tell.
  const parts = written.split('.');
  for (let n = parts.length - 1; n > 0; n--) {
    const prefix = parts.slice(0, n).join('.');
    if (sobjectDescribe(ck, prefix) || ck.table.lookup(prefix, ctx.owner) || ck.natives.findClass(prefix)) return 'unresolved';
  }
  return ofPlatform(ck, written) ? { missing: `${written}.${e.name}` } : 'unresolved';
}

/** Judges `left.name` read or assigned: a static member of a native class, or a property of a native value. */
export function noteNativeMember(ck: Checker, e: A.DotExpr, left: Target): void {
  if ('native' in left) return note(ck, e, staticMemberVerdict(ck, left.native, e.name));
  if (!('type' in left) || left.type.kind !== 'named' || left.type.user || left.type.sobject) return;
  const native = ck.natives.findClass(left.type.name);
  if (!native || native.name === 'SObject') return note(ck, e, 'unresolved');
  const lineage = ck.natives.lineage(native);
  // Where the class lists its properties, a name it lacks is the compile error, not a gap.
  if (lineage.some((c) => c.getters || c.fields?.has(e.name.toLowerCase()))) return note(ck, e, 'has');
  // A member named by data is known only when the value is.
  note(ck, e, lineage.some((c) => c.memberLookup) || isObjectToo(ck, native) ? 'unresolved' : { missing: `${native.name}.${e.name}` });
}

/** `Site`, `Domain`: a class and an object of one name, so a variable of it may hold a record (case tests/Tst_SiteRows). */
function isObjectToo(ck: Checker, native: NativeTypeInfo): boolean {
  return !!sobjectDescribe(ck, native.name);
}

function staticMemberVerdict(ck: Checker, native: NativeTypeInfo, name: string): Verdict {
  const key = name.toLowerCase();
  if (native.properties?.has(key) || native.enumConstants?.some((c) => (c.native as { name: string }).name.toLowerCase() === key)) return 'has';
  // `Schema.Account`, `System.Label`: a name in a namespace that is a native class too.
  if (/^(system|schema)$/i.test(native.name) && (key === 'label' || sobjectDescribe(ck, name))) return 'has';
  return native.staticLookup || isObjectToo(ck, native) ? 'unresolved' : { missing: `${native.name}.${name}` };
}

/** Whether an unknown name can be the platform's: a custom name, or one the org is known not to have, is the project's to supply (`napex check`). */
function ofPlatform(ck: Checker, name: string): boolean {
  return !/__\w+$/.test(name) && ck.orgTypes?.mayBeType(name) !== false;
}

/** Judges `new T(args)` of a type that is no user class and no object. `t` is the type as the checker resolved it. */
export function noteNativeNew(ck: Checker, e: A.NewExpr, t: StaticType): void {
  if (t.kind === 'named' && (t.user || t.sobject)) return;
  const native = t.kind === 'named' ? ck.natives.findClass(t.name) : undefined;
  if (!native) return note(ck, e, ofPlatform(ck, e.type.name) ? { missing: `new ${e.type.name}` } : 'unresolved');
  // The registry lists every constructor the org has: another one is a compile error.
  if (native.exactConstructors) return note(ck, e, 'has');
  const ctors = ck.natives.lineage(native).find((c) => c.constructors?.length)?.constructors;
  note(ck, e, takes(ctors, e.args.length) ? 'has' : lacking(`new ${native.name}`, ctors, e.args.length));
}
