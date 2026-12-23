// Order of execution, saved picklist values: a value is saved in the case of the picklist's own entry, and a restricted picklist refuses what it does not list (case dml/341).

import { string, type ApexObject, type FieldDescribe, type SObjectDescribe } from '@napex/plugin-api';
import type { RecordStore } from '../record-store.ts';
import { sobject } from './rows.ts';
import type { RowError } from './types.ts';

interface Picklists {
  single: FieldDescribe[];
  multi: FieldDescribe[];
}
const PICKLISTS = new WeakMap<SObjectDescribe, Picklists>();

/** An object's picklist fields, worked out once. */
function picklistsOf(d: SObjectDescribe): Picklists {
  let out = PICKLISTS.get(d);
  if (!out) PICKLISTS.set(d, (out = { single: d.fields.filter((f) => f.type === 'picklist' && f.picklist), multi: d.fields.filter((f) => f.type === 'multipicklist') }));
  return out;
}

const picklists = (d: SObjectDescribe): FieldDescribe[] => picklistsOf(d).single;

/** The entry a written value names: the value without its surrounding blanks, matched without regard to case. */
const entryOf = (f: FieldDescribe, written: string) => f.picklist!.find((p) => p.value.toLowerCase() === written.trim().toLowerCase());

/**
 * Saves each picklist value in the case of its entry. A value the picklist does not list keeps the case a row of the object already
 * holds it in, else the case written, trimmed.
 */
export function canonicalPicklists(d: SObjectDescribe, copy: ApexObject, store: RecordStore): void {
  canonicalMultiPicklists(d, copy);
  const fields = sobject(copy).fields;
  for (const f of picklists(d)) {
    const slot = fields.get(f.name.toLowerCase());
    const v = slot?.value;
    if (!slot || v?.t !== 'String') continue;
    const entry = entryOf(f, v.v);
    let saved = entry?.value;
    if (saved === undefined && !f.restrictedPicklist) {
      const wanted = v.v.trim().toLowerCase();
      const held = store.rowsOf(d).map((r) => r.fields.get(f.name.toLowerCase())?.value).find((x) => x?.t === 'String' && x.v.toLowerCase() === wanted);
      saved = held?.t === 'String' ? held.v : v.v.trim();
    }
    if (saved !== undefined && saved !== v.v) fields.set(f.name.toLowerCase(), { ...slot, value: string(saved) });
  }
}

/**
 * Saves a multi-select picklist's `;` list without its empty entries: the listed values first, in the picklist's order and case,
 * then the others as written; a repeated value is kept, and a list with no entry is null (case dml/463).
 * A value a before trigger assigns is saved the same way (case dml/478).
 */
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

/** The refusal of a restricted picklist given a value it does not list, or null. */
export function restrictedPicklistRefusal(d: SObjectDescribe, record: ApexObject): RowError | null {
  const fields = sobject(record).fields;
  for (const f of picklists(d)) {
    const v = fields.get(f.name.toLowerCase())?.value;
    // A queue may serve any object that supports queues, custom ones too: the schema's list of QueueSobject.SobjectType holds the standard ones only.
    if (d.name === 'QueueSobject' && f.name === 'SobjectType') continue;
    // The locale and language codes of a user are the platform's own list (`es` is a locale), which the schema does not give whole.
    if (d.name === 'User' && ['LocaleSidKey', 'LanguageLocaleKey', 'TimeZoneSidKey'].includes(f.name)) continue;
    if (!f.restrictedPicklist || v?.t !== 'String' || v.v.trim() === '' || entryOf(f, v.v)) continue;
    return { code: 'INVALID_OR_NULL_FOR_RESTRICTED_PICKLIST', message: `${f.label ?? f.name}: bad value for restricted picklist field: ${v.v}`, fields: [f.name] };
  }
  return null;
}
