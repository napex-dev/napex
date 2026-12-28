// Checker: native instance calls — whether an overload of the registry takes the arguments, and whether literal nulls leave several (cases compile/117, 135-142, collections/116).

import type * as A from '@napex/apex-parser';
import { formatStatic, isNamed, refusedScalars, sameStatic, bareName, type Named, type StaticType } from '../types/static-type.ts';
import { mostSpecific } from '../types/overload-rules.ts';
import { type NativeSig, type NativeTypeInfo, Checker, hasUnknown } from '../checker.ts';
import { parseSig } from '../types/typing.ts';

const RECORDED_METHODS: Record<string, string> = {
  list: 'add addall contains deepclone get indexof remove set sort',
  set: 'add addall contains containsall remove removeall retainall',
  map: 'containskey get put putall remove',
  string:
    'abbreviate center charat compareto contains containsany containsignorecase containsnone containsonly countmatches difference endswith endswithignorecase equalsignorecase getlevenshteindistance indexof indexofany indexofanybut indexofdifference indexofignorecase lastindexof lastindexofignorecase left leftpad mid remove removeend removeendignorecase removestart removestartignorecase repeat replace replaceall replacefirst right rightpad split startswith startswithignorecase substring substringafter substringafterlast substringbefore substringbeforelast substringbetween template tolowercase touppercase',
  date: 'adddays addmonths addyears daysbetween issameday monthsbetween',
  datetime: 'adddays addhours addminutes addmonths addseconds addyears format formatgmt issameday',
  time: 'addhours addmilliseconds addminutes addseconds',
  decimal: 'divide pow round setscale',
  sobject: 'adderror clone get getsobject getsobjects isset put putsobject setoptions',
  httprequest: 'getheader setbody setbodyasblob setcompressed setendpoint setheader setmethod settimeout',
  formulabuilder: 'parseastemplate withformula withglobalvariables withreturntype withtype',
  singleemailmessage: 'setfileattachments',
};
const TAKES_ANYTHING: Record<string, number> = { 'decimal.divide': 2 };
const HIDDEN: Record<string, string> = { 'datetime.adddays(long)': 'Method is not visible: Datetime Datetime.addDays(Double)' };
const SCALARS = new Set(['string', 'id', 'boolean', 'integer', 'long', 'decimal', 'double', 'date', 'datetime', 'time', 'blob']);
const COLLECTIONS = new Set(['list', 'set', 'map']);
const QUALIFIED: Record<string, string> = { type: 'System.Type', sobjecttype: 'Schema.SObjectType', sobjectfield: 'Schema.SObjectField' };
const SHOWN: Record<string, string> = { ...QUALIFIED, iterable: 'System.Iterable', iterator: 'System.Iterator' };

interface Call {
  ck: Checker;
  at: A.CallExpr;
  receiver: Named;
  args: StaticType[];
}

const platform = (t: Named): string => (t.user ? '' : bareName(t).toLowerCase());
const isRecord = (t: Named): boolean => !t.user && (!!t.sobject || platform(t) === 'sobject' || platform(t) === 'aggregateresult');
const downcast = (from: StaticType, to: StaticType): boolean => from.kind === 'named' && to.kind === 'named' && !!to.sobject && isNamed(from, 'SObject');

function argumentFits(ck: Checker, from: StaticType, to: StaticType): boolean {
  if (from.kind !== 'named' || to.kind !== 'named' || hasUnknown(from) || hasUnknown(to)) return true;
  if (isNamed(to, 'Object')) return true;
  if (isNamed(from, 'Object')) return false;
  if (sameStatic(from, to)) return true;
  const [a, b] = [platform(from), platform(to)];
  if (a === b && (a === 'iterable' || a === 'iterator') && from.args.length && to.args.length) return argumentFits(ck, from.args[0]!, to.args[0]!);
  if (COLLECTIONS.has(a) || COLLECTIONS.has(b)) return takesCollection(ck, from, to);
  if (SCALARS.has(a) || SCALARS.has(b)) return SCALARS.has(a) && SCALARS.has(b) && !refusedScalars(from, to);
  if (from.user && to.user) return ck.table.isSubtype(from.user, to.user) || !!ck.table.foreignBase(from.user) || !ck.table.interfacesKnown(from.user);
  if (from.user || to.user) return !isRecord(from.user ? to : from);
  if (isRecord(from) || isRecord(to)) return b === 'sobject' && isRecord(from);
  return !(QUALIFIED[a] && QUALIFIED[b]);
}

