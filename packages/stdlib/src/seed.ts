// Seed data (docs/explanation/design/data.md): records a user exports from an org as CSV, one
// file per SObject, that a run sees as the org's existing data. Anonymous
// Apex sees them; a test method sees them only with @IsTest(SeeAllData=true).

import {
  blobValue,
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
  timeValue,
  type FieldDescribe,
  type SeedRecord,
  type SObjectDescribe,
  type Value,
} from '@napex/plugin-api';
import { parseIsoDate, parseIsoDatetime, parseIsoTime } from './dates.ts';
import { SEED_ID_RANGE } from './record-store.ts';

/** A CSV file of one SObject's records: the header row names fields. */
export interface SeedFile {
  /** The SObject's API name, e.g. "Account" (the file's name without .csv). */
  sobject: string;
  /** Where the file is, for messages. */
  file: string;
  text: string;
}

export interface Seed {
  records: SeedRecord[];
  /** Columns that were left out, and why: one line per file and reason. */
  warnings: string[];
}

/** A seed file the run cannot use: an unknown object or field, or a value of the wrong type. */
export class SeedError extends Error {}

/** Field types without a value type yet: their columns are left out with a warning. */
const UNSUPPORTED = new Set(['address', 'location', 'base64']);
const DECIMAL = new Set(['double', 'currency', 'percent']);

/** Reads seed files into records, using the mirror's describes. Throws SeedError. */
export function readSeed(files: SeedFile[], sobject: (name: string) => SObjectDescribe | undefined): Seed {
  const records: SeedRecord[] = [];
  const warnings: string[] = [];
  const seen = new Set<string>();
  const counters = new Map<string, number>();
  for (const f of files) {
    const describe = sobject(f.sobject);
    // Export folders also hold logs (success.csv, error.csv): leave out files that name no SObject.
    if (!describe) {
      warnings.push(`${f.file}: left out: the schema has no SObject ${f.sobject}`);
      continue;
    }
    const [header, ...rows] = parseCsv(f.text, f.file);
    if (!header) continue;
    const skipped = new Map<string, string[]>();
    const skip = (reason: string, column: string) => skipped.set(reason, [...(skipped.get(reason) ?? []), column]);
    // Each column's field, or null when the column is left out.
    const named = new Set<string>();
    const columns = header.map((name): FieldDescribe | null => {
      const column = name.trim();
      if (named.has(column.toLowerCase())) throw new SeedError(`${f.file}: column ${column} is in the header twice`);
      named.add(column.toLowerCase());
      if (column.includes('.')) return (skip('relationship columns are not read; use the lookup Id column', column), null);
      const field = findField(describe, column);
      if (!field) throw new SeedError(`${f.file}: ${describe.name} has no field ${column}`);
      if (UNSUPPORTED.has(field.type)) return (skip(`${field.type} fields are not supported yet`, column), null);
      return field;
    });
    for (const [reason, cols] of skipped) warnings.push(`${f.file}: left out ${cols.join(', ')}: ${reason}`);
    const idColumn = columns.findIndex((c) => c?.name.toLowerCase() === 'id');
    rows.forEach((row, i) => {
      const where = `${f.file} row ${i + 2}`;
      if (row.length === 1 && row[0] === '' && header.length > 1) return; // a blank line
      if (row.length !== header.length) throw new SeedError(`${where}: ${row.length} values for ${header.length} columns`);
      const id = idColumn >= 0 && row[idColumn] ? toId18(row[idColumn]!, describe, where) : newId(describe, counters, where);
      if (seen.has(id)) throw new SeedError(`${where}: Id ${id} is in the seed twice`);
      seen.add(id);
      const fields: SeedRecord['fields'] = [];
      columns.forEach((field, c) => {
        if (!field || field.name.toLowerCase() === 'id') return;
        fields.push({ name: field.name, value: toValue(row[c]!, field, `${where}, ${field.name}`) });
      });
      // A checkbox always has a value in the org.
      for (const field of describe.fields) {
        if (field.type === 'boolean' && !fields.some((x) => x.name === field.name)) fields.push({ name: field.name, value: boolean(field.defaultValue === true) });
      }
      records.push({ sobject: describe.name, id, fields: [{ name: 'Id', value: string(id) }, ...fields] });
    });
  }
  return { records, warnings };
}

const TRUE = boolean(true);
const FALSE = boolean(false);

/**
 * Records of setup objects as the mirror holds them (docs/explanation/design/project.md): field API
 * name to the REST API's JSON value. Columns of a type without a value type
 * yet (addresses, base64) are left out, as in seed files.
 */
