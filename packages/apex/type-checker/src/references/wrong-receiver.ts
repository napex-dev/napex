// Checker: wrong receivers — a platform instance method or an enum's value method called through its class's name, and a static one through a value (cases compile/142-146, 155-157, 274, 275; issue #311).

import { NotImplementedError } from '@napex/apex-model';
import type * as A from '@napex/apex-parser';
import { formatStatic, isPrimitive, named, type StaticType } from '../types/static-type.ts';
import { declaredTypeRefused, nearestNative } from '../types/overload-rules.ts';
import { type Ctx, type NativeSig, type NativeTypeInfo, Checker, hasUnknown, splitTop } from '../checker.ts';
import { fullNativeName, parseSig } from '../types/typing.ts';
import { argumentFits } from './native-arguments.ts';

const SHOWN_BARE = new Set(['string', 'integer', 'long', 'decimal', 'double', 'boolean', 'date', 'datetime', 'time', 'blob', 'id', 'object', 'sobject', 'exception', 'list', 'set', 'map']);

const ORG_RETURNS: Record<string, string> = { 'List.iterator': 'System.ListIterator', 'Set.iterator': 'System.ListIterator', 'List.add(T)': 'Object' };

const RETURNED_PARAMS: Record<string, string> = { 'List.T': 't', 'Iterator.T': 't', 'Map.V': 'v' };

const OBJECT_METHODS = new Set(['equals', 'hashcode', 'tostring']);

const OBJECT_METHODS_RECORDED = new Set(
  `String Date Datetime Time Decimal Integer Long Double Boolean Blob Id List Set Map SObject Exception System.Type System.Version System.Url
  System.Pattern System.Matcher System.HttpRequest System.JSONParser System.PageReference System.SelectOption Database.SaveResult
  Schema.DescribeSObjectResult Schema.SObjectType Messaging.SingleEmailMessage System.Location System.UUID System.TimeZone ApexPages.Message
  dom.Document`.split(/\s+/),
);

const FROM_BASE_CLASS: Record<string, readonly string[]> = {
  'System.Url': ['equals', 'hashcode'],
  'System.TimeZone': ['equals', 'hashcode'],
  'System.Pattern': ['equals', 'hashcode', 'tostring'],
  'System.Matcher': ['equals', 'hashcode', 'tostring'],
  'System.JSONParser': ['equals', 'hashcode', 'tostring'],
};

const OBJECT_METHOD_SPELLING: Record<string, string> = { 'System.Type.hashcode': 'hashcode' };

const BASE_DECLARED_IN = /^(ConnectApi|eventbus)\.\w+Exception$/;
const DECLARED_BY_BASE: Record<string, string> = {
  ...Object.fromEntries(['getmessage', 'getcause', 'setmessage', 'initcause', 'getlinenumber', 'getstacktracestring', 'hashcode'].map((m) => [m, 'System.ApexBaseException'])),
  tostring: 'Exception',
};

const ENUM_OF_EVERY = new Set(['name/0', 'tostring/0']);
const ENUM_OF_ITS_OWN: Record<string, readonly [returns: string, name: string, params: string]> = {
  'ordinal/0': ['Integer', 'ordinal', ''],
  'hashcode/0': ['Integer', 'hashCode', ''],
  'equals/1': ['Boolean', 'equals', 'Object'],
};

const ORG_NAMESPACES: Record<string, string> = { 'System.ApexPages.': 'ApexPages.', 'System.Invocable.': 'Invocable.', 'Dom.': 'dom.' };

const UNREGISTERED = new Map<string, { name: string; sig: NativeSig }>(Object.entries({
  equals: { name: 'equals', sig: { params: ['Object'], returns: 'Boolean' } },
  hashcode: { name: 'hashCode', sig: { params: [], returns: 'Integer' } },
  tostring: { name: 'toString', sig: { params: [], returns: 'String' } },
  'Double.round': { name: 'round', sig: { params: [], returns: 'Long' } },
  'Id.to15': { name: 'to15', sig: { params: [], returns: 'String' } },
  'Id.getsobjecttype': { name: 'getSobjectType', sig: { params: [], returns: 'Schema.SObjectType' } },
}));

