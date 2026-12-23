// Checker: native static calls — whether any overload of the registry takes the arguments (cases numbers/110, 111; issue #333).

import { type StaticType } from '../static-type.ts';
import { declaredTypeRefused } from '../overload-rules.ts';
import { type NativeSig, Checker, hasUnknown } from '../checker.ts';
import { parseSig } from './typing.ts';

/**
 * Whether an argument of this type certainly does not go to this parameter of a native static method. An Object goes only to an Object
 * parameter, and a Decimal does not go to a Double one (the org's `Decimal.valueOf(Object)` and `valueOf(Decimal)` are compile errors);
 * the rest is the checker's assignability, which stays silent where it cannot decide.
 */
function refuses(ck: Checker, arg: StaticType, param: StaticType): boolean {
  if (param.kind === 'unknown' || arg.kind !== 'named') return false;
  if (param.kind === 'named' && declaredTypeRefused(arg.name, param.name)) return true;
  return ck.assignable(arg, param) === 'no';
}

/**
 * Whether the native class has overloads of this name and arity and the arguments, all of known types, fit none of them.
 * A name or an arity the registry does not list is not refused: the registry may lack the method.
 */
export function refusesNativeStatic(ck: Checker, methods: Map<string, NativeSig[]>, name: string, args: StaticType[]): boolean {
  const sigs = (methods.get(name.toLowerCase()) ?? []).filter((s) => s.params.length === args.length);
  if (!sigs.length || args.some(hasUnknown)) return false;
  return sigs.every((s) => s.params.some((p, i) => refuses(ck, args[i]!, parseSig(ck, p, () => undefined))));
}
