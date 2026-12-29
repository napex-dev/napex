// Checker: calls of native methods, static and instance: whether an overload takes the arguments, and whether literal nulls leave several (cases compile/117, 135-142, 272, 273, 276-279, collections/116).

import type * as A from '@napex/apex-parser';
import { formatStatic, isNamed, isPrimitive, named, refusedScalars, sameStatic, bareName, type Named, type StaticType } from '../types/static-type.ts';
import { mostSpecific } from '../types/overload-rules.ts';
import { type NativeSig, type NativeTypeInfo, Checker, hasUnknown } from '../checker.ts';
import { isInterfaceValue, refusedKind, shownType } from '../types/conversions.ts';
import { comparedType, elementFits, fullNativeName, genericFits, parseSig } from '../types/typing.ts';

const UNLISTED: Record<string, string[][]> = {
  'database.convertlead': [['Database.LeadConvert', 'Object']],
  'database.getcursor': [['String', 'Object']],
  'database.getpaginationcursor': [['String', 'Object']],
  'database.getquerylocator': [['List<Object>', 'System.AccessLevel']],
  'database.update': [['SObject', 'Object'], ['List<SObject>', 'Object']],
  'decimal.divide': [['Decimal', 'Integer', 'Object']],
  'eventbus.publishwithaccesslevel': [['SObject', 'Object'], ['List<SObject>', 'Object'], ['SObject', 'Object', 'Object'], ['List<SObject>', 'Object', 'Object']],
  'accesslevel.equals': [['Object']],
  'schema.describesobjects': [['List<String>', 'Object']],
  'system.attachfinalizer': [['Object']],
  'system.enqueuejob': [['Object'], ['Object', 'Object']],
  'test.setcurrentpage': [['Object']],
  'test.setcurrentpagereference': [['Object']],
  'webservicecallout.invoke': [['Object', 'Object', 'Map', 'List']],
};
const HIDDEN: Record<string, { params: string[]; shown: string }> = {
  'database.getquerylocator': { params: ['String', 'Map'], shown: 'Database.QueryLocator Database.getQueryLocator(String, Map)' },
  'date.today': { params: ['String'], shown: 'Date Date.today(String)' },
  'datetime.adddays': { params: ['Double'], shown: 'Datetime Datetime.addDays(Double)' },
  'datetime.newinstance': { params: ['Date'], shown: 'Datetime Datetime.newInstance(Date)' },
  'decimal.divide': { params: ['Decimal'], shown: 'Decimal Decimal.divide(Decimal)' },
  'double.format': { params: ['Double'], shown: 'String Double.format(Double)' },
  'double.intvalue': { params: ['Double'], shown: 'Integer Double.intValue(Double)' },
  'double.longvalue': { params: ['Double'], shown: 'Long Double.longValue(Double)' },
  'integer.format': { params: ['Integer'], shown: 'String Integer.format(Integer)' },
  'long.format': { params: ['Long'], shown: 'String Long.format(Long)' },
  'long.intvalue': { params: ['Long'], shown: 'Integer Long.intValue(Long)' },
};
const NULL_AMBIGUOUS: Record<string, number> = {
  'date.valueof/1': 0,
  'datetime.adddays/1': 0,
  'datetime.newinstance/1': 0,
  'double.valueof/1': 0,
  'integer.valueof/1': 0,
  'jsongenerator.writenumber/1': 0,
  'jsongenerator.writenumberfield/2': 1,
  'math.roundtolong/1': 0,
};
const SCALARS = new Set(['string', 'id', 'boolean', 'integer', 'long', 'decimal', 'double', 'date', 'datetime', 'time', 'blob']);
const COLLECTIONS = new Set(['list', 'set', 'map']);
const ITERATES = new Set(['iterable', 'iterator']);
const QUALIFIED: Record<string, string> = { type: 'System.Type', sobjecttype: 'Schema.SObjectType', sobjectfield: 'Schema.SObjectField' };
const SHOWN: Record<string, string> = { ...QUALIFIED, iterable: 'System.Iterable', iterator: 'System.Iterator', dmloptions: 'Database.DMLOptions' };