export function refusesEnumThroughType(ck: Checker, native: NativeTypeInfo, e: A.CallExpr, args: StaticType[]): boolean {
  const name = e.name.toLowerCase();
  if (!native.enumConstants || native.statics.has(name) || native.instance.has(name) || args.some(hasUnknown)) return false;
  const key = `${name}/${args.length}`;
  if (key === 'values/0' || (key === 'valueof/1' && argumentFits(ck, args[0]!, named('String')))) return false;
  const own = ENUM_OF_ITS_OWN[key];
  const signature = ENUM_OF_EVERY.has(key) ? `String Enum.${name === 'name' ? 'name' : 'toString'}()` : own && `${own[0]} ${shownClass(native)}.${own[1]}(${own[2]})`;
  ck.report(signature ? `Non static method cannot be referenced from a static context: ${signature}` : `Method does not exist or incorrect signature: void ${e.name}(${args.map(formatStatic).join(', ')}) from the type ${shownClass(native)}`, e.loc);
  return true;
}

export function refusesInstanceThroughType(ck: Checker, native: NativeTypeInfo, e: A.CallExpr, args: StaticType[], ctx: Ctx): boolean {
  const key = e.name.toLowerCase();
  if (key === 'adderror' && native.name === 'String') {
    ck.report('addError must be invoked on an expression that is an exact SObject field reference', e.loc);
    return true;
  }
  const method = instanceMethod(ck, native, key);
  if (!method || mayBeInheritedField(ck, ctx)) return false;
  const statics = ck.natives.lineage(native).flatMap((c) => c.statics.get(key) ?? []);
  const throughStatic = fitting(ck, native, statics, args);
  if (throughStatic.fits.length || throughStatic.unsettled) return false;
  if (e.target?.kind === 'Name' && native.name !== 'Exception' && native.name.endsWith('Exception')) {
    ck.report(`Variable does not exist: ${e.target.name}`, e.loc);
    return true;
  }
  const { fits, unsettled } = fitting(ck, method.owner, method.sigs, args);
  const unknown = args.some(hasUnknown);
  if (unknown && method.sigs.filter((s) => s.params.length === args.length).length !== 1) return false;
  if (fits.length) return reportWith(ck, 'Non static method cannot be referenced from a static context', native, method.name, fits, args, e);
  if (unsettled || unknown) return false;
  ck.report(`Method does not exist or incorrect signature: void ${e.name}(${args.map(formatStatic).join(', ')}) from the type ${shownClass(native)}`, e.loc);
  return true;
}

export function refusesStaticThroughValue(ck: Checker, native: NativeTypeInfo, e: A.CallExpr, args: StaticType[]): boolean {
  const key = e.name.toLowerCase();
  const own = native.instance.get(key);
  const statics = native.statics.get(key);
  if (!own || !statics || args.some(hasUnknown)) return false;
  const instance = fitting(ck, native, own, args);
  if (instance.fits.length || instance.unsettled) return false;
  const { fits } = fitting(ck, native, statics, args);
  return fits.length > 0 && reportWith(ck, 'Static method cannot be referenced from a non static context', native, declaredName(ck, native, key), fits, args, e);
}

function instanceMethod(ck: Checker, native: NativeTypeInfo, key: string): { owner: NativeTypeInfo; name: string; sigs: NativeSig[] } | undefined {
  const lineage = ck.natives.lineage(native);
  const owner = lineage.find((c) => c.instance.has(key));
  if (owner) return { owner, name: declaredName(ck, native, key), sigs: owner.instance.get(key)! };
  const found = UNREGISTERED.get(`${native.name}.${key}`) ?? (lineage.some((c) => c.instance.size) || OBJECT_METHODS_RECORDED.has(shownClass(native)) ? UNREGISTERED.get(key) : undefined);
  return found && { owner: native, name: found.name, sigs: [found.sig] };
}

const declaredName = (ck: Checker, native: NativeTypeInfo, key: string): string =>
  ck.natives.lineage(native).find((c) => c.declaredNames?.has(key))?.declaredNames!.get(key) ?? key;

function mayBeInheritedField(ck: Checker, ctx: Ctx): boolean {
  for (let c = ctx.owner; c; c = c.outer) {
    const base = ck.table.foreignBase(c);
    if (base && !ck.natives.findClass(base.name)) return true;
  }
  return false;
}

