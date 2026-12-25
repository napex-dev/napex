// A custom metadata type's records as rows: what a query reads and what getAll and getInstance give (cases metadata/*).

import {
  Decimal,
  dateValue,
  datetimeValue,
  dayNumber,
  NotImplementedError,
  boolean,
  decimal,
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
  type SObjectDescribe,
  type SourceLoc,
  type Slot,
  type Value,
} from '@napex/apex-model';
import { mdtDefaults, type FormulaHost } from '../../formulas/index.ts';
import type { Asking } from '../querier.ts';
import { mdtParent, mdtRecordNamed, mdtTarget, ENTITY_DEFINITION, FIELD_DEFINITION, entityId, entityName, fieldDefinitionValue, isEntityLookup, isFieldLookup } from '../../records/index.ts';
import type { OrgRun, StoredRecord } from '../../records/index.ts';

export type Row = Readonly<Record<string, string | number | boolean | null>>;

const STRING_FIELDS = new Set(['string', 'textarea', 'picklist', 'email', 'phone', 'url', 'id', 'reference', 'multipicklist', 'encryptedstring']);

export function record(host: FormulaHost, d: SObjectDescribe, row: Row): ApexObject {
  const { run } = host;
  const obj = newSObject(d);
  const state = sobjectOf(obj)!;
  for (const [name, raw] of Object.entries(row)) {
    const field = findField(d, name);
    if (!field) continue;
    try {
      if (isEntityLookup(field) && typeof raw === 'string' && raw !== '') {
        const name = entityName(run, raw);
        if (name) {
          setField(state, field, string(entityId(name)));
          const parent = run.host.sobject(ENTITY_DEFINITION);
          if (parent) setParent(state, field, ref(newSObject(parent)));
          continue;
        }
      }
      if (isFieldLookup(field) && typeof raw === 'string' && raw !== '') {
        const id = fieldDefinitionValue(run, d, (f) => (typeof row[f.name] === 'string' ? string(row[f.name] as string) : null), raw);
        const parent = run.host.sobject(FIELD_DEFINITION);
        if (id && parent) {
          setField(state, field, string(id));
          setParent(state, field, ref(newSObject(parent)));
          continue;
        }
      }
      const target = mdtTarget(field);
      const related = target && typeof raw === 'string' ? mdtRecordNamed(run, target, raw) : undefined;
      if (target && related) {
        setField(state, field, string(related.id));
        setParent(state, field, mdtParent(run, target, related.developerName));
        continue;
      }
      setField(state, field, value(field.type, raw, d.name, name));
    } catch (err) {
      if (!(err instanceof NotImplementedError)) throw err;
      state.fields.set(field.name.toLowerCase(), unreadable(field.name, err));
    }
  }
  for (const [name, v] of mdtDefaults(host, d, Object.keys(row))) setField(state, findField(d, name)!, v);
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

export function records(run: OrgRun, typeName: string): { d: SObjectDescribe; rows: readonly Row[] } {
  const d = run.host.sobject(typeName);
  if (!d) throw new NotImplementedError(`custom metadata type ${typeName}, which the schema does not describe`, undefined, 'project-data');
  const rows = run.host.customMetadata(d.name);
  const nameless = rows.find((r) => typeof r.DeveloperName !== 'string' || r.DeveloperName === '');
  if (nameless) throw new NotImplementedError(`a custom metadata record of ${d.name} without a DeveloperName (Id ${String(nameless.Id)}) in the schema`, undefined, 'project-data');
  return { d, rows };
}

export function meant(d: SObjectDescribe, named: readonly Row[], namespace: string | undefined, loc: SourceLoc): Row {
  const row = meantByBareName(named, (r) => (typeof r.NamespacePrefix === 'string' ? r.NamespacePrefix : null), namespace);
  if (!row) throw new NotImplementedError(`a custom metadata record name two packages have: ${d.name}.${String(named[0]!.DeveloperName)}`, loc);
  return row;
}

export function customMetadataRows(at: Asking, d: SObjectDescribe): StoredRecord[] {
  return records(at.run, d.name).rows.map((row) => {
    if (typeof row.Id !== 'string' || row.Id === '') throw new NotImplementedError(`a custom metadata record of ${d.name} without an Id in the schema`, at.loc, 'project-data');
    return { id: row.Id, describe: d, deleted: false, fields: new Map(sobjectOf(record(at.formulas, d, row))!.fields) };
  });
}
