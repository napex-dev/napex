// Overload rules shared by the checker and the runtime: how specific a parameter type is, which of several fitting overloads a call takes (cases objects/100-103, 110-122, 130, 131, 140, types/041), and which declared argument types a native parameter refuses by name alone (cases numbers/110, 111, dates/010, ops/108; issue #333).

import { PRIMITIVES } from './static-type.ts';

/** Whether something holds: yes, no, or not decidable by the caller's knowledge of types. */
export type Rank = 'yes' | 'no' | 'maybe';

/** How the rules see the caller's types: the checker's static types, or the runtime's written ones. */
export interface TypeView<T> {
  /** Lowercase, without the System or Schema namespace. */
  name(t: T): string;
  args(t: T): readonly T[];
  /** Whether it is an SObject type, the generic `SObject` not counted. */
  sobject(t: T): boolean;
  /** Whether `a` is a subtype of `b` by class, interface or SObject hierarchy. Asked only for two different, or the same, names. */
  subtype(a: T, b: T): Rank;
}

/** Integral arguments widen to Long before Decimal or Double (types/041). */
const WIDENS: Record<string, string[]> = { integer: ['integer', 'long', 'decimal', 'double'], long: ['long', 'decimal', 'double'] };

/**
 * Whether type `a` is at least as specific as `b`: the same type, Object above all, a class below its supertypes. A primitive or Id is
 * above nothing but itself. A generic type takes only equal type arguments (a Set<String> is not a Set<Object>), except that a List
 * narrows by its element type: a List<Account> is more specific than a List<SObject>, which is more specific than a List<Object>
 * (cases objects/130, 131).
 */
export function atLeastAsSpecific<T>(a: T, b: T, view: TypeView<T>): Rank {
  const an = view.name(a);
  const bn = view.name(b);
  const as = view.args(a);
  const bs = view.args(b);
  if (bn === 'object' && !bs.length) return 'yes';
  const widens = WIDENS[an];
  if (widens) return widens.includes(bn) ? 'yes' : 'no';
  if (PRIMITIVES[an] || an === 'id') return an === bn && !bs.length ? 'yes' : 'no';
  if (!as.length && !bs.length) return an === bn ? 'yes' : view.subtype(a, b);
  if (an === 'list' && bn === 'list' && as.length === 1 && bs.length === 1) return atLeastAsSpecific(as[0]!, bs[0]!, view);
  // A Set<Id> is an Iterable<Id> (case objects/121).
  const base = an === bn ? 'yes' : bn === 'iterable' ? view.subtype(a, b) : 'no';
  if (base !== 'yes') return base;
  const below = (x: T, y: T) => atLeastAsSpecific(x, y, view) === 'yes';
  // A List<Account> is an Iterable<Object> too (case objects/121).
  const element = (x: T, y: T) => below(x, y) && (bn === 'iterable' || below(y, x));
  return as.length === bs.length && as.every((x, i) => element(x, bs[i]!)) ? 'yes' : 'no';
}

/** Primitives Apex converts into each other although neither is a subtype of the other. */
const CONVERTS = new Set(['decimal>double', 'double>decimal', 'id>string', 'string>id', 'date>datetime']);

/** Whether an argument may go to a parameter it is not a subtype of. A declared Object converts to nothing (cases objects/110-119). */
function mayConvert<T>(arg: T, param: T, view: TypeView<T>): boolean {
  const from = view.name(arg);
  if (from === 'object') return view.name(param) === 'object';
  return atLeastAsSpecific(arg, param, view) !== 'no' || atLeastAsSpecific(param, arg, view) !== 'no' || CONVERTS.has(`${from}>${view.name(param)}`);
}

/** A List<SObject> goes where a list of one SObject type is taken (case objects/130). */
function narrowsList<T>(arg: T, param: T, view: TypeView<T>): boolean {
  const [from] = view.args(arg);
  const [to] = view.args(param);
  return view.name(arg) === 'list' && view.name(param) === 'list' && !!from && !!to && view.name(from) === 'sobject' && view.sobject(to);
}

/**
 * The fitting overloads that are at least as specific as every other, parameter by parameter (Java's most specific method), by the caller's
 * `rank(x, y)`: how each parameter of `x` ranks against `y`'s. `strict` also asks every other to be less specific somewhere, so a tie of
 * identical signatures has no winner. The checker reports a call ambiguous when it has none.
 */
export function mostSpecific<T>(fits: readonly T[], rank: (x: T, y: T) => Rank[], strict: boolean): T[] {
  const above = (x: T, y: T) => rank(x, y).every((r) => r === 'yes');
  return fits.filter((o) => fits.every((c) => c === o || (above(o, c) && (!strict || !above(c, o)))));
}

/**
 * The overload a call takes, of those its arguments can go to, by the arguments' declared types; undefined when they do not settle it.
 * `params` gives an overload's parameter types (undefined: not known); in `args`, null is the literal null and undefined an unknown type.
 *
 * A single fit is taken. Else every type must be known, and the winner is the overload whose parameters are the arguments' types, or the
 * most specific of those every argument is a subtype of. It does not win over a more specific one that an argument may convert to (a
 * Decimal to a Double, an SObject to an Account).
 */
export function chooseOverload<O, T>(
  fits: readonly O[],
  params: (o: O) => readonly (T | undefined)[],
  args: readonly (T | null | undefined)[],
  view: TypeView<T>,
): O | undefined {
  if (fits.length < 2) return fits[0];
  if (args.includes(undefined) || fits.some((o) => params(o).includes(undefined))) return undefined;
  const of = (o: O) => params(o) as readonly T[];
  const given = args as readonly (T | null)[];
  const above = (a: T, b: T) => atLeastAsSpecific(a, b, view) === 'yes';

  const exact = fits.filter((o) => of(o).every((p, i) => given[i] !== null && above(given[i]!, p) && above(p, given[i]!)));
  if (exact.length === 1) return exact[0];

  const strict = fits.filter((o) => of(o).every((p, i) => given[i] === null || above(given[i]!, p) || narrowsList(given[i]!, p, view)));
  const wins = mostSpecific(strict, (x, y) => of(x).map((p, i) => atLeastAsSpecific(p, of(y)[i]!, view)), true);
  if (wins.length !== 1) return undefined;
  const win = wins[0]!;
  const converts = (o: O) => of(o).every((p, i) => given[i] === null || mayConvert(given[i]!, p, view));
  const nearer = (o: O) => of(o).every((p, i) => atLeastAsSpecific(p, of(win)[i]!, view) !== 'no');
  return fits.some((o) => !strict.includes(o) && converts(o) && nearer(o)) ? undefined : win;
}

const bare = (name: string): string => name.toLowerCase().replace(/<.*$/, '').replace(/^(system|schema)\./, '');

/**
 * Whether an argument of the declared (static) type `declared` certainly does not go to the native parameter `param`. The org chooses the overload
 * from the declared type, never the value: an Object goes only to an Object parameter, whatever it holds, and a Decimal does not go to a Double one.
 * Everything else is left to the checker's assignability and to the value.
 */
export function declaredTypeRefused(declared: string, param: string): boolean {
  const d = bare(declared);
  const p = bare(param);
  // A type variable (`T`) takes anything.
  if (/^[a-z]$/.test(p)) return false;
  if (d === 'object') return p !== 'object';
  return d === 'decimal' && p === 'double';
}
