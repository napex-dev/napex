// Custom metadata types (cases metadata/*): `Widget__mdt.getAll()` and
// `getInstance()` over the records of the org's mirror. The runtime routes the
// call to this hidden class, giving the type's name as the first argument.

import {
  CUSTOM_METADATA_CLASS,
  Decimal,
  dateValue,
  datetimeValue,
  dayNumber,
  NotImplementedError,
  boolean,
  decimal,
  definePlugin,
  findField,
  integer,
  meantByBareName,
  newSObject,
  ref,
  setField,
  setParent,
  sobjectOf,
  string,
  type ApexObject,
  type NativeContext,
  type SObjectDescribe,
  type Slot,
  type Value,
} from '@napex/plugin-api';
import { readOnlyMap } from './collections.ts';
import { mdtDefaults } from './mdt-defaults.ts';
import { mdtParent, mdtRecordNamed, mdtTarget } from './mdt-relationships.ts';
import { ENTITY_DEFINITION, FIELD_DEFINITION, entityId, entityName, fieldDefinitionValue, isEntityLookup, isFieldLookup } from './entity-definition.ts';
import type { StoredRecord } from './org-store.ts';

type Row = Readonly<Record<string, string | number | boolean | null>>;

const STRING_FIELDS = new Set(['string', 'textarea', 'picklist', 'email', 'phone', 'url', 'id', 'reference', 'multipicklist', 'encryptedstring']);

/** A fresh, read-only SObject for a mirror row; the org hands out a new one per call (case metadata/003). */
function record(ctx: NativeContext, d: SObjectDescribe, row: Row): ApexObject {
  const obj = newSObject(d);
  const state = sobjectOf(obj)!;
  for (const [name, raw] of Object.entries(row)) {
    const field = findField(d, name);
    if (!field) continue;
    try {
      // A metadata relationship to EntityDefinition holds the object's Id, and its parent is the EntityDefinition (case metadata/027).
      if (isEntityLookup(field) && typeof raw === 'string' && raw !== '') {
        const name = entityName(ctx, raw);
        if (name) {
          setField(state, field, string(entityId(name)));
          // The parent a record from getAll or getInstance has is an EntityDefinition without values (QualifiedApiName reads null).
          const parent = ctx.sobject(ENTITY_DEFINITION);
          if (parent) setParent(state, field, ref(newSObject(parent)));
          continue;
        }
      }
      // The same for a metadata relationship to FieldDefinition, a field of the record's object.
      if (isFieldLookup(field) && typeof raw === 'string' && raw !== '') {
        const id = fieldDefinitionValue(ctx, d, (f) => (typeof row[f.name] === 'string' ? string(row[f.name] as string) : null), raw);
        const parent = ctx.sobject(FIELD_DEFINITION);
        if (id && parent) {
          setField(state, field, string(id));
          setParent(state, field, ref(newSObject(parent)));
          continue;
        }
      }
      const target = mdtTarget(field);
      const related = target && typeof raw === 'string' ? mdtRecordNamed(ctx, target, raw) : undefined;
      if (target && related) {
        setField(state, field, string(related.id));
        setParent(state, field, mdtParent(ctx, target, related.developerName));
        continue;
      }
      setField(state, field, value(field.type, raw, d.name, name));
    } catch (err) {
      if (!(err instanceof NotImplementedError)) throw err;
      // A field of a type not modelled yet fails only when it is read, so the record's other fields stay usable.
      state.fields.set(field.name.toLowerCase(), unreadable(field.name, err));
    }
  }
  for (const [name, v] of mdtDefaults(ctx, d, Object.keys(row))) setField(state, findField(d, name)!, v);
  state.readOnly = true;
  return obj;
}

function unreadable(name: string, err: NotImplementedError): Slot {
  return {
    name,
    get value(): Value {
      throw err;
    },
    set value(_: Value) {
      throw err;
    },
  };
}

