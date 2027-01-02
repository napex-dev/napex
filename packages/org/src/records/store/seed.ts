// Seed data: CSV exports and setup records read from an org that a run sees as the org's existing data (tests only with SeeAllData=true).
import { UNHELD } from './unheld.ts';
import { HOLIDAY_HOURS, startWithTime } from './holiday-hours.ts';
import {
  DECIMAL_FIELD_TYPES,
  blobValue,
  unreadBlob,
  NotImplementedError,
  boolean,
  dateValue,
  datetimeValue,
  decimal,
  Decimal,
  findField,
  idSuffix,
  integer,
  isId18,
  string,
  temporalOf,
  timeValue,
  type FieldDescribe,
  type SeedRecord,
  type SObjectDescribe,
  type Value,
  unreadScalar,
} from '@napex/apex-model';
import { parseIsoDate, parseIsoDatetime, parseIsoTime } from '@napex/apex-values';
import { SEED_ID_RANGE } from './stored-record.ts';

export interface SeedFile {
  sobject: string;
  file: string;
  text: string;
}

export interface Seed {
  records: SeedRecord[];
  warnings: string[];
}

export class SeedError extends Error {}

const COMPOUND = new Set(['address', 'location']);
const BASE64 = /^[A-Za-z0-9+/]*={0,2}$/;
export function readSeed(files: SeedFile[], sobject: (name: string) => SObjectDescribe | undefined): Seed {
  const records: SeedRecord[] = [];
  const warnings: string[] = [];
  const seen = new Set<string>();
  const counters = new Map<string, number>();
  for (const f of files) {
    const describe = sobject(f.sobject);
    if (!describe) {
      warnings.push(`${f.file}: left out: the schema has no SObject ${f.sobject}`);
      continue;
    }
    const [header, ...rows] = parseCsv(f.text, f.file);
    if (!header) continue;
    const skipped = new Map<string, string[]>();
    const skip = (reason: string, column: string) => skipped.set(reason, [...(skipped.get(reason) ?? []), column]);
    const named = new Set<string>();
    const columns = header.map((name): FieldDescribe | null => {
      const column = name.trim();
      if (named.has(column.toLowerCase())) throw new SeedError(`${f.file}: column ${column} is in the header twice`);
      named.add(column.toLowerCase());
      if (column.includes('.')) return (skip('relationship columns are not read; use the lookup Id column', column), null);
      const field = findField(describe, column);
      if (!field) throw new SeedError(`${f.file}: ${describe.name} has no field ${column}`);
      return field;
    });
    for (const [reason, cols] of skipped) warnings.push(`${f.file}: left out ${cols.join(', ')}: ${reason}`);
    const compound = columns.flatMap((c) => (c && COMPOUND.has(c.type) ? [c.name] : []));
    if (compound.length) warnings.push(`${f.file}: ${compound.join(', ')}: address and location values are not held; a query that reads one stops with a Gap`);
    const idColumn = columns.findIndex((c) => c?.name.toLowerCase() === 'id');
    rows.forEach((row, i) => {
      const where = `${f.file} row ${i + 2}`;
      if (row.length === 1 && row[0] === '' && header.length > 1) return;
      if (row.length !== header.length) throw new SeedError(`${where}: ${row.length} values for ${header.length} columns`);
      const given = idColumn >= 0 && row[idColumn] ? toId18(row[idColumn]!, describe, where) : undefined;
      const id = given ?? newId(describe, counters, where);
      if (seen.has(id)) throw new SeedError(`${where}: Id ${id} is in the seed twice`);
      seen.add(id);
      const fields: SeedRecord['fields'] = [];
      columns.forEach((field, c) => {
        if (!field || field.name.toLowerCase() === 'id') return;
        fields.push({ name: field.name, value: toValue(row[c]!, field, `${where}, ${field.name}`) });
      });
      for (const field of describe.fields) {
        if (field.type === 'boolean' && !fields.some((x) => x.name === field.name)) fields.push({ name: field.name, value: boolean(field.defaultValue === true) });
      }
      if (describe.name === 'RecordType') refuseSecondRecordType(fields, sobject, seen, where);
      records.push({ sobject: describe.name, id, ...(given === undefined && { madeId: true as const }), fields: [{ name: 'Id', value: string(id) }, ...fields] });
    });
  }
  return { records, warnings };
}

