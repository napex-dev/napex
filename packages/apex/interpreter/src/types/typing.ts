// Interpreter: types at run time — casts, instanceof, resolving written types. `owner` is the class whose code writes the type.

import type * as A from '@napex/apex-parser';
import { ApexException, NAN_DECIMAL, NotImplementedError, decimal, asString, datetimeOfDate, formatRuntimeType, toId, isIdText, readAsIds, temporalOf, toApexString, sobjectOf, type ApexObject, type ApexType, type Value, type SObjectDescribe } from '@napex/apex-model';
import { isNumber, narrowCast, numericTag, widenCast } from '../operators/ops.ts';
import { splitTop, type UserClass } from '@napex/apex-type-checker';
import { PRIMITIVE_NAMES, PRIMITIVE_CONFORMS, isIdTypeName } from '../program/type-names.ts';
import type { Build, CodeFrame } from '../program/scope.ts';
import { classOf, lookupClass, nativeBase, nativeClassOfObject, sobjectType, typeNames } from '../program/classes.ts';
import { staticType } from './static-types.ts';
import { erasesTypeArgs, subtype } from './subtyping.ts';
import { castSourceName, castTargetName } from './cast-names.ts';
import type { NativeClass } from '../program/registry.ts';
import { Program } from '../program/program.ts';

export type ResolvedType = { user: UserClass } | { native: NativeClass } | { sobject: SObjectDescribe };

export function cast(program: Program, e: A.CastExpr, v: Value, owner: UserClass | undefined, b: Build, script: CodeFrame | undefined): Value {
  if (v === null) return null;
  if (isIdTypeName(e.type.name)) {
    if (v.t === 'String') return toId(v);
    throw new ApexException('System.TypeException', `Invalid id: ${toApexString(v)}`);
  }
  if (v.t === 'Ref' && v.v.queryResult && (e.type.name.toLowerCase() === 'sobject' || sobjectType(program, e.type.name))) {
    const row = onlyRow(v.v);
    if (conforms(program, row!, e.type, owner)) return row;
    throw new ApexException('System.TypeException', `Invalid conversion from runtime type ${castSourceName(program, v, owner, e.loc)} to ${formatCastTarget(program, e.type, owner)}`);
  }
  if (/^(system\.)?datetime$/i.test(e.type.name)) {
    const midnight = datetimeOfDate(v);
    if (midnight) return midnight;
  }
  const to = numericTag(e.type.name);
  if (to && isNumber(v)) {
    const held = conforms(program, v, e.type, owner);
    if (held && !(to === 'Decimal' && v.t === 'Double' && Number.isNaN(v.v))) return widenCast(v, to);
    const from = staticType(program, e.value, owner, b, script);
    if (held) return from?.toLowerCase() === 'object' ? decimal(NAN_DECIMAL) : widenCast(v, to);
    if (from === undefined) throw new NotImplementedError(`narrowing cast to ${to} of an expression whose static type is unknown`, e.loc);
    if (numericTag(from) && to !== 'Decimal' && to !== 'Double') return narrowCast(v, to);
  } else if (conforms(program, v, e.type, owner, () => castReadsTexts(program, e, owner, b, script))) return /^(system\.)?string$/i.test(e.type.name) ? asString(v) : v;
  const written = e.type.name.replace(/^system\./i, '');
  const target = numericTag(written) ?? (PRIMITIVE_NAMES[written.toLowerCase()] ? written : formatCastTarget(program, e.type, owner));
  throw new ApexException('System.TypeException', `Invalid conversion from runtime type ${iteratorClassName(program, v, e.loc) ?? castSourceName(program, v, owner, e.loc)} to ${target}`);
}

export function instanceOf(program: Program, e: A.InstanceOfExpr, v: Value, owner: UserClass | undefined): boolean {
  return v !== null && isOfType(program, v, e.type, owner);
}

function isOfType(program: Program, v: Exclude<Value, null>, type: A.TypeRef, owner: UserClass | undefined): boolean {
  if (v.t === 'Ref' && type.args.length === 2 && v.v.type.name === 'Map' && program.natives.findClass(type.name)?.name === 'Map') {
    const texts = textsReadAsIds(v.v, apexType(program, type, owner).args);
    if (texts) {
      readAsIds(texts);
      return true;
    }
  }
  if (temporalOf(v)?.kind === 'Date' && type.name.toLowerCase().replace(/^system\./, '') === 'datetime') return true;
  return conforms(program, v, type, owner);
}

const written = (t: ApexType, loc: A.Loc): A.TypeRef => ({ name: t.name, args: t.args.map((a) => written(a, loc)), loc });

export function isInstanceOfType(program: Program, v: Exclude<Value, null>, type: ApexType, loc: A.Loc): boolean {
  return isOfType(program, v, written(type, loc), undefined);
}

function formatCastTarget(program: Program, t: A.TypeRef, owner: UserClass | undefined): string {
  return castTargetName(program, t, knownType(program, t, owner), owner);
}

