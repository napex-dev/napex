// Interpreter: object-statics — static calls on an object's name (`Account.getSObjectType()`, `Widget__mdt.getAll()`, `Sb_Hier__c.getOrgDefaults()`).

import type * as A from '@napex/parser';
import { CUSTOM_METADATA_CLASS, CUSTOM_SETTING_CLASS, NotImplementedError, sobjectTypeValue, string, type Value } from '@napex/plugin-api';
import { typeOf, type Interpreter } from '../interpreter.ts';
import { pickOverload } from '../registry.ts';
import { nested } from './calls.ts';
import { nativeContext } from './context.ts';
import { sobjectType } from './classes.ts';

/**
 * `Name.method(args)` where `Name` is an object of the schema and no class: `getSObjectType()` of any object, with or without `Schema.` (case sobjects/131);
 * the custom metadata statics of the stdlib's hidden class, given the type's name; a custom setting's the same way.
 */
export function objectStaticCall(rt: Interpreter, name: string, e: A.CallExpr, args: Value[]): Value {
  // The type's token, as `Account.SObjectType` (case describe/123).
  const named = e.name.toLowerCase() === 'getsobjecttype' && !args.length ? sobjectType(rt, name) : undefined;
  if (named) return sobjectTypeValue(named.name);
  const mdt = /__mdt$/i.test(name) ? sobjectType(rt, name) : undefined;
  const setting = !mdt && /__c$/i.test(name) ? sobjectType(rt, name) : undefined;
  const typed = mdt ?? (setting?.customSetting ? setting : undefined);
  const statics = typed && rt.natives.findClass(mdt ? CUSTOM_METADATA_CLASS : CUSTOM_SETTING_CLASS)?.statics.get(e.name.toLowerCase());
  if (typed && statics) {
    const withType = [string(typed.name), ...args];
    const m = pickOverload(statics, withType, rt.accepts);
    if (m) return nested(rt, () => m.impl(nativeContext(rt, e.loc), withType) ?? null);
  }
  throw new NotImplementedError(`${name}.${e.name}(${args.map(typeOf).join(', ')})`, e.loc);
}