function refuseSecondRecordType(fields: SeedRecord['fields'], sobject: (name: string) => SObjectDescribe | undefined, seen: Set<string>, where: string): void {
  const [object, developerName] = ['SobjectType', 'DeveloperName'].map((name) => {
    const value = fields.find((f) => f.name === name)?.value;
    return value?.t === 'String' ? value.v : undefined;
  });
  if (!object || !developerName) return;
  const key = `${sobject(object)?.name ?? object}.${developerName}`.toLowerCase();
  if (seen.has(key)) throw new SeedError(`${where}: the record type ${object}.${developerName} is in the seed twice`);
  seen.add(key);
}

export const ZIPPED_FOLDER = '<zipped folder>';
export const MISSING_CONTENT = '<missing content>';

function unreadContent(field: FieldDescribe, resource: string, why: string): Value {
  const refuse = (): never => {
    if (why === MISSING_CONTENT) throw new NotImplementedError(`the Body of the static resource ${resource}, whose content the project does not have`, undefined, 'project-data');
    throw new NotImplementedError(`the Body of the static resource ${resource}, a folder a deploy zips`);
  };
  if (field.type === 'base64') return unreadBlob(refuse);
  return unreadScalar('Integer', refuse);
}

const TRUE = boolean(true);
const FALSE = boolean(false);

export function readSetupRecords(sets: { sobject: string; rows: Record<string, string | number | boolean | null>[] }[], sobject: (name: string) => SObjectDescribe | undefined): Seed {
  const records: SeedRecord[] = [];
  const unread = new Map<string, Set<string>>();
  for (const set of sets) {
    const describe = sobject(set.sobject);
    if (!describe) throw new SeedError(`the setup records have rows of ${set.sobject} but the schema has no describe`);
    for (const row of set.rows) {
      const where = `${describe.name} record ${String(row.Id)}`;
      const fields: SeedRecord['fields'] = [];
      const held = new Set<string>();
      for (const [name, raw] of Object.entries(row)) {
        const field = findField(describe, name);
        if (!field || field.name.toLowerCase() === 'id') continue;
        if (raw === ZIPPED_FOLDER || raw === MISSING_CONTENT) {
          held.add(field.name);
          fields.push({ name: field.name, value: unreadContent(field, String(row.Name), raw) });
          continue;
        }
        held.add(field.name);
        const read = setupValue(raw, field, `${where}, ${field.name}`);
        if (read === UNHELD) {
          const names = unread.get(describe.name) ?? new Set<string>();
          unread.set(describe.name, names.add(field.name));
        }
        fields.push({ name: field.name, value: read });
      }
      if (describe.name === 'Holiday' && row.IsRecurrence === true && row.IsAllDay === false) {
        const start = fields.find((f) => f.name === 'RecurrenceStartDate');
        const days = temporalOf(start?.value ?? null)?.key;
        if (days !== undefined) start!.value = dateValue(startWithTime(days, Number(row.StartTimeInMinutes)));
      }
      const id = toId18(String(row.Id), describe, where, false);
      for (const field of describe.fields) {
        if (field.type === 'boolean' && !held.has(field.name)) fields.push({ name: field.name, value: field.defaultValue === true ? TRUE : FALSE });
      }
      const closes = describe.name === 'Holiday' && row[HOLIDAY_HOURS] ? { closes: JSON.parse(String(row[HOLIDAY_HOURS])) as string[] } : {};
      records.push({ sobject: describe.name, id, ...closes, fields: [{ name: 'Id', value: string(id) }, ...fields] });
    }
  }
  const warnings = [...unread].map(([object, names]) => `${object} records: ${[...names].join(', ')} hold values that are not read; a query that reads one stops with a Gap`);
  return { records, warnings };
}

function setupValue(raw: string | number | boolean | null, field: FieldDescribe, where: string): Value {
  if (field.type === 'boolean' && typeof raw === 'boolean') return raw ? TRUE : FALSE;
  if (raw === null || raw === '') return toValue('', field, where);
  if (field.type === 'time') {
    const m = typeof raw === 'string' ? /^(\d\d):(\d\d):(\d\d)(?:\.(\d{1,3}))?Z?$/.exec(raw) : null;
    return m ? timeValue(((Number(m[1]) * 60 + Number(m[2])) * 60 + Number(m[3])) * 1000 + Number((m[4] ?? '0').padEnd(3, '0'))) : UNHELD;
  }
  if (field.type === 'datetime') {
    const ms = typeof raw === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d{1,3})?(Z|[+-]\d{4})$/.test(raw) ? Date.parse(raw.replace(/([+-]\d\d)(\d\d)$/, '$1:$2')) : NaN;
    return Number.isNaN(ms) ? UNHELD : datetimeValue(ms);
  }
  if (field.type === 'base64' && String(raw).startsWith('/services/')) return UNHELD;
  return toValue(String(raw), field, where);
}