const JAVA_CLASSES: Record<string, string> = {
  object: 'java.lang.Object',
  string: 'java.lang.String',
  boolean: 'java.lang.Boolean',
  integer: 'java.lang.Integer',
  long: 'java.lang.Long',
  double: 'java.lang.Double',
  decimal: 'java.math.BigDecimal',
  date: 'com.force.swag.soap.DateOnlyWrapper',
  datetime: 'java.util.Calendar',
  time: 'com.force.swag.soap.Time',
  blob: 'core.filemanager.BlobValue',
  id: 'com.force.swag.id.ID',
  sobject: 'com.salesforce.api.entity.SObject',
  aggregateresult: 'com.salesforce.api.entity.AggregateResult',
  type: 'System.Type',
  sobjecttype: 'com.salesforce.api.Schema.SObjectType',
  sobjectfield: 'com.salesforce.api.Schema.SObjectField',
  exception: 'java.lang.Exception',
  nullpointerexception: 'com.salesforce.api.exception.NullPointerException',
  http: 'com.salesforce.api.System.Http',
  httprequest: 'com.salesforce.api.System.HttpRequest',
  version: 'com.salesforce.api.System.Version',
  iterable: 'System.Iterable',
};

const NESTING = new Set(['list', 'set', 'map']);

const PACKAGED = /__.+__/;

function javaName(program: Program, type: ApexType): string | undefined {
  const user = program.world.named(type.name.toLowerCase());
  if (user) return type.args.length ? undefined : type.name;
  const name = type.name.toLowerCase().replace(/^(system|schema)\./, '');
  if (NESTING.has(name)) {
    const inner = type.args.map((a) => javaName(program, a));
    return inner.length && inner.every(Boolean) ? `com.salesforce.api.fast.${program.natives.findClass(name)!.name}..l${inner.join('..c')}..r` : undefined;
  }
  if (JAVA_CLASSES[name]) return JAVA_CLASSES[name];
  const sobject = sobjectType(program, type.name);
  return sobject && !PACKAGED.test(sobject.name) ? `com.salesforce.api.entity.${sobject.name}` : undefined;
}

function iteratorClassName(program: Program, v: Exclude<Value, null>, loc: A.Loc): string | undefined {
  const source = v.t === 'Ref' && v.v.type.name === 'Iterator' ? (v.v.native as { over?: 'List' | 'Set' }).over : undefined;
  if (!source) return undefined;
  if (source === 'List') return 'system.ListIterator';
  const element = (v as { v: ApexObject }).v.type.args[0]!;
  const java = javaName(program, element);
  if (!java) throw new NotImplementedError(`the runtime type of an iterator over a set of ${formatRuntimeType(element)}`, loc);
  return `com.salesforce.api.fast.SetIterator..l${java}..r`;
}

function castReadsTexts(program: Program, e: A.CastExpr, owner: UserClass | undefined, b: Build, script: CodeFrame | undefined): boolean | undefined {
  const from = staticType(program, e.value, owner, b, script)?.toLowerCase().replace(/^system\./, '');
  return from === undefined ? undefined : from === 'list' || from === 'map';
}

function textsReadAsIds(v: ApexObject, wanted: readonly ApexType[]): Value[] | undefined {
  const base = v.type.name.toLowerCase();
  if ((base !== 'list' && base !== 'map') || v.type.args.at(-1)?.name !== 'String' || wanted.at(-1)?.name.toLowerCase() !== 'id') return undefined;
  const state = v.native as { items: Value[]; store: { entries(): { value: Value }[] } };
  return base === 'list' ? state.items : state.store.entries().map((entry) => entry.value);
}

export function conforms(program: Program, v: Exclude<Value, null>, t: A.TypeRef, owner: UserClass | undefined, readsTexts: () => boolean | undefined = () => true): boolean {
  const target = t.name.toLowerCase().replace(/^system\./, '');
  if (target === 'object') return true;
  if (target === 'id') return v.t === 'String' && isIdText(v.v);
  if (v.t !== 'Ref') {
    if (PRIMITIVE_NAMES[target]) return PRIMITIVE_CONFORMS[v.t].includes(target);
    knownType(program, t, owner);
    return false;
  }
  if (PRIMITIVE_NAMES[target]) return false;
  if (!isInstance(program, v.v, resolveType(program, t, owner))) return false;
  if (!t.args.length || erasesTypeArgs(program, t.name)) return true;
  const wanted = apexType(program, t, owner);
  const texts = textsReadAsIds(v.v, wanted.args);
  if (texts?.some((x) => x?.t === 'String' && x.v !== '' && !isIdText(x.v))) {
    const reads = readsTexts();
    if (reads === undefined) throw new NotImplementedError('a cast to Ids of texts that are no Ids, from an expression whose static type is unknown', t.loc);
    if (reads) readAsIds(texts);
  }
  return subtype(program, v.v.type, wanted, t.loc);
}

