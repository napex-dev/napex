// Interpreter: types at run time — casts, instanceof, resolving written types. `owner` is the class whose code writes the type.

import type * as A from '@napex/apex-parser';
import { ApexException, NotImplementedError, datetimeOfDate, string, idFromText, isIdText, temporalOf, toApexString, sobjectOf, type ApexObject, type ApexType, type Value, type SObjectDescribe } from '@napex/apex-model';
import { isNumber, narrowCast, numericTag, widenCast } from '../operators/ops.ts';
import { splitTop, type UserClass } from '@napex/apex-type-checker';
import { PRIMITIVE_NAMES, PRIMITIVE_CONFORMS, sameType, formatTypeTight } from '../program/type-names.ts';
import type { Build, CodeFrame } from '../program/scope.ts';
import { classOf, lineage, lookupClass, nativeBase, nativeClassOfObject, sobjectType, typeNames } from '../program/classes.ts';
import { staticType } from './static-types.ts';
import { subtype } from './subtyping.ts';
import type { NativeClass } from '../program/registry.ts';
import { Program } from '../program/program.ts';

export type ResolvedType = { user: UserClass } | { native: NativeClass } | { sobject: SObjectDescribe };

export function cast(program: Program, e: A.CastExpr, v: Value, owner: UserClass | undefined, b: Build, script: CodeFrame | undefined): Value {
  if (v === null) return null;
  if (/^(system\.)?id$/i.test(e.type.name)) {
    if (v.t === 'String') return string(idFromText(v.v));
    throw new ApexException('System.TypeException', `Invalid id: ${toApexString(v)}`);
  }
  if (v.t === 'Ref' && v.v.queryResult && (e.type.name.toLowerCase() === 'sobject' || sobjectType(program, e.type.name))) {
    const row = onlyRow(v.v);
    if (conforms(program, row!, e.type, owner)) return row;
    throw new ApexException('System.TypeException', `Invalid conversion from runtime type ${formatRuntimeType(v.v.type)} to ${formatCastTarget(program, e.type, owner)}`);
  }
  if (/^(system\.)?datetime$/i.test(e.type.name)) {
    const midnight = datetimeOfDate(v);
    if (midnight) return midnight;
  }
  const to = numericTag(e.type.name);
  if (to && isNumber(v)) {
    if (conforms(program, v, e.type, owner)) return widenCast(v, to);
    const from = staticType(program, e.value, owner, b, script);
    if (from === undefined) throw new NotImplementedError(`narrowing cast to ${to} of an expression whose static type is unknown`, e.loc);
    if (numericTag(from) && to !== 'Decimal' && to !== 'Double') return narrowCast(v, to);
  } else if (conforms(program, v, e.type, owner)) return v;
  const written = e.type.name.replace(/^system\./i, '');
  const target = numericTag(written) ?? (PRIMITIVE_NAMES[written.toLowerCase()] ? written : formatCastTarget(program, e.type, owner));
  throw new ApexException('System.TypeException', `Invalid conversion from runtime type ${v.t === 'Ref' ? formatRuntimeType(v.v.type) : v.t} to ${target}`);
}

export function instanceOf(program: Program, e: A.InstanceOfExpr, v: Value, owner: UserClass | undefined): boolean {
  if (v === null) return false;
  if (temporalOf(v)?.kind === 'Date' && e.type.name.toLowerCase().replace(/^system\./, '') === 'datetime') return true;
  return conforms(program, v, e.type, owner);
}

function formatRuntimeType(t: ApexType): string {
  const arg = (a: ApexType): string => (a.name === 'Object' && !a.args.length ? 'ANY' : formatRuntimeType(a));
  return t.args.length ? `${t.name}<${t.args.map(arg).join(',')}>` : t.name;
}

function isBatchable(program: Program, t: A.TypeRef): boolean {
  return program.natives.findClass(t.name)?.name.toLowerCase() === 'batchable';
}

function formatCastTarget(program: Program, t: A.TypeRef, owner: UserClass | undefined): string {
  if (isBatchable(program, t)) return 'Database.Batchable';
  return formatTypeTight(knownType(program, t, owner));
}