interface Call {
  ck: Checker;
  at: A.CallExpr;
  receiver: Named;
  args: StaticType[];
  isStatic?: true;
  apiVersion?: number;
}

const platform = (t: Named): string => (t.user ? '' : bareName(t).toLowerCase());
const isRecord = (t: Named): boolean => !t.user && (!!t.sobject || platform(t) === 'sobject' || platform(t) === 'aggregateresult');
const downcast = (from: StaticType, to: StaticType): boolean => from.kind === 'named' && to.kind === 'named' && !!to.sobject && isNamed(from, 'SObject');

export function argumentFits(ck: Checker, from: StaticType, to: StaticType): boolean {
  if (from.kind !== 'named' || to.kind !== 'named' || hasUnknown(from) || hasUnknown(to)) return true;
  if (isNamed(to, 'Object')) return true;
  if (isNamed(from, 'Object')) return false;
  if (sameStatic(from, to)) return true;
  const [a, b] = [platform(from), platform(to)];
  if (COLLECTIONS.has(a) || COLLECTIONS.has(b) || (ITERATES.has(b) && (from.user || ITERATES.has(a))) || (ITERATES.has(a) && !!to.user)) return takesCollection(ck, from, to);
  if (SCALARS.has(a) || SCALARS.has(b)) return SCALARS.has(a) && SCALARS.has(b) && !refusedScalars(from, to);
  if (from.user || isInterfaceValue(ck, from)) return !isRecord(to) && !refusedKind(ck, from, to);
  if (to.user) return !isRecord(from);
  if (isRecord(from) || isRecord(to)) return b === 'sobject' && isRecord(from);
  return !(QUALIFIED[a] && QUALIFIED[b]) && platformClassFits(ck, from, to);
}

function platformClassFits(ck: Checker, from: Named, to: Named): boolean {
  const [given, wanted] = [ck.natives.findClass(from.name), ck.natives.findClass(to.name)];
  return !given || !wanted || given === wanted || ck.natives.typeNames(given).has(wanted.name.toLowerCase());
}

const isText = (t: StaticType): boolean => t.kind === 'named' && ['id', 'string'].includes(platform(t));

const isFraction = (t: StaticType): boolean => t.kind === 'named' && ['decimal', 'double'].includes(platform(t));
const sameForNull = (a: StaticType, b: StaticType): boolean => (isText(a) && isText(b)) || (isFraction(a) && isFraction(b)) || (a.kind === 'named' && isRecord(a) && isNamed(b, 'SObject'));

const narrowsDecimal = (from: StaticType, to: StaticType): boolean => from.kind === 'named' && to.kind === 'named' && platform(from) === 'decimal' && platform(to) === 'double';

function takesCollection(ck: Checker, from: Named, to: Named): boolean {
  const [a, b] = [platform(from), platform(to)];
  if (from.user && !to.args.length) return !refusedKind(ck, from, to);
  const generic = !!to.args.length && (COLLECTIONS.has(b) || ITERATES.has(b)) && (!!from.user || (!!from.args.length && (COLLECTIONS.has(a) || ITERATES.has(a))));
  return generic ? genericFits(ck, from, to) !== false : a === b || (b === 'iterable' && (a === 'list' || a === 'set'));
}

const LOWERED = new Set(['cache', 'compression', 'dom', 'eventbus', 'formulaeval']);
const WITHOUT_SYSTEM = new Set(['apexpages', 'blob', 'database', 'date', 'datetime', 'eventbus', 'id', 'messaging', 'schema', 'search', 'time', 'webservicecallout']);

