// Checker: missing members — the native methods, properties, constructors and classes the code uses and the registry lacks, for `napex gaps`. Never a compile error (docs/explanation/design/language.md).

import type * as A from '@napex/apex-parser';
import { CUSTOM_METADATA_CLASS, CUSTOM_SETTING_CLASS } from '@napex/apex-model';
import { named, type StaticType } from '../types/static-type.ts';
import type { Checker, Ctx, NativeSig, NativeTypeInfo, Target } from '../checker.ts';
import { qualifiedName } from '../classes/qualified-name.ts';
import { sobjectDescribe } from '../database/soql.ts';
import { lacksMethod } from './unknown-methods.ts';

interface MissingMember {
  member: string;
  owner: string;
  name: string;
  loc: A.Loc;
}

export interface NativeUse {
  uses: number;
  unresolved: number;
  missing: MissingMember[];
}

type Missing = Omit<MissingMember, 'loc'>;

type Verdict = 'has' | 'unresolved' | Missing;

const CONSTRUCTOR = 'new';

const missing = (owner: string, name: string, given = ''): Missing => ({ member: `${name === CONSTRUCTOR ? `new ${owner}` : `${owner}.${name}`}${given}`, owner, name });

const noted = new WeakMap<Checker, WeakSet<A.Expr>>();

function note(ck: Checker, e: A.CallExpr | A.NewExpr | A.DotExpr, verdict: Verdict): void {
  let seen = noted.get(ck);
  if (!seen) noted.set(ck, (seen = new WeakSet()));
  if (seen.has(e)) return;
  seen.add(e);
  ck.nativeUse.uses++;
  if (verdict === 'unresolved') ck.nativeUse.unresolved++;
  else if (verdict !== 'has') ck.nativeUse.missing.push({ ...verdict, loc: e.loc });
}

const takes = (sigs: readonly { readonly params: readonly string[] }[] | undefined, arity: number): boolean => !!sigs?.some((s) => s.params.length === arity);

function lacking(owner: string, name: string, known: readonly { readonly params: readonly string[] }[] | undefined, arity: number): Verdict {
  return missing(owner, name, known?.length ? `(${arity} argument${arity === 1 ? '' : 's'})` : '');
}

export function noteNativeCall(ck: Checker, e: A.CallExpr, target: Target, ctx: Ctx): void {
  if ('cls' in target) return;
  if ('native' in target) return note(ck, e, staticVerdict(target.native, e));
  if ('foreign' in target) return note(ck, e, foreignVerdict(ck, e, ctx));
  const type = target.type;
  if (type.kind === 'named' && type.user) return;
  const native = type.kind === 'named' ? ck.natives.findClass(type.sobject ? 'SObject' : type.name) : undefined;
  note(ck, e, native && lacksMethod(ck.natives, native, e) ? 'has' : instanceVerdict(ck, type, e));
}

function staticVerdict(native: NativeTypeInfo, e: A.CallExpr): Verdict {
  const key = e.name.toLowerCase();
  if (native.absentStatics?.has(key) || native.removedStatics?.has(key)) return 'has';
  const sigs = native.statics.get(key);
  if (takes(sigs, e.args.length)) return 'has';
  if (native.enumConstants && ENUM_STATICS.has(`${key}/${e.args.length}`)) return 'has';
  return lacking(native.name, e.name, sigs, e.args.length);
}

const ENUM_STATICS = new Set(['values/0', 'valueof/1']);
const ENUM_METHODS = new Set(['name/0', 'tostring/0', 'ordinal/0', 'equals/1']);

function instanceVerdict(ck: Checker, t: StaticType, e: A.CallExpr): Verdict {
  if (t.kind !== 'named') return 'unresolved';
  const key = e.name.toLowerCase();
  const native = ck.natives.findClass(t.sobject ? 'SObject' : t.name);
  if (!native) return 'unresolved';
  if (key === 'adderror' && e.target?.kind === 'Dot') return 'has';
  if (native.enumConstants) return ENUM_METHODS.has(`${key}/${e.args.length}`) ? 'has' : missing(native.name, e.name);
  const lineage = [...ck.natives.lineage(native), ...(native.name === 'Id' ? ck.natives.lineage(ck.natives.findClass('String')) : [])];
  if (lineage.every((c) => !c.instance.size && !c.constructors?.length)) return 'unresolved';
  const sigs = lineage.flatMap((c): NativeSig[] => c.instance.get(key) ?? []);
  if (takes(sigs, e.args.length) || (key === 'tostring' && !e.args.length && !t.sobject)) return 'has';
  if (!t.sobject && isObjectToo(ck, native)) return 'unresolved';
  return lacking(native.name, e.name, sigs, e.args.length);
}

