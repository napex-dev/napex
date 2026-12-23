// Interpreter: types at run time — casts, instanceof, resolving written types. `owner` is the class whose code writes the type.

import type * as A from '@napex/parser';
import {
  ApexException,
  NotImplementedError,
  datetimeOfDate,
  string,
  idFromText,
  isIdText,
  temporalOf,
  toApexString,
  sobjectOf,
  type ApexObject,
  type ApexType,
  type Value,
} from '@napex/plugin-api';
import { isNumber, narrowCast, numericTag, widenCast } from '../ops.ts';
import type { UserClass } from '@napex/types';
import { type ResolvedType, Interpreter, PRIMITIVES, PRIMITIVE_CONFORMS, sameType, formatTypeTight } from '../interpreter.ts';
import type { Build } from './compiled.ts';
import { classOf, lineage, lookupClass, nativeBase, nativeClassOfObject, sobjectType, typeNames } from './classes.ts';
import { onlyRow } from './convert.ts';
import { ready } from './objects.ts';
import { staticType } from './static-types.ts';
import { subtype } from './subtyping.ts';

export { asUserObject, classOf, lineage, lookupClass, madeFromSource, nativeBase, nativeClassOf, nativeClassOfObject, sobjectType, superOf, typeNames } from './classes.ts';

/**
 * `(T) v`. Numbers widen through any static type; they narrow only when the
 * operand's static type is numeric, else the cast fails like any other
 * (cases ops/006-011, 025-027).
 */
export function cast(rt: Interpreter, e: A.CastExpr, v: Value, owner: UserClass | undefined, b: Build): Value {
  if (v === null) return null;
  if (/^(system\.)?id$/i.test(e.type.name)) {
    if (v.t === 'String') return string(idFromText(v.v));
    throw new ApexException('System.TypeException', `Invalid id: ${toApexString(v)}`);
  }
  // A query result cast to one object is its one row, as in an assignment (case soql/156).
  if (v.t === 'Ref' && v.v.queryResult && (e.type.name.toLowerCase() === 'sobject' || sobjectType(rt, e.type.name))) {
    const row = onlyRow(v.v);
    if (conforms(rt, row!, e.type, owner)) return row;
    throw new ApexException('System.TypeException', `Invalid conversion from runtime type ${formatRuntimeType(v.v.type)} to ${formatCastTarget(rt, e.type, owner)}`);
  }
  // A Date held in an Object casts to the Datetime of its midnight in GMT; the other way fails (case dates/008).
  if (/^(system\.)?datetime$/i.test(e.type.name)) {
    const midnight = datetimeOfDate(v);
    if (midnight) return midnight;
  }
  const to = numericTag(e.type.name);
  if (to && isNumber(v)) {
    if (conforms(rt, v, e.type, owner)) return widenCast(v, to);
    const from = staticType(rt, e.value, owner, b);
    if (from === undefined) throw new NotImplementedError(`narrowing cast to ${to} of an expression whose static type is unknown`, e.loc);
    if (numericTag(from) && to !== 'Decimal' && to !== 'Double') return narrowCast(v, to);
  } else if (conforms(rt, v, e.type, owner)) return v;
  const written = e.type.name.replace(/^system\./i, '');
  const target = numericTag(written) ?? (PRIMITIVES[written.toLowerCase()] ? written : formatCastTarget(rt, e.type, owner));
  throw new ApexException('System.TypeException', `Invalid conversion from runtime type ${v.t === 'Ref' ? formatRuntimeType(v.v.type) : v.t} to ${target}`);
}

/** `v instanceof T`. A Date is also a Datetime to instanceof (case dates/001); a cast of one is not modelled. */
export function instanceOf(rt: Interpreter, e: A.InstanceOfExpr, v: Value, owner: UserClass | undefined): boolean {
  if (v === null) return false;
  if (temporalOf(v)?.kind === 'Date' && e.type.name.toLowerCase().replace(/^system\./, '') === 'datetime') return true;
  return conforms(rt, v, e.type, owner);
}

/** The runtime type in a failed cast's message: an Object type argument prints as ANY (types/037, 038). */
function formatRuntimeType(t: ApexType): string {
  const arg = (a: ApexType): string => (a.name === 'Object' && !a.args.length ? 'ANY' : formatRuntimeType(a));
  return t.args.length ? `${t.name}<${t.args.map(arg).join(',')}>` : t.name;
}

/** Whether `t` names Database.Batchable. */
function isBatchable(rt: Interpreter, t: A.TypeRef): boolean {
  return rt.natives.findClass(t.name)?.name.toLowerCase() === 'batchable';
}

/** System classes a failed cast names with their namespace (case sobjects/113); other system classes are unrecorded. */
const QUALIFIED_CAST_TARGETS = new Set(['address', 'location']);

