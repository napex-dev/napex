// What a live org's transactions changed, moved over a seed and schema the source was edited into: only changed fields, values of a changed type converted where that is certain (docs/explanation/design/preview.md).

import {
  boolean,
  decimal,
  Decimal,
  findField,
  idSuffix,
  integer,
  isId18,
  string,
  typeNameOf,
  type FieldDescribe,
  type SObjectDescribe,
  type Value,
} from '@napex/plugin-api';
import { lowercase, type SeedLayer } from './record-seed.ts';
import type { StoredFields, StoredRecord } from './record-store.ts';

/** One record the run layer holds: `record` is null when it was purged, `base` the seed record it replaced. */
export interface RecordChange {
  id: string;
  record: Readonly<StoredRecord> | null;
  base?: Readonly<StoredRecord>;
}

export interface Snapshot {
  changes: readonly RecordChange[];
  counters: ReadonlyMap<string, number>;
}

export interface Carried {
  /** The run layer over the new seed, by record Id. */
  entries: [string, StoredRecord | null][];
  /** What could not be carried, for the user. */
  warnings: string[];
}

export function carryChanges(snapshot: Snapshot, seed: SeedLayer, describeOf: (sobject: string) => SObjectDescribe | undefined): Carried {
  const entries: [string, StoredRecord | null][] = [];
  const warnings = new Set<string>();
  for (const { id, record, base } of snapshot.changes) {
    const fresh = seed.byId.get(id);
    if (!record) {
      if (fresh) entries.push([id, null]);
      continue;
    }
    const describe = describeOf(record.describe.name);
    if (!describe) {
      warnings.add(`the records of ${record.describe.name} are gone: the project no longer has the object`);
      continue;
    }
    // Over a seed record only the fields a transaction changed; the rest are as the source has them now.
    const under = base && fresh;
    const fields: StoredFields = new Map(under ? fresh.fields : []);
    const names = new Set([...record.fields.keys(), ...(under ? base.fields.keys() : [])]);
    for (const key of names) {
      const slot = record.fields.get(key);
      if (under && slot?.value === base.fields.get(key)?.value) continue;
      const name = slot?.name ?? base!.fields.get(key)!.name;
      const was = findField(record.describe, name);
      const now = findField(describe, name);
      if (was && !now) {
        fields.delete(key);
        if (slot?.value != null) warnings.add(`${describe.name}.${name}: the field is gone; its values are left out`);
        continue;
      }
      let value: Value = slot?.value ?? null;
      if (value !== null && was && now && !sameShape(was, now)) {
        const converted = asFieldValue(value, now);
        if (converted === undefined) {
          fields.delete(key);
          warnings.add(`${describe.name}.${name}: a value could not be converted to the field's new type (${now.type}); it is left out`);
          continue;
        }
        value = converted;
      }
      fields.set(lowercase(name), { name, value });
    }
    entries.push([id, { ...record, describe, fields }]);
  }
  return { entries, warnings: [...warnings] };
}

const sameShape = (a: FieldDescribe, b: FieldDescribe): boolean => a.type === b.type && a.length === b.length && a.precision === b.precision && a.scale === b.scale;

const TEXT = new Set(['string', 'textarea', 'picklist', 'multipicklist', 'combobox', 'phone', 'email', 'url', 'encryptedstring']);
const DECIMAL = new Set(['double', 'currency', 'percent']);
const NUMBER = /^-?\d+(\.\d+)?$/;

/** The value as a field of the new type holds it, or undefined where that would take a guess. */
function asFieldValue(value: Exclude<Value, null>, field: FieldDescribe): Value | undefined {
  const text = value.t === 'String' ? value.v : value.t === 'Integer' || value.t === 'Long' || value.t === 'Boolean' ? String(value.v) : value.t === 'Decimal' ? value.v.toString() : undefined;
  if (TEXT.has(field.type)) return text !== undefined && (!field.length || text.length <= field.length) ? string(text) : undefined;
  if (field.type === 'date' || field.type === 'datetime' || field.type === 'time') return typeNameOf(value).toLowerCase() === field.type ? value : undefined;
  if (text === undefined) return undefined;
  if (field.type === 'boolean') return text === 'true' || text === 'false' ? boolean(text === 'true') : undefined;
  if (field.type === 'int') return /^-?\d+(\.0+)?$/.test(text) && Math.abs(Number(text)) <= 2147483647 ? integer(Number(text)) : undefined;
  if (DECIMAL.has(field.type)) {
    const [whole = '', fraction = ''] = text.replace('-', '').split('.');
    const places = fraction.replace(/0+$/, '').length;
    const fits = field.scale === undefined || (places <= field.scale && (!field.precision || whole.replace(/^0+/, '').length <= field.precision - field.scale));
    return NUMBER.test(text) && fits ? decimal(Decimal.parse(text)) : undefined;
  }
  if (field.type === 'id' || field.type === 'reference') {
    const id = text.length === 15 ? text + idSuffix(text) : text;
    return isId18(id) ? string(id) : undefined;
  }
  return undefined;
}