function foreignVerdict(ck: Checker, e: A.CallExpr, ctx: Ctx): Verdict {
  const written = e.target && qualifiedName(e.target);
  if (!written) return 'unresolved';
  const object = sobjectDescribe(ck, written.replace(/^schema\./i, ''));
  if (object) {
    const key = e.name.toLowerCase();
    if (key === 'getsobjecttype' && !e.args.length) return 'has';
    const statics = /__mdt$/i.test(object.name) ? CUSTOM_METADATA_CLASS : object.customSetting ? CUSTOM_SETTING_CLASS : undefined;
    if (!statics && /__c$/i.test(object.name)) return 'unresolved';
    const sigs = statics && ck.natives.findClass(statics)?.statics.get(key);
    return takes(sigs, e.args.length + 1) ? 'has' : missing(object.name, e.name);
  }
  if (/^(system\.)?label\./i.test(written)) return instanceVerdict(ck, named('String'), e);
  const parts = written.split('.');
  for (let n = parts.length - 1; n > 0; n--) {
    const prefix = parts.slice(0, n).join('.');
    if (sobjectDescribe(ck, prefix) || ck.table.lookup(prefix, ctx.owner) || ck.natives.findClass(prefix)) return 'unresolved';
  }
  return ofPlatform(ck, written) ? missing(written, e.name) : 'unresolved';
}

export function noteNativeMember(ck: Checker, e: A.DotExpr, left: Target): void {
  if ('native' in left) return note(ck, e, staticMemberVerdict(ck, left.native, e.name));
  if (!('type' in left) || left.type.kind !== 'named' || left.type.user || left.type.sobject) return;
  const native = ck.natives.findClass(left.type.name);
  if (!native || native.name === 'SObject') return note(ck, e, 'unresolved');
  const lineage = ck.natives.lineage(native);
  if (lineage.some((c) => c.getters || c.fields?.has(e.name.toLowerCase()))) return note(ck, e, 'has');
  note(ck, e, lineage.some((c) => c.memberLookup) || isObjectToo(ck, native) ? 'unresolved' : missing(native.name, e.name));
}

function isObjectToo(ck: Checker, native: NativeTypeInfo): boolean {
  return !!sobjectDescribe(ck, native.name);
}

function staticMemberVerdict(ck: Checker, native: NativeTypeInfo, name: string): Verdict {
  const key = name.toLowerCase();
  if (native.properties?.has(key) || native.enumConstants?.some((c) => (c.native as { name: string }).name.toLowerCase() === key)) return 'has';
  if (/^(system|schema)$/i.test(native.name) && (key === 'label' || sobjectDescribe(ck, name))) return 'has';
  return native.name === 'Label' || native.staticLookup || isObjectToo(ck, native) ? 'unresolved' : missing(native.name, name);
}

function ofPlatform(ck: Checker, name: string): boolean {
  return !/__\w+$/.test(name) && ck.orgTypes?.mayBeType(name) !== false;
}

export function noteNativeNew(ck: Checker, e: A.NewExpr, t: StaticType): void {
  if (t.kind === 'named' && (t.user || t.sobject)) return;
  const native = t.kind === 'named' ? ck.natives.findClass(t.name) : undefined;
  if (!native) return note(ck, e, ofPlatform(ck, e.type.name) ? missing(e.type.name, CONSTRUCTOR) : 'unresolved');
  if (native.exactConstructors) return note(ck, e, 'has');
  const ctors = ck.natives.lineage(native).find((c) => c.constructors?.length)?.constructors;
  note(ck, e, takes(ctors, e.args.length) ? 'has' : lacking(native.name, CONSTRUCTOR, ctors, e.args.length));
}