/** The type named in a failed cast's message; Database.Batchable is named without its type argument (batchable/100). */
function formatCastTarget(rt: Interpreter, t: A.TypeRef, owner: UserClass | undefined): string {
  if (isBatchable(rt, t)) return 'Database.Batchable';
  const native = rt.natives.findClass(t.name);
  if (native && QUALIFIED_CAST_TARGETS.has(native.name.toLowerCase())) return `${native.namespace}.${native.name}`;
  return formatTypeTight(knownType(rt, t, owner));
}

/**
 * Whether `(T) v` succeeds, which is also `v instanceof T`. An Integer is a
 * Long, Decimal and Double; a Decimal is a Double and back. Lists and Map
 * values are covariant, Set elements and Map keys are not (cases ops/014, 015, 025).
 */
export function conforms(rt: Interpreter, v: Exclude<Value, null>, t: A.TypeRef, owner: UserClass | undefined): boolean {
  const target = t.name.toLowerCase().replace(/^system\./, '');
  if (target === 'object') return true;
  // An Id is a String at runtime (case dml/002, docs/explanation/design/data.md).
  if (target === 'id') return v.t === 'String' && isIdText(v.v);
  if (v.t !== 'Ref') {
    if (PRIMITIVES[target]) return PRIMITIVE_CONFORMS[v.t].includes(target);
    knownType(rt, t, owner);
    return false;
  }
  if (PRIMITIVES[target]) return false;
  if (!isInstance(rt, v.v, resolveType(rt, t, owner))) return false;
  if (!t.args.length) return true;
  // batchable/100: the org ignores Database.Batchable's type argument at run time.
  if (isBatchable(rt, t)) return true;
  const wanted = apexType(rt, t, owner).args;
  const declared = implementedArgs(rt, v.v, t);
  if (declared) return declared.length === wanted.length && declared.every((a, i) => sameType(a, wanted[i]));
  const actual = v.v.type.args;
  const base = rt.natives.findClass(t.name)?.name.toLowerCase();
  // A List<SObject> built by new, add or addAll casts to a list of any SObject type (types/031-038).
  if (base === 'list' && actual[0]?.name.toLowerCase() === 'sobject' && !actual[0].args.length && wanted[0] && !wanted[0].args.length && sobjectType(rt, wanted[0].name)) return true;
  // A List<String> is a List<Id> while every element is an Id, and stays the same list with the elements it holds;
  // one that is no Id fails the cast and instanceof alike (cases types/150, 151).
  if (base === 'list' && actual[0]?.name === 'String' && wanted[0]?.name.toLowerCase() === 'id') {
    for (const item of (v.v.native as { items: Value[] }).items) if (item?.t === 'String' && item.v !== '') idFromText(item.v);
    return true;
  }
  if (base === 'list') return subtype(rt, actual[0], wanted[0], t.loc);
  if (base === 'set') return sameType(actual[0], wanted[0]);
  if (base === 'map') return sameType(actual[0], wanted[0]) && subtype(rt, actual[1], wanted[1], t.loc);
  return actual.length === wanted.length && actual.every((a, i) => sameType(a, wanted[i]));
}

/**
 * batchable/009. The type arguments a user object's class gives a generic system interface it implements,
 * such as `Database.Batchable<SObject>`; undefined when the object's class does not implement it that way.
 */
function implementedArgs(rt: Interpreter, obj: ApexObject, t: A.TypeRef): ApexType[] | undefined {
  const cls = classOf(rt, obj);
  const native = rt.natives.findClass(t.name);
  if (!cls || !native) return undefined;
  for (const c of lineage(rt, cls)) {
    for (const i of c.decl.implements) {
      if (rt.natives.findClass(i.name) === native && i.args.length) return i.args.map((a) => apexType(rt, a, c));
    }
  }
  return undefined;
}

/**
 * A declared type must be one the runtime knows: an unknown name may be an
 * SObject or platform class, or invalid; only the mirror can tell (types/005).
 */
export function requireType(rt: Interpreter, t: A.TypeRef, owner: UserClass | undefined): void {
  if (t.name.toLowerCase().replace(/^system\./, '') !== 'object') knownType(rt, t, owner);
  for (const a of t.args) requireType(rt, a, owner);
}

/** What `void.class` denotes; Type.forName('void') finds it too (case types/080). */
const VOID_TYPE: ApexType = { name: 'void', args: [] };

/** The type a class literal `T.class` denotes. `Flow.Interview.<Name>.class` of a name the project has no flow of compiles and denotes `Flow.Interview` (case types/045). */
export function classLiteralType(rt: Interpreter, t: A.TypeRef, owner: UserClass | undefined): ApexType {
  const missingFlow = /^flow\.interview\.[^.]+$/i.test(t.name) && !rt.natives.findClass(t.name);
  return missingFlow ? { name: 'Flow.Interview', args: [] } : knownType(rt, t, owner);
}