export function requireType(program: Program, t: A.TypeRef, owner: UserClass | undefined): void {
  if (t.name.toLowerCase().replace(/^system\./, '') !== 'object') knownType(program, t, owner);
  for (const a of t.args) requireType(program, a, owner);
}

const VOID_TYPE: ApexType = { name: 'void', args: [] };

export function classLiteralType(program: Program, t: A.TypeRef, owner: UserClass | undefined): ApexType {
  const missingFlow = /^flow\.interview\.[^.]+$/i.test(t.name) && !program.natives.findClass(t.name);
  return missingFlow ? { name: 'Flow.Interview', args: [] } : knownType(program, t, owner);
}

export function knownType(program: Program, t: A.TypeRef, owner: UserClass | undefined): ApexType {
  const name = t.name.toLowerCase();
  if (name === 'void') return VOID_TYPE;
  if (name !== 'object' && !PRIMITIVE_NAMES[name] && !lookupClass(program, t.name, owner) && !program.natives.findClass(t.name) && !sobjectType(program, t.name)) {
    throw new NotImplementedError(`type ${t.name}`, t.loc);
  }
  return apexType(program, t, owner);
}

export function resolveType(program: Program, t: A.TypeRef, owner: UserClass | undefined): ResolvedType {
  const user = lookupClass(program, t.name, owner);
  if (user) return { user };
  const native = program.natives.findClass(t.name);
  if (native) return { native };
  const sobject = sobjectType(program, t.name);
  if (sobject) return { sobject };
  throw new NotImplementedError(`type ${t.name}`, t.loc);
}

export function isInstance(program: Program, obj: ApexObject, t: ResolvedType): boolean {
  const cls = classOf(program, obj);
  if ('user' in t) return !!cls && typeNames(program, cls).has(t.user.name.toLowerCase());
  if ('sobject' in t) return !!sobjectOf(obj) && obj.type.name.toLowerCase() === t.sobject.name.toLowerCase();
  if (cls && t.native.namespace && typeNames(program, cls).has(`${t.native.namespace}.${t.native.name}`.toLowerCase())) return true;
  const native = cls ? nativeBase(program, cls) : nativeClassOfObject(program, obj);
  if (t.native.name === 'Iterable' && program.natives.typeNames(native).has('iterable')) return true;
  return program.natives.lineage(native).some((c) => c === t.native || c.interfaces?.some((i) => program.natives.findClass(i) === t.native));
}

export function apexType(program: Program, t: A.TypeRef, owner: UserClass | undefined): ApexType {
  const native = program.natives.findClass(t.name);
  const shadowed = native?.namespace && /^(system|schema)\./i.test(t.name) && lookupClass(program, native.name, owner);
  const spaced = native?.namespace && /^(approval|database)$/i.test(native.namespace) && t.name.toLowerCase().startsWith(`${native.namespace.toLowerCase()}.`);
  const name = (shadowed || spaced) && native ? `${native.namespace}.${native.name}` : lookupClass(program, t.name, owner)?.name ?? native?.name ?? sobjectType(program, t.name)?.name ?? t.name;
  return { name, args: t.args.map((a) => apexType(program, a, owner)) };
}

export function findTypeByName(program: Program, name: string, byName = false): ApexType | null {
  const m = /^\s*([\w.]+)\s*(?:<(.*)>)?\s*$/.exec(name);
  if (!m) return null;
  const [, base, rest] = m as unknown as [string, string, string | undefined];
  if (rest !== undefined) {
    const native = program.natives.findClass(base);
    const resolved = splitTop(rest).map((a) => findTypeByName(program, a, byName));
    if (!native || resolved.some((a) => a === null)) return null;
    return { name: native.name, args: resolved as ApexType[] };
  }
  const user = lookupClass(program, base, undefined);
  if (user) return byName && isPrivateInner(user) ? null : { name: user.name, args: [] };
  const native = program.natives.findClass(base);
  if (native) return { name: native.namespace && program.natives.namespaceRequired(native.name) ? `${native.namespace}.${native.name}` : native.name, args: [] };
  if (/^object$/i.test(base)) return { name: 'Object', args: [] };
  if (/^void$/i.test(base)) return VOID_TYPE;
  const sobject = sobjectType(program, base);
  return sobject ? { name: sobject.name, args: [] } : null;
}

const isPrivateInner = (cls: UserClass): boolean => !!cls.outer && !cls.decl.modifiers.some((m) => m === 'public' || m === 'global');

export const foundNoRow = (v: Value): boolean => v?.t === 'Ref' && !!v.v.queryResult && (v.v.native as { items: Value[] }).items.length === 0;

export function onlyRow(list: ApexObject): Value {
  const rows = (list.native as { items: Value[] }).items;
  if (rows.length === 0) throw new ApexException('System.QueryException', 'List has no rows for assignment to SObject');
  if (rows.length > 1) throw new ApexException('System.QueryException', 'List has more than 1 row for assignment to SObject');
  return rows[0]!;
}