function value(type: string, raw: string | number | boolean | null, sobject: string, field: string): Value {
  if (raw === null) return null;
  if (type === 'boolean' && typeof raw === 'boolean') return boolean(raw);
  if (type === 'int' && typeof raw === 'number') return integer(raw);
  // A Number field reads as a Decimal with at least one decimal place: 42 is 42.0 (case metadata/002).
  if (['double', 'currency', 'percent'].includes(type) && typeof raw === 'number') return decimal(Decimal.fromDouble(raw));
  if (type === 'datetime' && typeof raw === 'string') {
    const ms = Date.parse(raw.replace(/([+-]\d\d)(\d\d)$/, '$1:$2'));
    if (!Number.isNaN(ms)) return datetimeValue(ms);
  }
  const ymd = type === 'date' && typeof raw === 'string' ? /^(\d{4})-(\d\d)-(\d\d)$/.exec(raw) : null;
  if (ymd) return dateValue(dayNumber(Number(ymd[1]), Number(ymd[2]), Number(ymd[3])));
  if (STRING_FIELDS.has(type) && typeof raw === 'string') return string(raw);
  throw new NotImplementedError(`a ${type} field of a custom metadata record (${sobject}.${field})`);
}

function records(ctx: NativeContext, typeName: string): { d: SObjectDescribe; rows: readonly Row[] } {
  const d = ctx.sobject(typeName);
  if (!d) throw new NotImplementedError(`custom metadata type ${typeName}, which the schema does not describe`);
  const rows = ctx.customMetadata(d.name);
  const nameless = rows.find((r) => typeof r.DeveloperName !== 'string' || r.DeveloperName === '');
  if (nameless) throw new NotImplementedError(`a custom metadata record of ${d.name} without a DeveloperName (Id ${String(nameless.Id)}) in the schema`);
  return { d, rows };
}

/**
 * The record a DeveloperName means among those that have it, which the project and a package may both do: `getAll` and `getInstance` answer
 * the same one (cases metadata/014, 015). SOQL reads them all.
 */
function meant(ctx: NativeContext, d: SObjectDescribe, named: readonly Row[]): Row {
  const row = meantByBareName(named, (r) => (typeof r.NamespacePrefix === 'string' ? r.NamespacePrefix : null), ctx.callerNamespace());
  if (!row) throw new NotImplementedError(`a custom metadata record name two packages have: ${d.name}.${String(named[0]!.DeveloperName)}`, ctx.loc);
  return row;
}

/** The type's records as SOQL reads them: always visible, test or not (case metadata/008). */
export function customMetadataRows(ctx: NativeContext, d: SObjectDescribe): StoredRecord[] {
  return records(ctx, d.name).rows.map((row) => {
    if (typeof row.Id !== 'string' || row.Id === '') throw new NotImplementedError(`a custom metadata record of ${d.name} without an Id in the schema`, ctx.loc);
    return { id: row.Id, describe: d, deleted: false, fields: new Map(sobjectOf(record(ctx, d, row))!.fields) };
  });
}

export const metadataPlugin = definePlugin({
  name: 'stdlib/metadata',
  register(r) {
    r.defineClass(CUSTOM_METADATA_CLASS, {
      namespace: 'System',
      statics: {
        getAll: [
          {
            params: ['String'],
            returns: 'Map<String,SObject>',
            impl: (ctx: NativeContext, [t]: Value[]) => {
              const { d, rows } = records(ctx, (t as { v: string }).v);
              // Keys are the DeveloperName as written, in DeveloperName order (case metadata/001), without the namespace even for a managed type's records (case metadata/014); the Map may not be changed (case metadata/010).
              const named = new Map<string, Row[]>();
              for (const row of rows) named.set(row.DeveloperName as string, [...(named.get(row.DeveloperName as string) ?? []), row]);
              const entries = [...named].map(([name, of]): [Value, Value] => [string(name), ref(record(ctx, d, meant(ctx, d, of)))]);
              return readOnlyMap(ctx, { name: 'String', args: [] }, { name: d.name, args: [] }, entries);
            },
          },
        ],
        getInstance: [
          {
            params: ['String', 'String'],
            returns: 'SObject',
            impl: (ctx: NativeContext, [t, key]: Value[]) => {
              const { d, rows } = records(ctx, (t as { v: string }).v);
              if (key === null || key === undefined) return null;
              const k = (key as { v: string }).v;
              // By DeveloperName, case-sensitively (case metadata/003); else by record Id (case metadata/004).
              const named = rows.filter((x) => x.DeveloperName === k);
              const row = named.length ? meant(ctx, d, named) : rows.find((x) => x.Id === k);
              return row ? ref(record(ctx, d, row)) : null;
            },
          },
        ],
      },
    });
  },
});