function takesCollection(ck: Checker, from: Named, to: Named): boolean {
  const [a, b] = [platform(from), platform(to)];
  const [x, y] = [from.args, to.args];
  if (b === 'iterable' && a !== 'map') return !x.length || !y.length || argumentFits(ck, x[0]!, y[0]!);
  if (a !== b) return false;
  if (!x.length || !y.length) return true;
  if (a === 'set') return sameStatic(x[0]!, y[0]!);
  if (a === 'map') return sameStatic(x[0]!, y[0]!) && argumentFits(ck, x[1]!, y[1]!);
  return argumentFits(ck, x[0]!, y[0]!) || downcast(x[0]!, y[0]!);
}

function shown(t: StaticType): string {
  if (t.kind !== 'named') return formatStatic(t);
  const name = (!t.user && !t.sobject && SHOWN[platform(t)]) || t.name;
  return t.args.length ? `${name}<${t.args.map(shown).join(',')}>` : name;
}

const signatureText = (c: Call): string => `void ${c.at.name}(${c.args.map(shown).join(', ')})`;

function refuse(c: Call, message: string): true {
  c.ck.report(message, c.at.loc);
  return true;
}

function refusesBulk(c: Call, sigs: readonly NativeSig[], missing: () => true): boolean | undefined {
  const [arg] = c.args;
  const kind = platform(c.receiver);
  const element = c.receiver.args[kind === 'map' ? 1 : 0];
  if (!/all$/i.test(c.at.name) || !sigs.some((s) => /^list<[tv]>$/i.test(s.params[0] ?? '')) || arg?.kind !== 'named' || platform(arg) !== 'list') return undefined;
  const [given] = arg.args;
  if (!given || !element || hasUnknown(given) || hasUnknown(element)) return undefined;
  if (kind === 'map') {
    if (given.kind !== 'named' || !isRecord(given)) return missing();
    return !sameStatic(given, element) && !isNamed(element, 'SObject') && refuse(c, `Invalid putAll type ${shown(arg)} found for ${shown(c.receiver)}`);
  }
  if (sameStatic(given, element)) return false;
  const taken = argumentFits(c.ck, given, element);
  const illegal = downcast(given, element) || (kind === 'set' && taken);
  if (illegal) return refuse(c, `Illegal all method call for argument type, ${shown(arg)}, for collection: ${shown(c.receiver)}`);
  return !taken && missing();
}

export function refusesNativeArguments(c: Call, native: NativeTypeInfo, sigs: readonly NativeSig[], typeName: string): boolean {
  const { ck, args } = c;
  const cls = native.name.toLowerCase().replace(/^\w+\./, '');
  const method = c.at.name.toLowerCase();
  if (!RECORDED_METHODS[cls]?.split(' ').includes(method) || !sigs.length || args.some(hasUnknown)) return false;
  const hidden = HIDDEN[`${cls}.${method}(${args.map(formatStatic).join(',').toLowerCase()})`];
  if (hidden) return refuse(c, hidden);
  const type = c.receiver.args.length || c.receiver.sobject ? shown(c.receiver) : typeName;
  const missing = () => refuse(c, `Method does not exist or incorrect signature: ${signatureText(c)} from the type ${type}`);
  const bulk = refusesBulk(c, sigs, missing);
  if (bulk !== undefined) return bulk;
  const bind = (v: string) => c.receiver.args[native.typeParams.indexOf(v)];
  const params = new Map(sigs.map((s) => [s, s.params.map((p) => parseSig(ck, p, bind))]));
  const fits = sigs.filter((s) => params.get(s)!.every((p, i) => TAKES_ANYTHING[`${cls}.${method}`] === i || argumentFits(ck, args[i]!, p)));
  if (!fits.length) return missing();
  if (fits.length < 2 || !args.some((a) => a.kind === 'null')) return false;
  const rank = (x: NativeSig, y: NativeSig) => params.get(x)!.map((p, i) => ck.assignable(p, params.get(y)![i]!));
  return !mostSpecific(fits, rank, false).length && refuse(c, `Ambiguous method signature: ${signatureText(c)}`);
}
