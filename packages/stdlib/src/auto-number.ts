// Auto numbers: the value a stored record's AutoNumber fields get from their display formats, and why one cannot be made (cases dml/372-377, tests/Tst_AutoNumber).

import { nowMs, string, temporalOf, type FieldDescribe, type SObjectDescribe } from '@napex/plugin-api';
import { DML_ID_RANGE, lowercase, type StoredFields, type StoredRecord, type WriteOptions } from './record-store.ts';

/**
 * The time zones a date token may be read in. Recorded: not the running user's. Whether it is GMT or the org's default zone is
 * not, so a number with date tokens has a value only while both are on the same date.
 */
export interface Clock {
  now: number;
  /** The org default zone's offset from GMT at `now`, in ms. */
  orgOffset: number;
}

const TOKEN = /\{([^{}]*)\}/g;
const DATE_TOKENS = new Set(['YYYY', 'YY', 'MM', 'DD']);
const DAY = 86_400_000;

const AUTO_FIELDS = new WeakMap<SObjectDescribe, FieldDescribe[]>();

/** The formats of standard objects' auto numbers, which no describe says: each as recorded (case dml/469), with the number a new org starts from. */
const STANDARD_FORMATS: Record<string, { displayFormat: string; startingNumber: number }> = {
  'Case.CaseNumber': { displayFormat: '{00000000}', startingNumber: 1000 },
  // Case dml/502 shows the shape; where an org's numbering starts is its own.
  'DuplicateRecordSet.Name': { displayFormat: 'DRS-{0000000000}', startingNumber: 1 },
  'DuplicateRecordItem.Name': { displayFormat: 'DRI-{0000000000}', startingNumber: 1 },
};

/** An object's auto number fields, worked out once. */
export function autoNumberFields(d: SObjectDescribe): FieldDescribe[] {
  let fields = AUTO_FIELDS.get(d);
  if (!fields) AUTO_FIELDS.set(d, (fields = d.fields.filter((f) => f.autoNumber).map((f) => (f.displayFormat === undefined ? { ...f, ...STANDARD_FORMATS[`${d.name}.${f.name}`] } : f))));
  return fields;
}

const tokensOf = (format: string): string[] => [...format.matchAll(TOKEN)].map((m) => m[1]!);

const known = (token: string): boolean => /^0+$/.test(token) || DATE_TOKENS.has(token);

/** The text of number `n` in the field's format: nothing when the format is unknown or its date is (`autoNumberGap` says which). A number wider than its zeros keeps every digit. */
export function formatAutoNumber(f: FieldDescribe, n: number, clock: Clock): string | undefined {
  const format = f.displayFormat;
  if (format === undefined) return undefined;
  const tokens = tokensOf(format);
  if (!tokens.every(known)) return undefined;
  const dated = tokens.some((t) => DATE_TOKENS.has(t));
  if (dated && Math.floor(clock.now / DAY) !== Math.floor((clock.now + clock.orgOffset) / DAY)) return undefined;
  const iso = new Date(clock.now).toISOString();
  const date: Record<string, string> = { YYYY: iso.slice(0, 4), YY: iso.slice(2, 4), MM: iso.slice(5, 7), DD: iso.slice(8, 10) };
  return format.replace(TOKEN, (_, token: string) => date[token] ?? String(n).padStart(token.length, '0'));
}

/** The highest number the records hold in the field's format, whatever their dates; 0 when none does. */
function highestAutoNumber(f: FieldDescribe, records: readonly Readonly<StoredRecord>[]): number {
  const parts = f.displayFormat?.split(TOKEN) ?? [];
  // The split alternates literal text and tokens; every run of zeros holds the same number.
  if (!parts.some((p, i) => i % 2 === 1 && /^0+$/.test(p))) return 0;
  const pattern = parts.map((p, i) => (i % 2 === 0 ? p.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&') : /^0+$/.test(p) ? '(\\d+)' : `\\d{${p.length}}`));
  const shape = new RegExp(`^${pattern.join('')}$`);
  const key = lowercase(f.name);
  let highest = 0;
  for (const record of records) {
    const value = record.fields.get(key)?.value;
    const n = value?.t === 'String' ? shape.exec(value.v)?.[1] : undefined;
    if (n !== undefined) highest = Math.max(highest, Number(n));
  }
  return highest;
}

/** A live org's counting: numbers that outlive its stores, and the records a new number must not repeat. */
export interface KeptNumbers {
  /** The last number of each field, by `object.field`. */
  last: Map<string, number>;
  /** The object's records, the recycle bin too. */
  records: (d: SObjectDescribe) => readonly Readonly<StoredRecord>[];
}

/** Counts auto numbers, each field on its own, from its starting number: a store's own count, or over what a live org kept. */
export function autoNumberCounter(orgOffset?: (now: number) => number, kept?: KeptNumbers) {
  const last = kept?.last ?? new Map<string, number>();
  /** The fields whose records have been read. */
  const read = new Set<string>();
  return {
    /** Gives a new record its next numbers, whatever values it carries (`asIs` keeps a given one); a field whose text cannot be made is left without a value. */
    fill(describe: SObjectDescribe, fields: StoredFields, write?: WriteOptions): void {
      for (const f of autoNumberFields(describe)) {
        const key = lowercase(f.name);
        if (write?.asIs && fields.get(key)?.value) continue;
        const counter = `${lowercase(describe.name)}.${key}`;
        let n = (last.get(counter) ?? (f.startingNumber ?? 1) - 1) + 1;
        if (kept && !read.has(counter)) {
          read.add(counter);
          n = Math.max(n, highestAutoNumber(f, kept.records(describe)) + 1);
        }
        last.set(counter, n);
        const now = write?.now ? temporalOf(write.now)!.key : nowMs();
        const text = formatAutoNumber(f, n, { now, orgOffset: orgOffset?.(now) ?? 0 });
        if (text === undefined) fields.delete(key);
        else fields.set(key, { name: f.name, value: string(text) });
      }
    },
  };
}

/** Puts the stored record's auto numbers back in the fields about to replace its own: they keep their values through every save (case dml/377). */
export function keepAutoNumbers(stored: StoredRecord, fields: StoredFields): void {
  for (const f of autoNumberFields(stored.describe)) {
    const key = lowercase(f.name);
    const held = stored.fields.get(key);
    if (held) fields.set(key, { ...held });
    else fields.delete(key);
  }
}

/** The auto number fields a record the run stored has no value for, with each one's Gap. A seed record's blanks are its own. */
export function unmadeFields(d: SObjectDescribe, id: string, fields: ReadonlyMap<string, unknown>): Map<string, string> | undefined {
  const fieldsOfRun = autoNumberFields(d);
  if (!fieldsOfRun.length || id.slice(3, 6) !== DML_ID_RANGE) return undefined;
  const missing = fieldsOfRun.filter((f) => !fields.has(f.name.toLowerCase()));
  return missing.length ? new Map(missing.map((f) => [f.name.toLowerCase(), autoNumberGap(d.name, f)])) : undefined;
}

/** The Gap a stored record without a value for the field stands for. */
export function autoNumberGap(object: string, f: FieldDescribe): string {
  const what = `the auto number ${object}.${f.name}`;
  if (f.displayFormat === undefined) return `${what}, whose display format is not known`;
  if (!tokensOf(f.displayFormat).every(known)) return `${what}, whose display format is ${f.displayFormat}`;
  return `${what}: its date tokens while GMT and the org's time zone are on different dates`;
}