export function conforms(program: Program, v: Exclude<Value, null>, t: A.TypeRef, owner: UserClass | undefined): boolean {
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
  if (!t.args.length) return true;
  if (isBatchable(program, t)) return true;
  const wanted = apexType(program, t, owner).args;
  const declared = implementedArgs(program, v.v, t);
  if (declared) return declared.length === wanted.length && declared.every((a, i) => sameType(a, wanted[i]));
  const actual = v.v.type.args;
  const base = program.natives.findClass(t.name)?.name.toLowerCase();
  if (base === 'list' && actual[0]?.name.toLowerCase() === 'sobject' && !actual[0].args.length && wanted[0] && !wanted[0].args.length && sobjectType(program, wanted[0].name)) return true;
  if (base === 'list' && actual[0]?.name === 'String' && wanted[0]?.name.toLowerCase() === 'id') {
    for (const item of (v.v.native as { items: Value[] }).items) if (item?.t === 'String' && item.v !== '') idFromText(item.v);
    return true;
  }
  if (base === 'list') return subtype(program, actual[0], wanted[0], t.loc);
  if (base === 'set') return sameType(actual[0], wanted[0]);
  if (base === 'map') return sameType(actual[0], wanted[0]) && subtype(program, actual[1], wanted[1], t.loc);
  return actual.length === wanted.length && actual.every((a, i) => sameType(a, wanted[i]));
}

function implementedArgs(program: Program, obj: ApexObject, t: A.TypeRef): ApexType[] | undefined {
  const cls = classOf(program, obj);
  const native = program.natives.findClass(t.name);
  if (!cls || !native) return undefined;
  for (const c of lineage(program, cls)) {
    for (const i of c.decl.implements) {
      if (program.natives.findClass(i.name) === native && i.args.length) return i.args.map((a) => apexType(program, a, c));
    }
  }
  return undefined;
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
  return program.natives.lineage(cls ? nativeBase(program, cls) : nativeClassOfObject(program, obj)).some((c) => c === t.native || c.interfaces?.some((i) => program.natives.findClass(i) === t.native));
}

export function apexType(program: Program, t: A.TypeRef, owner: UserClass | undefined): ApexType {
  const native = program.natives.findClass(t.name);
  const shadowed = native?.namespace && /^(system|schema)\./i.test(t.name) && lookupClass(program, native.name, owner);
  const spaced = native?.namespace && /^(approval|database)$/i.test(native.namespace) && t.name.toLowerCase().startsWith(`${native.namespace.toLowerCase()}.`);
  const name = (shadowed || spaced) && native ? `${native.namespace}.${native.name}` : lookupClass(program, t.name, owner)?.name ?? native?.name ?? sobjectType(program, t.name)?.name ?? t.name;
  return { name, args: t.args.map((a) => apexType(program, a, owner)) };
}

export function findTypeByName(program: Program, name: string): ApexType | null {
  const m = /^\s*([\w.]+)\s*(?:<(.*)>)?\s*$/.exec(name);
  if (!m) return null;
  const [, base, rest] = m as unknown as [string, string, string | undefined];
  if (rest !== undefined) {
    const native = program.natives.findClass(base);
    const resolved = splitTop(rest).map((a) => findTypeByName(program, a));
    if (!native || resolved.some((a) => a === null)) return null;
    return { name: native.name, args: resolved as ApexType[] };
  }
  const user = lookupClass(program, base, undefined);
  if (user) return { name: user.name, args: [] };
  const native = program.natives.findClass(base);
  if (native) return { name: native.name, args: [] };
  if (/^object$/i.test(base)) return { name: 'Object', args: [] };
  if (/^void$/i.test(base)) return VOID_TYPE;
  const sobject = sobjectType(program, base);
  return sobject ? { name: sobject.name, args: [] } : null;
}

export function onlyRow(list: ApexObject): Value {
  const rows = (list.native as { items: Value[] }).items;
  if (rows.length === 0) throw new ApexException('System.QueryException', 'List has no rows for assignment to SObject');
  if (rows.length > 1) throw new ApexException('System.QueryException', 'List has more than 1 row for assignment to SObject');
  return rows[0]!;
}
