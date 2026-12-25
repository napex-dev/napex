// Auto numbers: the value a stored record's AutoNumber fields get from their display formats, and why one cannot be made (cases dml/372-377, tests/Tst_AutoNumber).

import { nowMs, string, temporalOf, type FieldDescribe, type SObjectDescribe } from '@napex/apex-model';
import { lowercase } from './record-seed.ts';
import { DML_ID_RANGE, type StoredFields, type StoredRecord, type WriteOptions } from './stored-record.ts';

export interface Clock {
  now: number;
  orgOffset: number;
}

const TOKEN = /\{([^{}]*)\}/g;
const DATE_TOKENS = new Set(['YYYY', 'YY', 'MM', 'DD']);
const DAY = 86_400_000;

const AUTO_FIELDS = new WeakMap<SObjectDescribe, FieldDescribe[]>();

const STANDARD_FORMATS: Record<string, { displayFormat: string; startingNumber: number }> = {
  'Case.CaseNumber': { displayFormat: '{00000000}', startingNumber: 1000 },
  'DuplicateRecordSet.Name': { displayFormat: 'DRS-{0000000000}', startingNumber: 1 },
  'DuplicateRecordItem.Name': { displayFormat: 'DRI-{0000000000}', startingNumber: 1 },
};

export function autoNumberFields(d: SObjectDescribe): FieldDescribe[] {
  let fields = AUTO_FIELDS.get(d);
  if (!fields) AUTO_FIELDS.set(d, (fields = d.fields.filter((f) => f.autoNumber).map((f) => (f.displayFormat === undefined ? { ...f, ...STANDARD_FORMATS[`${d.name}.${f.name}`] } : f))));
  return fields;
}

const tokensOf = (format: string): string[] => [...format.matchAll(TOKEN)].map((m) => m[1]!);

const known = (token: string): boolean => /^0+$/.test(token) || DATE_TOKENS.has(token);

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

function highestAutoNumber(f: FieldDescribe, records: readonly Readonly<StoredRecord>[]): number {
  const parts = f.displayFormat?.split(TOKEN) ?? [];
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

export interface KeptNumbers {
  last: Map<string, number>;
  records: (d: SObjectDescribe) => readonly Readonly<StoredRecord>[];
}

export function autoNumberCounter(orgOffset: ((now: number) => number) | undefined, kept: KeptNumbers) {
  const { last } = kept;
  const read = new Set<string>();
  return {
    fill(describe: SObjectDescribe, fields: StoredFields, write?: WriteOptions): void {
      for (const f of autoNumberFields(describe)) {
        const key = lowercase(f.name);
        if (write?.asIs && fields.get(key)?.value) continue;
        const counter = `${lowercase(describe.name)}.${key}`;
        let n = (last.get(counter) ?? (f.startingNumber ?? 1) - 1) + 1;
        if (!read.has(counter)) {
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

export function keepAutoNumbers(stored: StoredRecord, fields: StoredFields): void {
  for (const f of autoNumberFields(stored.describe)) {
    const key = lowercase(f.name);
    const held = stored.fields.get(key);
    if (held) fields.set(key, { ...held });
    else fields.delete(key);
  }
}

export function unmadeFields(d: SObjectDescribe, id: string, fields: ReadonlyMap<string, unknown>): Map<string, string> | undefined {
  const fieldsOfRun = autoNumberFields(d);
  if (!fieldsOfRun.length || id.slice(3, 6) !== DML_ID_RANGE) return undefined;
  const missing = fieldsOfRun.filter((f) => !fields.has(f.name.toLowerCase()));
  return missing.length ? new Map(missing.map((f) => [f.name.toLowerCase(), autoNumberGap(d.name, f)])) : undefined;
}

function autoNumberGap(object: string, f: FieldDescribe): string {
  const what = `the auto number ${object}.${f.name}`;
  if (f.displayFormat === undefined) return `${what}, whose display format is not known`;
  if (!tokensOf(f.displayFormat).every(known)) return `${what}, whose display format is ${f.displayFormat}`;
  return `${what}: its date tokens while GMT and the org's time zone are on different dates`;
}
