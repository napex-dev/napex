// Checker: native static calls — whether any overload of the registry takes the arguments, whether several take a null, and the argument a query locator takes (cases numbers/110, 111, dml/554, 555; issue #333).

import type * as A from '@napex/apex-parser';
import { formatStatic, type StaticType } from '../types/static-type.ts';
import { declaredTypeRefused } from '../types/overload-rules.ts';
import { type NativeSig, Checker, hasUnknown } from '../checker.ts';
import { parseSig } from '../types/typing.ts';

function refuses(ck: Checker, arg: StaticType, param: StaticType): boolean {
  if (param.kind === 'unknown' || arg.kind !== 'named') return false;
  if (param.kind === 'named' && declaredTypeRefused(arg, param.name)) return true;
  return ck.assignable(arg, param) === 'no';
}

export function refusesNativeStatic(ck: Checker, methods: ReadonlyMap<string, NativeSig[]>, name: string, args: StaticType[]): boolean {
  const sigs = (methods.get(name.toLowerCase()) ?? []).filter((s) => s.params.length === args.length);
  if (!sigs.length || args.some(hasUnknown)) return false;
  return sigs.every((s) => s.params.some((p, i) => refuses(ck, args[i]!, parseSig(ck, p, () => undefined))));
}

export function checkDatabaseArguments(ck: Checker, e: A.CallExpr, args: StaticType[]): void {
  checkInlineLocator(ck, e, args);
  checkNullDelete(ck, e, args);
}

function checkInlineLocator(ck: Checker, e: A.CallExpr, args: StaticType[]): void {
  const [rows] = args;
  if (e.name.toLowerCase() !== 'getquerylocator' || rows?.kind !== 'named' || rows.name.toLowerCase() !== 'list' || e.args[0]?.kind === 'Soql') return;
  ck.report('Argument must be an inline query', e.loc);
}

function checkNullDelete(ck: Checker, e: A.CallExpr, args: StaticType[]): void {
  if (e.name.toLowerCase() !== 'delete' || args[0]?.kind !== 'null' || args.length > 2) return;
  ck.report(`Ambiguous method signature: void ${e.name}(${args.map(formatStatic).join(', ')})`, e.loc);
}