function toValue(text: string, field: FieldDescribe, where: string): Value {
  if (text === '') return field.type === 'boolean' ? boolean(false) : null;
  const bad = (what: string): never => {
    throw new SeedError(`${where}: '${text}' is not ${what}`);
  };
  switch (field.type) {
    case 'address':
    case 'location':
      return UNHELD;
    case 'base64':
      return BASE64.test(text) && text.length % 4 === 0 ? blobValue(Buffer.from(text, 'base64')) : bad('base64');
    case 'boolean': {
      const t = text.toLowerCase();
      return t === 'true' || t === '1' ? boolean(true) : t === 'false' || t === '0' ? boolean(false) : bad('true or false');
    }
    case 'int':
      return /^-?\d+$/.test(text) && Math.abs(Number(text)) <= 2147483647 ? integer(Number(text)) : bad('an Integer');
    case 'id':
    case 'reference':
      return /^[0-9A-Za-z]{15}([0-9A-Za-z]{3})?$/.test(text) ? string(text.length === 15 ? text + idSuffix(text) : text) : bad('an Id');
    case 'date': {
      const days = parseIsoDate(text);
      return days === undefined ? bad('a date (2026-01-31)') : dateValue(days);
    }
    case 'datetime': {
      const ms = parseIsoDatetime(text) ?? parseIsoDatetime(`${text}T00:00:00Z`);
      return ms === undefined ? bad('a date and time (2026-01-31T10:00:00Z)') : datetimeValue(Math.floor(ms / 1000) * 1000);
    }
    case 'time': {
      const ms = parseIsoTime(text);
      return ms === undefined ? bad('a time (10:00:00)') : timeValue(ms);
    }
    default:
      if (DECIMAL_FIELD_TYPES.has(field.type)) {
        try {
          return decimal(Decimal.parse(text));
        } catch {
          return bad('a number');
        }
      }
      return string(text);
  }
}

function toId18(text: string, d: SObjectDescribe, where: string, checkPrefix = true): string {
  const id = text.length === 15 ? text + idSuffix(text) : text;
  if (!isId18(id)) throw new SeedError(`${where}: '${text}' is not an Id`);
  if (checkPrefix && d.keyPrefix && id.slice(0, 3) !== d.keyPrefix) throw new SeedError(`${where}: Id ${id} is not a ${d.name} Id (prefix ${d.keyPrefix})`);
  return id;
}

const BASE62 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';

function newId(d: SObjectDescribe, counters: Map<string, number>, where: string): string {
  if (!d.keyPrefix) throw new SeedError(`${where}: ${d.name} has no key prefix in the schema; give the row an Id`);
  const n = (counters.get(d.keyPrefix) ?? 0) + 1;
  counters.set(d.keyPrefix, n);
  let digits = '';
  for (let k = n; k > 0; k = Math.floor(k / 62)) digits = BASE62[k % 62] + digits;
  const id15 = `${d.keyPrefix}${SEED_ID_RANGE}${digits.padStart(9, '0')}`;
  return id15 + idSuffix(id15);
}

export function parseCsv(text: string, file = 'CSV'): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let value = '';
  let quoted = false;
  let i = text.charCodeAt(0) === 0xfeff ? 1 : 0;
  for (; i < text.length; i++) {
    const c = text[i]!;
    if (quoted) {
      if (c !== '"') value += c;
      else if (text[i + 1] === '"') (value += '"'), i++;
      else quoted = false;
    } else if (c === '"' && value === '') quoted = true;
    else if (c === ',') row.push(value), (value = '');
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(value), rows.push(row), (row = []), (value = '');
    } else value += c;
  }
  if (quoted) throw new SeedError(`${file}: a quoted value is not closed`);
  if (value !== '' || row.length) row.push(value), rows.push(row);
  return rows;
}
