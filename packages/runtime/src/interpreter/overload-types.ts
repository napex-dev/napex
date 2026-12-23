// Interpreter: which native overload a call takes, by the declared (static) types of its arguments where the value alone cannot say: a null, or an Object holding a value that fits another overload.

import { declaredTypeRefused, type UserClass } from '@napex/types';
import type { Interpreter } from '../interpreter.ts';
import type { Value } from '@napex/plugin-api';
import { typeNames } from './classes.ts';
import { argumentTypes, type Calling } from './static-types.ts';

/** The user class (or inner class) a type name denotes, by its full name or its own. */
function userClassNamed(rt: Interpreter, key: string): UserClass | undefined {
  const { scriptClasses } = rt.world;
  const exact = scriptClasses.get(key) ?? rt.classes.get(key);
  if (exact) return exact;
  for (const c of scriptClasses.values()) if (c.decl.name.toLowerCase() === key) return c;
  let found = rt.byOwnName.get(key);
  if (found === undefined) {
    found = [...rt.classes.values()].find((c) => c.decl.name.toLowerCase() === key) ?? null;
    rt.byOwnName.set(key, found);
  }
  return found ?? undefined;
}

/**
 * Whether a value of the declared (static) type `declared` can be passed to a parameter of type `param`, where that is clear: a user class
 * takes only itself and its subclasses, and a user class passes only to its supertypes. Between native types it is undecided, so true. A null
 * argument picks its overload by this: the org looks at the declared type, not the value (case objects/121).
 */
function staticFits(rt: Interpreter, param: string, declared: string): boolean {
  const strip = (n: string) => n.toLowerCase().replace(/<.*$/, '').replace(/^(system|schema)\./, '');
  const pn = strip(param);
  if (pn === 'object') return true;
  // An Object, number, Boolean or date passes to no String parameter (`Integer.valueOf(Object)` over `valueOf(String)` for a null Decimal, case numbers/102).
  if (pn === 'string' && ['object', 'decimal', 'double', 'long', 'integer', 'boolean', 'date', 'datetime', 'time'].includes(strip(declared))) return false;
  const record = declared.startsWith('schema.') && rt.schema?.sobject(declared.slice(7));
  const paramClass = userClassNamed(rt, pn);
  const declaredClass = record ? undefined : userClassNamed(rt, strip(declared));
  if (record && paramClass) return false;
  if (paramClass) return !!declaredClass && (declaredClass === paramClass || typeNames(rt, declaredClass).has(paramClass.decl.name.toLowerCase()) || typeNames(rt, declaredClass).has(paramClass.name.toLowerCase()));
  if (declaredClass) return typeNames(rt, declaredClass).has(pn);
  // A record type passes to an SObject parameter, to no Id, String or collection one (`setRecord(SObject)` over `setRecord(Id)` for a null User).
  if (rt.schema?.sobject(declared.replace(/^schema\./i, '')) && ['id', 'string', 'list', 'set', 'map', 'iterable'].includes(pn)) return false;
  // A String converts to an Id by assignment, to no record or collection type (`setRecord(Id)` over `setRecord(SObject)` for a null String field).
  if (strip(declared) === 'string') return pn === 'string' || pn === 'id';
  return true;
}

/**
 * The native overload for a call: the first whose parameters accept the argument values. Where several fit, the declared types decide, as the
 * org picks at compile time: a null fits every parameter (`Integer.valueOf(decimal)` is the Object overload, `valueOf(string)` the String one), and an
 * Object argument is the Object overload's whatever it holds (`Date.valueOf(object)` refuses a String). The rules by name are the checker's (`declaredTypeRefused`).
 */
export function pickNativeOverload<T extends { params: string[] }>(rt: Interpreter, overloads: readonly T[], args: Value[], calling?: Calling): T | undefined {
  const fits = overloads.filter((o) => o.params.length === args.length && o.params.every((p, i) => /^[A-Z]$/.test(p) || rt.accepts(p, args[i]!)));
  if (fits.length < 2 || !calling) return fits[0];
  const statics = argumentTypes(rt, calling);
  // The declared type decides, not the value: an Object argument is the Object overload's whatever it holds (the rule the checker shares, cases dates/010, ops/108).
  const decided = fits.find((o) =>
    o.params.every((p, i) => {
      const declared = statics[i];
      if (!declared || declared === 'null') return true;
      if (declaredTypeRefused(declared, p)) return false;
      return args[i] !== null || staticFits(rt, p, declared);
    }),
  );
  return decided ?? fits[0];
}
