// Overload rules shared by the checker and the runtime: how specific a parameter type is, which of several fitting overloads a call takes (cases objects/100-103, 110-122, 130, 131, 140, types/041), and which declared argument types a native parameter refuses by name alone (cases numbers/110, 111, dates/010, ops/108; issue #333). They ask the checker's type value; a native parameter is the registry's spelling.

import { PRIMITIVES, bareName, type Named, type StaticType } from './static-type.ts';
import type { UserClass } from '../classes/classes.ts';

export type Rank = 'yes' | 'no' | 'maybe';

export type Subtype = (a: Named, b: Named) => Rank;

const ruleName = (t: StaticType): string => (t.kind !== 'named' ? 'object' : t.user ? `user:${t.name.toLowerCase()}` : bareName(t).toLowerCase());

const argsOf = (t: StaticType): readonly StaticType[] => (t.kind === 'named' ? t.args : []);

const WIDENS: Record<string, string[]> = { integer: ['integer', 'long', 'decimal', 'double'], long: ['long', 'decimal', 'double'] };

export function atLeastAsSpecific(a: StaticType, b: StaticType, subtype: Subtype): Rank {
  const an = ruleName(a);
  const bn = ruleName(b);
  const as = argsOf(a);
  const bs = argsOf(b);
  if (bn === 'object' && !bs.length) return 'yes';
  const widens = WIDENS[an];
  if (widens) return widens.includes(bn) ? 'yes' : 'no';
  if (PRIMITIVES[an] || an === 'id') return an === bn && !bs.length ? 'yes' : 'no';
  const related = (): Rank => (a.kind === 'named' && b.kind === 'named' ? subtype(a, b) : 'no');
  if (!as.length && !bs.length) return an === bn ? 'yes' : related();
  if (an === 'list' && bn === 'list' && as.length === 1 && bs.length === 1) return atLeastAsSpecific(as[0]!, bs[0]!, subtype);
  const base = an === bn ? 'yes' : bn === 'iterable' ? related() : 'no';
  if (base !== 'yes') return base;
  const below = (x: StaticType, y: StaticType) => atLeastAsSpecific(x, y, subtype) === 'yes';
  const element = (x: StaticType, y: StaticType) => below(x, y) && (bn === 'iterable' || below(y, x));
  return as.length === bs.length && as.every((x, i) => element(x, bs[i]!)) ? 'yes' : 'no';
}

const CONVERTS = new Set(['decimal>double', 'double>decimal', 'id>string', 'string>id', 'date>datetime']);

export function takenAsWritten(arg: StaticType, param: StaticType, subtype: Subtype): Rank {
  if (arg.kind === 'null') return 'yes';
  if (arg.kind === 'unknown' || param.kind === 'unknown') return 'maybe';
  return CONVERTS.has(`${ruleName(arg)}>${ruleName(param)}`) ? 'yes' : atLeastAsSpecific(arg, param, subtype);
}

function mayConvert(arg: Named, param: Named, subtype: Subtype): boolean {
  const from = ruleName(arg);
  if (from === 'object') return ruleName(param) === 'object';
  return atLeastAsSpecific(arg, param, subtype) !== 'no' || atLeastAsSpecific(param, arg, subtype) !== 'no' || CONVERTS.has(`${from}>${ruleName(param)}`);
}

const UNBOUND = new Set(['iterable', 'iterator', 'comparator']);

export const takesAnyArgument = (arg: Named, param: Named): boolean => !arg.user && !param.user && UNBOUND.has(ruleName(arg)) && ruleName(arg) === ruleName(param);

function narrowsList(arg: Named, param: Named): boolean {
  const [from] = arg.args;
  const [to] = param.args;
  if (ruleName(arg) !== 'list' || ruleName(param) !== 'list' || !from || !to) return false;
  return (ruleName(from) === 'sobject' && to.kind === 'named' && !!to.sobject) || (ruleName(from) === 'string' && ruleName(to) === 'id');
}

export function mostSpecific<T>(fits: readonly T[], rank: (x: T, y: T) => Rank[], strict: boolean): T[] {
  const above = (x: T, y: T) => rank(x, y).every((r) => r === 'yes');
  return fits.filter((o) => fits.every((c) => c === o || (above(o, c) && (!strict || !above(c, o)))));
}