/** A written type that must name a user or native class: class literals, cast targets. */
export function knownType(rt: Interpreter, t: A.TypeRef, owner: UserClass | undefined): ApexType {
  const name = t.name.toLowerCase();
  if (name === 'void') return VOID_TYPE;
  if (name !== 'object' && !PRIMITIVES[name] && !lookupClass(rt, t.name, owner) && !rt.natives.findClass(t.name) && !sobjectType(rt, t.name)) {
    throw new NotImplementedError(`type ${t.name}`, t.loc);
  }
  return apexType(rt, t, owner);
}

/** Looks a class up from the current code and readies it for use. */
export function findClass(rt: Interpreter, name: string, owner: UserClass | undefined): UserClass | undefined {
  const found = lookupClass(rt, name, owner);
  return found && ready(rt, found);
}

/** A type name as seen from the current code: user classes shadow native ones. */
export function resolveType(rt: Interpreter, t: A.TypeRef, owner: UserClass | undefined): ResolvedType {
  const user = lookupClass(rt, t.name, owner);
  if (user) return { user };
  const native = rt.natives.findClass(t.name);
  const sobject = sobjectType(rt, t.name);
  // A bare name that is an SObject type is the SObject, not a class of another namespace with the same name: `Document` is not `Dom.Document` (System's `Address` is the class).
  const elsewhere = !!native?.namespace && !/^(system|schema)$/i.test(native.namespace) && !t.name.includes('.');
  if (native && !(sobject && elsewhere)) return { native };
  if (sobject) return { sobject };
  throw new NotImplementedError(`type ${t.name}`, t.loc);
}

/** Whether an object is an instance of a type: its class, a superclass or interface, or a native superclass. */
export function isInstance(rt: Interpreter, obj: ApexObject, t: ResolvedType): boolean {
  const cls = classOf(rt, obj);
  if ('user' in t) return !!cls && typeNames(rt, cls).has(t.user.name.toLowerCase());
  if ('sobject' in t) return !!sobjectOf(obj) && obj.type.name.toLowerCase() === t.sobject.name.toLowerCase();
  if (cls && t.native.namespace && typeNames(rt, cls).has(`${t.native.namespace}.${t.native.name}`.toLowerCase())) return true;
  return rt.natives.lineage(cls ? nativeBase(rt, cls) : nativeClassOfObject(rt, obj)).includes(t.native);
}

/** The runtime type for a written type: user classes by qualified name, native classes by their registered name. */
export function apexType(rt: Interpreter, t: A.TypeRef, owner: UserClass | undefined): ApexType {
  const native = rt.natives.findClass(t.name);
  // `System.Request` next to a source class `Request`: the qualified name keeps the two types apart.
  const shadowed = native?.namespace && /^(system|schema)\./i.test(t.name) && lookupClass(rt, native.name, owner);
  // A class of the Approval or Database namespace keeps it in its name: `Approval.LockResult.class.getName()` (case dml/245).
  const spaced = native?.namespace && /^(approval|database)$/i.test(native.namespace) && t.name.toLowerCase().startsWith(`${native.namespace.toLowerCase()}.`);
  const name = (shadowed || spaced) && native ? `${native.namespace}.${native.name}` : lookupClass(rt, t.name, owner)?.name ?? native?.name ?? sobjectType(rt, t.name)?.name ?? t.name;
  return { name, args: t.args.map((a) => apexType(rt, a, owner)) };
}

/**
 * The type a name denotes, as Type.forName finds it: case-insensitive, with
 * the type's own spelling; `List<Account>` and `Map<String,Object>` too (case ops/040).
 */
export function findTypeByName(rt: Interpreter, name: string): ApexType | null {
  const m = /^\s*([\w.]+)\s*(?:<(.*)>)?\s*$/.exec(name);
  if (!m) return null;
  const [, base, rest] = m as unknown as [string, string, string | undefined];
  if (rest !== undefined) {
    const args: string[] = [];
    let depth = 0;
    let start = 0;
    for (let i = 0; i < rest.length; i++) {
      if (rest[i] === '<') depth++;
      else if (rest[i] === '>') depth--;
      else if (rest[i] === ',' && depth === 0) {
        args.push(rest.slice(start, i));
        start = i + 1;
      }
    }
    args.push(rest.slice(start));
    const native = rt.natives.findClass(base);
    const resolved = args.map((a) => findTypeByName(rt, a));
    if (!native || resolved.some((a) => a === null)) return null;
    return { name: native.name, args: resolved as ApexType[] };
  }
  const user = lookupClass(rt, base, undefined);
  if (user) return { name: user.name, args: [] };
  const native = rt.natives.findClass(base);
  if (native) return { name: native.name, args: [] };
  if (/^object$/i.test(base)) return { name: 'Object', args: [] };
  if (/^void$/i.test(base)) return VOID_TYPE;
  const sobject = sobjectType(rt, base);
  return sobject ? { name: sobject.name, args: [] } : null;
}