export function shownNative(native: NativeTypeInfo): string {
  const [namespace, ...nested] = native.name.split('.');
  const inner = nested.join('.');
  if (native.name === 'Exception' || COLLECTIONS.has(native.name.toLowerCase())) return native.name;
  if (!inner && native.namespace && LOWERED.has(native.namespace.toLowerCase())) return `${native.namespace.toLowerCase()}.${native.name}`;
  if (inner) return `${LOWERED.has(namespace!.toLowerCase()) ? namespace!.toLowerCase() : namespace}.${inner}`;
  if (native.name === 'Limits') return 'Limit';
  if (isPrimitive(named(native.name)) || native.name === 'SObject' || WITHOUT_SYSTEM.has(native.name.toLowerCase())) return native.name;
  return fullNativeName(native);
}

function shown(ck: Checker, t: StaticType): string {
  if (t.kind !== 'named') return formatStatic(t);
  const native = !t.user && !t.sobject && !COLLECTIONS.has(platform(t)) ? ck.natives.findClass(t.name) : undefined;
  const name = (!t.user && !t.sobject && SHOWN[platform(t)]) || (native ? shownNative(native) : t.name);
  return t.args.length ? `${name}<${t.args.map((a) => shown(ck, a)).join(',')}>` : name;
}

const signatureText = (c: Call): string => `void ${c.at.name}(${c.args.map((a) => shown(c.ck, a)).join(', ')})`;

function refuse(c: Call, message: string): true {
  c.ck.report(message, c.at.loc);
  return true;
}

function refusesBulk(c: Call, sigs: readonly Pick<NativeSig, 'params'>[], missing: () => true): boolean | undefined {
  const [arg] = c.args;
  const kind = platform(c.receiver);
  const element = c.receiver.args[kind === 'map' ? 1 : 0];
  if (!/all$/i.test(c.at.name) || !sigs.some((s) => /^list<[tv]>$/i.test(s.params[0] ?? '')) || arg?.kind !== 'named' || platform(arg) !== 'list') return undefined;
  const [given] = arg.args;
  if (!given || !element || hasUnknown(given) || hasUnknown(element)) return undefined;
  if (kind === 'map') {
    if (given.kind !== 'named' || !isRecord(given)) return missing();
    return !sameStatic(given, element) && !isNamed(element, 'SObject') && refuse(c, `Invalid putAll type ${shown(c.ck, arg)} found for ${shown(c.ck, c.receiver)}`);
  }
  if (sameStatic(given, element)) return false;
  const taken = genericFits(c.ck, arg, named('List', [element])) !== false;
  const illegal = downcast(given, element) || (kind === 'set' && taken);
  if (illegal) return refuse(c, `Illegal all method call for argument type, ${shown(c.ck, arg)}, for collection: ${shown(c.ck, c.receiver)}`);
  return !taken && missing();
}

function refusesSort(c: Call): boolean | undefined {
  const [element] = c.receiver.args;
  const [arg] = c.args;
  if (platform(c.receiver) !== 'list' || c.at.name.toLowerCase() !== 'sort' || c.args.length !== 1 || arg?.kind !== 'named') return undefined;
  const compared = comparedType(c.ck, arg);
  if (!compared || !element) return undefined;
  return elementFits(c.ck, element, compared, false) === false && refuse(c, `Incompatible Comparator argument type: ${shownType(c.ck, compared)}, for collection: ${shownType(c.ck, c.receiver)}`);
}

const plainName = (type: string): string => type.toLowerCase().replace(/\bsystem\./g, '').replace(/\s/g, '');
const sameParams = (a: readonly string[], b: readonly string[]): boolean => a.every((p, i) => plainName(p) === plainName(b[i]!));

type Overload = Pick<NativeSig, 'params' | 'removed'>;

function overloads(c: Call, native: NativeTypeInfo, built: readonly NativeSig[]): Overload[] {
  const type = native.name.includes('.') ? native.name : `${native.namespace ?? 'System'}.${native.name}`;
  const listed = COLLECTIONS.has(native.name.toLowerCase()) ? undefined : c.ck.orgTypes?.platformMethod?.(type, c.at.name)?.[c.isStatic ? 'static' : 'instance'];
  const taking = (params: readonly string[]) => params.length === c.args.length;
  const own = built.filter((s) => taking(s.params));
  const added = (listed ?? []).filter((params) => taking(params) && (!own.length || !params.includes('Object')));
  return [...own, ...added.filter((params) => !own.some((s) => sameParams(s.params, params))).map((params) => ({ params }))];
}