export function readSetupRecords(sets: { sobject: string; rows: Record<string, string | number | boolean | null>[] }[], sobject: (name: string) => SObjectDescribe | undefined): SeedRecord[] {
  const records: SeedRecord[] = [];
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
        // A time column (BusinessHours): "HH:MM:SS.mmmZ", as the REST API writes it.
        if (field.type === 'time') {
          const m = typeof raw === 'string' ? /^(\d\d):(\d\d):(\d\d)(?:\.(\d{1,3}))?Z?$/.exec(raw) : null;
          if (m) {
            held.add(field.name);
            fields.push({ name: field.name, value: timeValue(((Number(m[1]) * 60 + Number(m[2])) * 60 + Number(m[3])) * 1000 + Number((m[4] ?? '0').padEnd(3, '0'))) });
          }
          continue;
        }
        // A datetime column of a setup row: "YYYY-MM-DDTHH:MM:SS.mmmZ", or with the offset `+0000` as the REST API writes it.
        if (field.type === 'datetime') {
          const ms = typeof raw === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d{1,3})?(Z|[+-]\d{4})$/.test(raw) ? Date.parse(raw.replace(/([+-]\d\d)(\d\d)$/, '$1:$2')) : NaN;
          if (!Number.isNaN(ms)) {
            held.add(field.name);
            fields.push({ name: field.name, value: datetimeValue(ms) });
          }
          continue;
        }
        // A static resource's Body, in base64. The REST API writes a URL there instead, which is left out.
        if (field.type === 'base64' && describe.name === 'StaticResource' && typeof raw === 'string' && !raw.startsWith('/')) {
          held.add(field.name);
          fields.push({ name: field.name, value: blobValue(Buffer.from(raw, 'base64')) });
          continue;
        }
        if (UNSUPPORTED.has(field.type)) continue;
        held.add(field.name);
        // A mirror holds hundreds of thousands of checkbox values: they share two.
        const value = field.type === 'boolean' && typeof raw === 'boolean' ? (raw ? TRUE : FALSE) : toValue(raw === null ? '' : String(raw), field, `${where}, ${field.name}`);
        fields.push({ name: field.name, value });
      }
      // The org's own rows: some carry an Id without the object's prefix (PermissionSetGroupComponent: 000…).
      const id = toId18(String(row.Id), describe, where, false);
      for (const field of describe.fields) {
        if (field.type === 'boolean' && !held.has(field.name)) fields.push({ name: field.name, value: field.defaultValue === true ? TRUE : FALSE });
      }
      records.push({ sobject: describe.name, id, fields: [{ name: 'Id', value: string(id) }, ...fields] });
    }
  }
  return records;
}

function toValue(text: string, field: FieldDescribe, where: string): Value {
  if (text === '') return field.type === 'boolean' ? boolean(false) : null;
  const bad = (what: string): never => {
    throw new SeedError(`${where}: '${text}' is not ${what}`);
  };
  switch (field.type) {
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
      // A date alone is its midnight in GMT; the org keeps no milliseconds.
      const ms = parseIsoDatetime(text) ?? parseIsoDatetime(`${text}T00:00:00Z`);
      return ms === undefined ? bad('a date and time (2026-01-31T10:00:00Z)') : datetimeValue(Math.floor(ms / 1000) * 1000);
    }
    case 'time': {
      const ms = parseIsoTime(text);
      return ms === undefined ? bad('a time (10:00:00)') : timeValue(ms);
    }
    default:
      if (DECIMAL.has(field.type)) {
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

/** An Id for a seeded row without one: key prefix, `5B1` (seeded; DML uses 5B0), a counter. */
function newId(d: SObjectDescribe, counters: Map<string, number>, where: string): string {
  if (!d.keyPrefix) throw new SeedError(`${where}: ${d.name} has no key prefix in the schema; give the row an Id`);
  const n = (counters.get(d.keyPrefix) ?? 0) + 1;
  counters.set(d.keyPrefix, n);
  let digits = '';
  for (let k = n; k > 0; k = Math.floor(k / 62)) digits = BASE62[k % 62] + digits;
  const id15 = `${d.keyPrefix}${SEED_ID_RANGE}${digits.padStart(9, '0')}`;
  return id15 + idSuffix(id15);
}

/** RFC 4180 CSV: quoted values may hold commas, quotes ("") and line breaks. */
export function parseCsv(text: string, file = 'CSV'): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let value = '';
  let quoted = false;
  let i = text.charCodeAt(0) === 0xfeff ? 1 : 0; // a byte order mark, as Excel writes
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