function fitting(ck: Checker, owner: NativeTypeInfo, sigs: NativeSig[], args: StaticType[]): { fits: NativeSig[]; unsettled: boolean } {
  let unsettled = false;
  const takes = (p: string, arg: StaticType, wanted: 'yes' | 'maybe') => {
    if (mentionsTypeParam(owner, p)) {
      unsettled ||= hasUnknown(arg);
      return arg.kind === 'null';
    }
    if (arg.kind === 'named' && (declaredTypeRefused(arg, p) || (p === 'System.Location' && isPrimitive(arg)))) return false;
    const taken = ck.assignable(arg, parseSig(ck, p, () => undefined));
    return taken === 'yes' || (wanted === 'maybe' && taken === 'maybe');
  };
  const taking = (wanted: 'yes' | 'maybe') => sigs.filter((s) => s.params.length === args.length && s.params.every((p, i) => takes(p, args[i]!, wanted)));
  const exact = taking('yes');
  return { fits: exact.length ? exact : taking('maybe'), unsettled };
}

function reportWith(ck: Checker, problem: string, native: NativeTypeInfo, name: string, fits: NativeSig[], args: StaticType[], e: A.CallExpr): boolean {
  if (fits.length > 1 && args.some((a) => a.kind === 'null') && new Set(fits.map((s) => s.params.join())).size > 1) {
    ck.report(`Ambiguous method signature: void ${e.name}(${args.map(formatStatic).join(', ')})`, e.loc);
    return true;
  }
  const nearest = args.every((a) => a.kind === 'named') ? nearestNative(fits) : undefined;
  const shown = (nearest ? [nearest] : fits).map((s) => signatureText(ck, native, name, s));
  if (!shown[0] || !shown.every((s) => s === shown[0])) throw new NotImplementedError(`the org's refusal of ${native.name}.${name}() called the wrong way`, e.loc);
  ck.report(`${problem}: ${shown[0]}`, e.loc);
  return true;
}

function signatureText(ck: Checker, native: NativeTypeInfo, name: string, sig: NativeSig): string | undefined {
  const written = `${native.name}.${name}`;
  const returns = ORG_RETURNS[`${written}(${sig.params.join()})`] ?? ORG_RETURNS[written] ?? RETURNED_PARAMS[`${native.name}.${sig.returns}`] ?? (/^Iterator\b/.test(sig.returns) ? undefined : typeText(ck, native, sig.returns));
  const params = sig.params.map((p) => (native.typeParams.includes(p) ? 'Object' : typeText(ck, native, p)));
  if (!returns || !params.every(Boolean)) return undefined;
  const method = name.toLowerCase();
  const base = BASE_DECLARED_IN.test(native.name) ? DECLARED_BY_BASE[method] : undefined;
  if (base) return `${returns} ${base}.${name}(${params.join(', ')})`;
  const shown = shownClass(native);
  if (!OBJECT_METHODS.has(method)) return `${returns} ${shown}.${name}(${params.join(', ')})`;
  if (!OBJECT_METHODS_RECORDED.has(shown) && !shown.startsWith('ConnectApi.')) return undefined;
  const declaring = FROM_BASE_CLASS[shown]?.includes(method) ? 'System.ApexBaseClass' : shown;
  return `${returns} ${declaring}.${OBJECT_METHOD_SPELLING[`${shown}.${method}`] ?? name}(${params.join(', ')})`;
}

function typeText(ck: Checker, native: NativeTypeInfo, written: string): string | undefined {
  const text = written.trim();
  if (text === 'void') return text;
  if (/^[A-Z]$/.test(text)) return undefined;
  const [, base, inner] = /^([\w.]+)(?:<(.*)>)?$/.exec(text) ?? [];
  if (!base) return undefined;
  const found = base === 'Object' ? { name: base } : ck.natives.findClass(base);
  if (!found) return undefined;
  const shown = shownClass(found);
  if (!inner || mentionsTypeParam(native, inner)) return shown;
  const args = splitTop(inner).map((a) => typeText(ck, native, a));
  return args.every(Boolean) ? `${shown}<${args.join(',')}>` : undefined;
}

const mentionsTypeParam = (owner: NativeTypeInfo, text: string): boolean => text.split(/[<>,\s]+/).some((part) => owner.typeParams.includes(part));

export function shownClass(native: { name: string; namespace?: string }): string {
  if (SHOWN_BARE.has(native.name.toLowerCase())) return native.name;
  const full = fullNativeName(native);
  const written = Object.keys(ORG_NAMESPACES).find((prefix) => full.startsWith(prefix));
  return written ? ORG_NAMESPACES[written] + full.slice(written.length) : full;
}
