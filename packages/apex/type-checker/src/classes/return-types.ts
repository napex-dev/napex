// Checker: declarations — which return types give what an interface's method asks for (cases compile/297).

import { isNamed, sameStatic, type StaticType } from '../types/static-type.ts';
import { sobjectDescribe } from '../database/soql.ts';
import type { Checker } from '../checker.ts';

const HOLDS: Record<string, readonly string[]> = { String: ['Id'], Id: ['String'], Long: ['Integer'], Double: ['Integer', 'Long', 'Decimal'], Decimal: ['Integer', 'Long', 'Double'], Datetime: ['Date'] };

export const mayBeObject = (ck: Checker, name: string): boolean => !ck.orgTypes || !!sobjectDescribe(ck, name);

export function covers(ck: Checker, asked: StaticType, given: StaticType): boolean {
  if (sameStatic(asked, given)) return true;
  if (asked.kind !== 'named' || given.kind !== 'named') return false;
  if (isNamed(asked, 'Object')) return true;
  if (asked.user) return !!given.user && ck.assignable(given, asked) === 'yes';
  const name = asked.name.replace(/^(System|Database)\./, '');
  const gives = given.name.replace(/^(System|Database)\./, '');
  if (HOLDS[name]?.includes(gives) && !given.user) return true;
  if (name === 'SObject') return !given.user && mayBeObject(ck, gives);
  if (name === 'Exception') return gives.endsWith('Exception');
  const [a, g] = [asked.args, given.args];
  if (name === 'Iterable') return (gives === 'QueryLocator' && (isNamed(a[0]!, 'Object') || isNamed(a[0]!, 'SObject'))) || (['List', 'Set', 'Iterable'].includes(gives) && covers(ck, a[0]!, g[0]!));
  if (name !== gives) return false;
  if (name === 'List') return covers(ck, a[0]!, g[0]!) || (isNamed(g[0]!, 'SObject') && a[0]!.kind === 'named' && !a[0]!.user && mayBeObject(ck, a[0]!.name));
  if (name === 'Map') return sameStatic(a[0]!, g[0]!) && covers(ck, a[1]!, g[1]!);
  return false;
}