export function chooseOverload<O>(fits: readonly O[], params: (o: O) => readonly StaticType[], args: readonly StaticType[], subtype: Subtype): O | undefined {
  if (fits.length < 2) return fits[0];
  if (args.some((a) => a.kind === 'unknown') || fits.some((o) => params(o).some((p) => p.kind === 'unknown'))) return undefined;
  const of = (o: O) => params(o) as readonly Named[];
  const given = args.map((a) => (a.kind === 'named' ? a : null));
  const above = (a: StaticType, b: StaticType) => atLeastAsSpecific(a, b, subtype) === 'yes';

  const exact = fits.filter((o) => of(o).every((p, i) => given[i] !== null && above(given[i]!, p) && above(p, given[i]!)));
  if (exact.length === 1) return exact[0];

  const strict = fits.filter((o) => of(o).every((p, i) => given[i] === null || above(given[i]!, p) || narrowsList(given[i]!, p) || takesAnyArgument(given[i]!, p)));
  const wins = mostSpecific(strict, (x, y) => of(x).map((p, i) => atLeastAsSpecific(p, of(y)[i]!, subtype)), true);
  if (wins.length !== 1) return undefined;
  const win = wins[0]!;
  const converts = (o: O) => of(o).every((p, i) => given[i] === null || mayConvert(given[i]!, p, subtype));
  const nearer = (o: O) => of(o).every((p, i) => atLeastAsSpecific(p, of(win)[i]!, subtype) !== 'no');
  return fits.some((o) => !strict.includes(o) && converts(o) && nearer(o)) ? undefined : win;
}

const NATIVE_NUMBER_RANK = ['integer', 'long', 'double', 'decimal'];

export const isNumberParam = (param: string): boolean => NATIVE_NUMBER_RANK.includes(paramName(param));

export function nearestNative<O extends { readonly params: readonly string[] }>(fits: readonly O[]): O | undefined {
  const below = (a: string, b: string): Rank =>
    paramName(a) === paramName(b) || (isNumberParam(a) && isNumberParam(b) && NATIVE_NUMBER_RANK.indexOf(paramName(a)) < NATIVE_NUMBER_RANK.indexOf(paramName(b))) ? 'yes' : 'no';
  const [nearest, ...others] = mostSpecific(fits, (x, y) => x.params.map((p, i) => below(p, y.params[i]!)), true);
  return others.length ? undefined : nearest;
}

const paramName = (param: string): string => param.toLowerCase().replace(/<.*$/, '').replace(/^\w+\./, '');

const platformName = (t: Named): string | undefined => (t.user ? undefined : bareName(t).toLowerCase());

export function declaredTypeRefused(declared: Named, param: string): boolean {
  const d = platformName(declared);
  const p = paramName(param);
  if (/^[a-z]$/.test(p)) return false;
  if (d === 'object') return p !== 'object';
  return d === 'decimal' && p === 'double';
}

function shapeRefused(declared: Named, param: string): boolean {
  const given = platformName(declared);
  const wanted = param.toLowerCase();
  const element = given === 'list' ? declared.args[0] : undefined;
  const record = !!declared.sobject;
  if (wanted === 'id') return !!element || given === 'sobject' || record;
  if (wanted === 'sobject') return !!element || given === 'id';
  if (wanted !== 'list<id>' && wanted !== 'list<sobject>') return false;
  if (!element) return given === 'id' || given === 'sobject' || record;
  const ids = element.kind === 'named' && ['id', 'string'].includes(platformName(element) ?? '');
  return ids !== (wanted === 'list<id>');
}

function nullRefused(declared: Named, param: string, typeNames: (cls: UserClass) => ReadonlySet<string>): boolean {
  const wanted = paramName(param);
  if (wanted === 'object') return false;
  if (declared.user) return !typeNames(declared.user).has(wanted);
  const given = platformName(declared)!;
  if (wanted === 'string') return given !== 'string' && given !== 'id';
  if (given === 'boolean') return wanted !== 'boolean';
  if (declared.sobject && ['id', 'list', 'set', 'map', 'iterable'].includes(wanted)) return true;
  return given === 'string' && wanted !== 'string' && wanted !== 'id';
}

export function nativeParamRefused(declared: Named, param: string, isNull: boolean, typeNames: (cls: UserClass) => ReadonlySet<string>): boolean {
  return declaredTypeRefused(declared, param) || shapeRefused(declared, param) || (isNull && nullRefused(declared, param, typeNames));
}
