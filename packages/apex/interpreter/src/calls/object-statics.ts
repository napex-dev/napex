// Interpreter: object-statics — static calls on an object's name (`Account.getSObjectType()`, `Widget__mdt.getAll()`, `Sb_Hier__c.getOrgDefaults()`).

import type { Run } from '../run/run.ts';
import type * as A from '@napex/apex-parser';
import { CUSTOM_METADATA_CLASS, CUSTOM_SETTING_CLASS, NotImplementedError, sobjectTypeValue, string, type Value } from '@napex/apex-model';
import { typeOf } from '../operators/literals.ts';
import { pickOverload } from '../program/registry.ts';
import { nested } from './frames.ts';
import { sobjectType } from '../program/classes.ts';
import { takes } from '../program/accepts.ts';

export function objectStaticCall(rt: Run, name: string, e: A.CallExpr, args: Value[]): Value {
  const named = e.name.toLowerCase() === 'getsobjecttype' && !args.length ? sobjectType(rt.program, name) : undefined;
  if (named) return sobjectTypeValue(named.name);
  const mdt = /__mdt$/i.test(name) ? sobjectType(rt.program, name) : undefined;
  const setting = !mdt && /__c$/i.test(name) ? sobjectType(rt.program, name) : undefined;
  const typed = mdt ?? (setting?.customSetting ? setting : undefined);
  const statics = typed && rt.program.natives.findClass(mdt ? CUSTOM_METADATA_CLASS : CUSTOM_SETTING_CLASS)?.statics.get(e.name.toLowerCase());
  if (typed && statics) {
    const withType = [string(typed.name), ...args];
    const m = pickOverload(statics, withType, (param, v) => takes(rt.program, param, v));
    if (m) return nested(rt, () => m.impl(rt.context(e.loc), withType) ?? null);
  }
  throw new NotImplementedError(`${name}.${e.name}(${args.map(typeOf).join(', ')})`, e.loc);
}