function takes({ ck, args }: Call, ...overloads: readonly string[][]): boolean {
  return overloads.some((params) => params.length === args.length && params.every((p, i) => argumentFits(ck, args[i]!, parseSig(ck, p, () => undefined))));
}

function refusesDeepClone(c: Call): boolean {
  const kind = platform(c.receiver);
  if (c.at.name.toLowerCase() !== 'deepclone' || (kind !== 'list' && kind !== 'map')) return false;
  const held = c.receiver.args[kind === 'map' ? 1 : 0];
  if (!held || held.kind !== 'named' || hasUnknown(held) || isRecord(held)) return false;
  return refuse(c, `Operation only applies to SObject ${kind === 'map' ? 'value map' : 'list'} types: ${shown(c.ck, c.receiver)}`);
}

export function refusesNativeArguments(c: Call, native: NativeTypeInfo, built: readonly NativeSig[], typeName: string): boolean {
  const { ck, args } = c;
  const cls = native.name.toLowerCase().replace(/^\w+\./, '');
  const method = c.at.name.toLowerCase();
  if (args.some(hasUnknown)) return false;
  const ambiguous = () => refuse(c, `Ambiguous method signature: ${signatureText(c)}`);
  if (args[NULL_AMBIGUOUS[`${cls}.${method}/${args.length}`] ?? -1]?.kind === 'null') return ambiguous();
  const type = c.receiver.args.length || c.receiver.sobject ? shown(c.ck, c.receiver) : typeName;
  const missing = () => refuse(c, `Method does not exist or incorrect signature: ${signatureText(c)} from the type ${type}`);
  const sigs = overloads(c, native, built);
  const bulk = refusesBulk(c, sigs, missing);
  if (bulk !== undefined) return bulk;
  const sorted = refusesSort(c);
  if (sorted !== undefined) return sorted;
  const bind = (v: string) => c.receiver.args[native.typeParams.indexOf(v)];
  const params = new Map(sigs.map((s) => [s, s.params.map((p) => parseSig(ck, p, bind))]));
  const fits = sigs.filter((s) => params.get(s)!.every((p, i) => argumentFits(ck, args[i]!, p) && !(c.isStatic && narrowsDecimal(args[i]!, p))));
  const hidden = HIDDEN[`${cls}.${method}`];
  const unseen = hidden && takes(c, hidden.params) && !args.some((a, i) => narrowsDecimal(a, parseSig(ck, hidden.params[i]!, bind))) ? { params: hidden.params } : undefined;
  if (!fits.length) {
    if (unseen) return refuse(c, `Method is not visible: ${hidden!.shown}`);
    return !takes(c, ...(UNLISTED[`${cls}.${method}`] ?? [])) && missing();
  }
  if (refusesDeepClone(c)) return true;
  const removed = fits.map((s) => s.removed ?? Infinity);
  if (removed.every((version) => (c.apiVersion ?? Infinity) > version)) return refuse(c, `Method was removed after version ${removed[0]}.0: ${c.at.name}`);
  const candidates = unseen ? [...fits, unseen] : fits;
  if (candidates.length < 2 || !args.some((a) => a.kind === 'null')) return false;
  if (unseen) params.set(unseen, unseen.params.map((p) => parseSig(ck, p, bind)));
  const exact = candidates.filter((s) => args.every((a, i) => a.kind === 'null' || sameStatic(a, params.get(s)![i]!)));
  const rank = (x: Overload, y: Overload) => params.get(x)!.map((p, i) => (sameForNull(p, params.get(y)![i]!) ? 'yes' : ck.assignable(p, params.get(y)![i]!)));
  return !mostSpecific(exact.length ? exact : candidates, rank, false).length && ambiguous();
}
