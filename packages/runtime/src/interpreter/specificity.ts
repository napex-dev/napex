// Interpreter: how the shared overload rules see run-time knowledge of types — the written parameter types, and the type arguments values carry.

import type * as A from '@napex/parser';
import type { ApexType, Value } from '@napex/plugin-api';
import { atLeastAsSpecific, mostSpecific, type TypeView } from '@napex/types';
import { Interpreter } from '../interpreter.ts';
import { sobjectType, typeNames } from './classes.ts';

/** A type by name, as a `TypeRef` writes it. */
type Written = { name: string; args: Written[] };

const bare = (name: string): string => name.toLowerCase().replace(/^(system|schema)\./, '');

/** A static type as `fullStaticType` spells it: `map<id,list<account>>`. */
export function ruleType(spelled: string): Written {
  let at = 0;
  const read = (): Written => {
    const name = /^[^<>,]*/.exec(spelled.slice(at))![0];
    at += name.length;
    const args: Written[] = [];
    while (spelled[at] === '<' || (args.length && spelled[at] === ',')) {
      at++;
      args.push(read());
    }
    if (args.length) at++;
    return { name, args };
  };
  return read();
}

export function runtimeView(rt: Interpreter): TypeView<Written> {
  const userClass = (name: string) => rt.world.named(name);
  return {
    name: (t) => bare(t.name),
    args: (t) => t.args,
    sobject: (t) => bare(t.name) !== 'sobject' && !userClass(bare(t.name)) && !!sobjectType(rt, t.name),
    subtype(a, b) {
      const an = bare(a.name);
      const bn = bare(b.name);
      // A package's code names its own object bare (`Log__c`), its static type is the org's `ns__Log__c`.
      if (bn.includes('__') && an.endsWith(`__${bn}`)) return 'yes';
      const user = userClass(an);
      if (user) return typeNames(rt, user).has(bn) ? 'yes' : 'no';
      if (sobjectType(rt, a.name)) return bn === 'sobject' ? 'yes' : 'no';
      const native = rt.natives.findClass(a.name);
      return native && rt.natives.typeNames(native).has(bn) ? 'yes' : 'no';
    },
  };
}

/** The one overload whose parameters are each at least as specific as, and somewhere more specific than, every other's. */
export function mostSpecificOverload<T extends { params: A.Param[] }>(rt: Interpreter, fits: T[]): T | undefined {
  const view = runtimeView(rt);
  const wins = mostSpecific(fits, (x, y) => x.params.map((p, i) => atLeastAsSpecific<Written>(p.type, y.params[i]!.type, view)), true);
  return wins.length === 1 ? wins[0] : undefined;
}

/** Whether a collection value's type arguments fit a parameter's: equal, Object, or SObject for any SObject type. */
export function fitsTypeArgs(rt: Interpreter, param: A.TypeRef, v: Value): boolean {
  if (v?.t !== 'Ref' || !param.args.length) return true;
  const actual = v.v.type.args;
  if (actual.length !== param.args.length) return true;
  const fits = (p: A.TypeRef, a: ApexType): boolean => {
    const pn = bare(p.name);
    // A List<Integer> is a List<Object> but a Set<String> is not a Set<Object> (case objects/100).
    if (pn === 'object') return v.v.type.name.toLowerCase() !== 'set' || a.name.toLowerCase() === 'object';
    if (pn === 'sobject' && sobjectType(rt, a.name)) return true;
    // A parameter names an inner class as its own class does (`Filter`), an argument by its full name (`SOQL.Filter`) (case types/043).
    const an = bare(a.name);
    // A List<SObject> is passed where a List<Account> is taken, and the narrower overload is chosen (case objects/130).
    if (v.v.type.name.toLowerCase() === 'list' && an === 'sobject' && sobjectType(rt, p.name)) return true;
    if (pn !== an && !an.endsWith(`.${pn}`) && !pn.endsWith(`.${an}`)) return false;
    return p.args.length === a.args.length && p.args.every((x, i) => fits(x, a.args[i]!));
  };
  return param.args.every((p, i) => fits(p, actual[i]!));
}
