// Checker: native static calls — whether several overloads take a null, and the argument a query locator takes (cases numbers/110, 111, dml/554, 555; issue #333).

import type * as A from '@napex/apex-parser';
import { formatStatic, type StaticType } from '../types/static-type.ts';
import { isNumberParam } from '../types/overload-rules.ts';
import { type NativeSig, type NativeTypeInfo, Checker } from '../checker.ts';

const INSTANCE_FORMS: Record<string, { ownArity: number; shown: string }> = {
  equals: { ownArity: 1, shown: 'boolean System.equals(Object)' },
  hashcode: { ownArity: 0, shown: 'int System.hashCode()' },
};

export function refusesSystemComparison(ck: Checker, native: NativeTypeInfo, e: A.CallExpr, args: StaticType[]): boolean {
  const key = e.name.toLowerCase();
  const method = native.name === 'System' ? INSTANCE_FORMS[key] : undefined;
  if (!method || native.statics.get(key)?.some((s) => s.params.length === args.length)) return false;
  if (args.length === method.ownArity) ck.report(`Non static method cannot be referenced from a static context: ${method.shown}`, e.loc);
  else ck.report(`Method does not exist or incorrect signature: void ${e.name}(${args.map(formatStatic).join(', ')}) from the type System`, e.loc);
  return true;
}

export function checkDatabaseArguments(ck: Checker, e: A.CallExpr, args: StaticType[]): void {
  checkInlineLocator(ck, e, args);
  checkNullDelete(ck, e, args);
}

function checkInlineLocator(ck: Checker, e: A.CallExpr, args: StaticType[]): void {
  const [rows] = args;
  if (args.length > 1 || e.name.toLowerCase() !== 'getquerylocator' || rows?.kind !== 'named' || rows.name.toLowerCase() !== 'list' || e.args[0]?.kind === 'Soql') return;
  ck.report('Argument must be an inline query', e.loc);
}

function checkNullDelete(ck: Checker, e: A.CallExpr, args: StaticType[]): void {
  if (e.name.toLowerCase() !== 'delete' || args[0]?.kind !== 'null' || args.length > 2) return;
  reportAmbiguous(ck, e, args);
}

export function checkNullNumbers(ck: Checker, methods: ReadonlyMap<string, NativeSig[]>, e: A.CallExpr, args: StaticType[]): void {
  if (!args.length || args.some((a) => a.kind !== 'null')) return;
  const sigs = (methods.get(e.name.toLowerCase()) ?? []).filter((s) => s.params.length === args.length);
  if (sigs.length > 1 && sigs.every((s) => s.params.every(isNumberParam))) reportAmbiguous(ck, e, args);
}

function reportAmbiguous(ck: Checker, e: A.CallExpr, args: StaticType[]): void {
  ck.report(`Ambiguous method signature: void ${e.name}(${args.map(formatStatic).join(', ')})`, e.loc);
}
