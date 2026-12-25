// Order of execution, saved picklist values: a value is saved in the case of the picklist's own entry, and a restricted picklist refuses what it does not list (cases dml/341, sobjects/201, 203, 204).

import { findField, NotImplementedError, string, type ApexObject, type FieldDescribe, type SObjectDescribe } from '@napex/apex-model';
import type { RecordStore } from '../../records/index.ts';
import { sobject } from './rows.ts';
import type { RowError } from './types.ts';

interface Picklists {
  single: FieldDescribe[];
  multi: FieldDescribe[];
}
const PICKLISTS = new WeakMap<SObjectDescribe, Picklists>();

function picklistsOf(d: SObjectDescribe): Picklists {
  let out = PICKLISTS.get(d);
  if (!out) PICKLISTS.set(d, (out = { single: d.fields.filter((f) => f.type === 'picklist' && f.picklist), multi: d.fields.filter((f) => f.type === 'multipicklist') }));
  return out;
}

const picklists = (d: SObjectDescribe): FieldDescribe[] => picklistsOf(d).single;

const codes = (text: string): ReadonlySet<string> => new Set(text.split(' '));

const LANGUAGE_LOCALES = codes('af am ar bg bn bs ca cs cy da de el es et eu fi fr ga gu haw hi hmn hr ht hu hy in is it iw ja ji ka kk kl km kn ko lb lt lv mi mk ml mr ms mt my nl no pa pl pt ro rm ru sh sk sl sm sq sr sv sw ta te th tl tr uk ur vi xh zh zu');
const REFUSED_LOCALES = codes('az be dz en he id ky lo lu ne ps rn so tg ti uz yi yo');

type SObjectLookup = (name: string) => SObjectDescribe | undefined;

function unlisted(d: SObjectDescribe, f: FieldDescribe, written: string, sobject: SObjectLookup): string | undefined {
  const wanted = written.trim().toLowerCase();
  if (d.name === 'QueueSobject' && f.name === 'SobjectType' && wanted.endsWith('__c')) {
    const served = sobject(wanted);
    return served && !served.customSetting && served.sharingModel !== 'ControlledByParent' ? served.name : undefined;
  }
  if ((d.name === 'ObjectPermissions' || d.name === 'FieldPermissions') && f.name === 'SobjectType') return sobject(wanted)?.name;
  if (d.name === 'FieldPermissions' && f.name === 'Field') {
    const [object = '', field = ''] = wanted.split('.');
    const target = sobject(object);
    const held = target && findField(target, field);
    return held ? `${target.name}.${held.name}` : undefined;
  }
  if (d.name !== 'User' || f.name !== 'LocaleSidKey') return undefined;
  if (LANGUAGE_LOCALES.has(wanted)) return wanted;
  if (/^[a-z]{2,3}$/.test(wanted) && !REFUSED_LOCALES.has(wanted)) throw new NotImplementedError(`the user locale ${written}`);
  return undefined;
}

function entryOf(d: SObjectDescribe, f: FieldDescribe, written: string, sobject: SObjectLookup): string | undefined {
  const wanted = written.trim().toLowerCase();
  return f.picklist!.find((p) => p.value.toLowerCase() === wanted)?.value ?? unlisted(d, f, written, sobject);
}

export function canonicalPicklists(d: SObjectDescribe, copy: ApexObject, store: RecordStore, sobjectNamed: SObjectLookup): void {
  canonicalMultiPicklists(d, copy);
  const fields = sobject(copy).fields;
  for (const f of picklists(d)) {
    const slot = fields.get(f.name.toLowerCase());
    const v = slot?.value;
    if (!slot || v?.t !== 'String') continue;
    let saved = entryOf(d, f, v.v, sobjectNamed);
    if (saved === undefined && !f.restrictedPicklist) {
      const wanted = v.v.trim().toLowerCase();
      const held = store.rowsOf(d).map((r) => r.fields.get(f.name.toLowerCase())?.value).find((x) => x?.t === 'String' && x.v.toLowerCase() === wanted);
      saved = held?.t === 'String' ? held.v : v.v.trim();
    }
    if (saved !== undefined && saved !== v.v) fields.set(f.name.toLowerCase(), { ...slot, value: string(saved) });
  }
}

export function canonicalMultiPicklists(d: SObjectDescribe, copy: ApexObject): void {
  const fields = sobject(copy).fields;
  for (const f of picklistsOf(d).multi) {
    const slot = fields.get(f.name.toLowerCase());
    const v = slot?.value;
    if (!slot || v?.t !== 'String') continue;
    const written = v.v.split(';').map((x) => x.trim()).filter((x) => x !== '');
    const listed = f.picklist ?? [];
    const placeOf = (value: string) => {
      const at = listed.findIndex((p) => p.value.toLowerCase() === value.toLowerCase());
      return at < 0 ? listed.length : at;
    };
    const saved = written.sort((a, b) => placeOf(a) - placeOf(b)).map((x) => listed[placeOf(x)]?.value ?? x).join(';');
    if (saved !== v.v || saved === '') fields.set(f.name.toLowerCase(), { ...slot, value: saved === '' ? null : string(saved) });
  }
}

export function restrictedPicklistRefusal(d: SObjectDescribe, record: ApexObject, sobjectNamed: SObjectLookup): RowError | null {
  const fields = sobject(record).fields;
  for (const f of picklists(d)) {
    const v = fields.get(f.name.toLowerCase())?.value;
    if (!f.restrictedPicklist || v?.t !== 'String' || v.v.trim() === '' || entryOf(d, f, v.v, sobjectNamed) !== undefined) continue;
    return { code: 'INVALID_OR_NULL_FOR_RESTRICTED_PICKLIST', message: `${f.label ?? f.name}: bad value for restricted picklist field: ${v.v}`, fields: [f.name] };
  }
  return null;
}
