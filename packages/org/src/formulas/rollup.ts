// Roll-up summary fields (docs/explanation/design/data.md): which child rows a roll-up reads, which pass its filters, and what their values fold to.

import {
  Decimal,
  MS_PER_DAY,
  NotImplementedError,
  dateValue,
  datetimeValue,
  decimal,
  findField,
  integer,
  temporalOf,
  type FieldDescribe,
  type Value,
} from '@napex/apex-model';
import { atMark, type StoredRecord } from '../records/index.ts';
import { setScale } from '@napex/apex-values';
import type { FormulaHost } from './formula-host.ts';

const BY_LOOKUP = new WeakMap<readonly StoredRecord[], Map<string, Map<string, StoredRecord[]>>>();

function rowsNaming(rows: readonly StoredRecord[], lookup: FieldDescribe, id: string): readonly StoredRecord[] {
  const key = lookup.name.toLowerCase();
  let byField = BY_LOOKUP.get(rows);
  if (!byField) BY_LOOKUP.set(rows, (byField = new Map()));
  let groups = byField.get(key);
  if (!groups) {
    byField.set(key, (groups = new Map()));
    for (const r of rows) {
      const fk = r.fields.get(key)?.value;
      if (fk?.t !== 'String') continue;
      const group = groups.get(fk.v);
      if (group) group.push(r);
      else groups.set(fk.v, [r]);
    }
  }
  return groups.get(id) ?? [];
}

export function emptyRollupValue(f: FieldDescribe): Value {
  const op = f.rollup!.op;
  return op === 'count' || op === 'sum' ? fromDecimal(f, Decimal.fromInt(0)) : null;
}

export function rollupPlan(host: FormulaHost, f: FieldDescribe) {
  const rollup = f.rollup!;
  const child = host.run.host.sobject(rollup.child);
  const lookup = child ? findField(child, rollup.field) : undefined;
  const summarized = rollup.summarized && child ? findField(child, rollup.summarized) : undefined;
  if (!child || !lookup || (rollup.summarized && !summarized)) throw new NotImplementedError(`the roll-up ${f.name}: the schema does not list ${rollup.child}.${rollup.summarized ?? rollup.field}`, host.loc, 'project-data');
  const filters = (rollup.filters ?? []).map((flt) => {
    const field = findField(child, flt.field);
    if (!field) throw new NotImplementedError(`the roll-up ${f.name}: the schema does not list ${rollup.child}.${flt.field}`, host.loc, 'project-data');
    if (flt.valueField) throw new NotImplementedError(`the roll-up ${f.name}: a filter against the field ${flt.valueField}`, host.loc);
    return { field, operation: flt.operation, value: flt.value };
  });
  return { child, lookup, summarized, filters };
}

export function childRows(host: FormulaHost, parentId: string, { child, lookup }: ReturnType<typeof rollupPlan>): readonly StoredRecord[] {
  const store = host.run.store;
  const held = host.run.saves.heldRollups?.get(parentId);
  return rowsNaming(held ? atMark(store, held, () => store.records.rowsOf(child)) : store.records.rowsOf(child), lookup, parentId);
}

export function foldRollup(host: FormulaHost, f: FieldDescribe, read: readonly Value[]): Value {
  const op = f.rollup!.op;
  const values = read.filter((v): v is Exclude<Value, null> => v !== null);
  if (!values.length) return op === 'sum' ? fromDecimal(f, Decimal.fromInt(0)) : null;
  if (op === 'sum') {
    let sum = Decimal.fromInt(0);
    for (const v of values) {
      const [a, b, scale] = Decimal.align(sum, decimalOf(host, f, v));
      sum = new Decimal(a + b, scale);
    }
    return fromDecimal(f, sum);
  }
  let best = values[0]!;
  for (const v of values) {
    const c = order(host, f, v, best);
    if (op === 'min' ? c < 0 : c > 0) best = v;
  }
  return fromBest(host, f, best);
}

export const countRollup = (f: FieldDescribe, count: number): Value => fromDecimal(f, Decimal.fromInt(count));

function decimalOf(host: FormulaHost, f: FieldDescribe, v: Exclude<Value, null>): Decimal {
  switch (v.t) {
    case 'Decimal':
      return v.v;
    case 'Integer':
    case 'Long':
      return Decimal.fromInt(v.v);
    case 'Double':
      return Decimal.fromDouble(v.v);
  }
  throw new NotImplementedError(`the roll-up ${f.name} over a ${v.t}`, host.loc);
}

function order(host: FormulaHost, f: FieldDescribe, a: Exclude<Value, null>, b: Exclude<Value, null>): number {
  const ta = temporalOf(a);
  const tb = temporalOf(b);
  if (ta && tb) return ta.key < tb.key ? -1 : ta.key > tb.key ? 1 : 0;
  const [x, y] = Decimal.align(decimalOf(host, f, a), decimalOf(host, f, b));
  return x < y ? -1 : x > y ? 1 : 0;
}

function fromDecimal(f: FieldDescribe, d: Decimal): Value {
  if (f.type === 'int') return integer(Number(d.unscaled / 10n ** BigInt(d.scale)));
  return decimal(f.scale === undefined ? d : setScale(d, f.scale, 'HALF_UP'));
}

function fromBest(host: FormulaHost, f: FieldDescribe, v: Exclude<Value, null>): Value {
  const t = temporalOf(v);
  if (t?.kind === 'Date') return dateValue(t.key);
  if (t?.kind === 'Datetime') return datetimeValue(t.key);
  return fromDecimal(f, decimalOf(host, f, v));
}

const LISTED: ReadonlySet<string> = new Set(['equals', 'notEqual', 'contains', 'notContain', 'startsWith']);
const NOT_EQUAL_TAKES_NULL: ReadonlySet<string> = new Set(['string', 'picklist']);
const NOT_EQUAL_LEAVES_NULL: ReadonlySet<string> = new Set(['double', 'date']);
const TEXT_TESTED: Record<string, ReadonlySet<string>> = {
  contains: new Set(['string', 'picklist']),
  notContain: new Set(['string']),
  startsWith: new Set(['string', 'picklist']),
};

function wantedOf(host: FormulaHost, rollup: FieldDescribe, operation: string, text: string): string[] {
  if (text === '') return [];
  const quoted = LISTED.has(operation) ? /^"([^"]*)"$/.exec(text) : null;
  if (quoted) return [quoted[1]!];
  if (text.includes('"')) throw new NotImplementedError(`the roll-up ${rollup.name}: a filter value with quotes inside a list`, host.loc);
  return text.split(',').map((t) => t.trim());
}

function textOf(host: FormulaHost, rollup: FieldDescribe, v: Value, field: FieldDescribe, operation: string, wanted: string[]): string | null {
  const gap = (what: string) => new NotImplementedError(`the roll-up ${rollup.name}: ${what}`, host.loc);
  if (!TEXT_TESTED[operation]!.has(field.type)) throw gap(`a ${operation} filter on the ${field.type} field ${field.name}`);
  if (!wanted.length) throw gap(`a ${operation} filter without a value`);
  return v?.t === 'String' ? v.v : null;
}

function nullPasses(host: FormulaHost, rollup: FieldDescribe, field: FieldDescribe): boolean {
  if (NOT_EQUAL_TAKES_NULL.has(field.type)) return true;
  if (NOT_EQUAL_LEAVES_NULL.has(field.type)) return false;
  throw new NotImplementedError(`the roll-up ${rollup.name}: a notEqual filter on an empty ${field.type} field`, host.loc);
}

export function passes(host: FormulaHost, rollup: FieldDescribe, v: Value, field: FieldDescribe, operation: string, text: string | undefined): boolean {
  const wanted = wantedOf(host, rollup, operation, text ?? '');
  switch (operation) {
    case 'equals':
      return v === null ? !wanted.length : wanted.some((w) => compareTo(host, rollup, field, v, w) === 0);
    case 'notEqual':
      if (v === null) return !!wanted.length && nullPasses(host, rollup, field);
      return !wanted.some((w) => compareTo(host, rollup, field, v, w) === 0);
    case 'contains': {
      const held = textOf(host, rollup, v, field, operation, wanted);
      return held !== null && wanted.some((w) => held.includes(w));
    }
    case 'notContain': {
      const held = textOf(host, rollup, v, field, operation, wanted);
      return held === null || wanted.some((w) => !held.includes(w));
    }
    case 'startsWith': {
      const held = textOf(host, rollup, v, field, operation, wanted);
      return held !== null && wanted.some((w) => held.startsWith(w));
    }
    case 'lessThan':
    case 'greaterThan':
    case 'lessOrEqual':
    case 'greaterOrEqual': {
      if (v === null) return false;
      if (v.t === 'String' || v.t === 'Boolean') throw new NotImplementedError(`the roll-up ${rollup.name}: a ${operation} filter on the ${field.type} field ${field.name}`, host.loc);
      const c = compareTo(host, rollup, field, v, text ?? '');
      return operation === 'lessThan' ? c < 0 : operation === 'greaterThan' ? c > 0 : operation === 'lessOrEqual' ? c <= 0 : c >= 0;
    }
  }
  throw new NotImplementedError(`the roll-up ${rollup.name}: a filter with the operation ${operation}`, host.loc);
}

function compareTo(host: FormulaHost, rollup: FieldDescribe, field: FieldDescribe, v: Exclude<Value, null>, wanted: string): number {
  const gap = () => new NotImplementedError(`the roll-up ${rollup.name}: a filter on ${field.name} against ${wanted}`, host.loc);
  const t = temporalOf(v);
  if (t) {
    const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(wanted);
    const dayFirst = /^(\d{2})[-.](\d{2})[-.](\d{4})$/.exec(wanted);
    const us = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(wanted);
    const day = iso ? [iso[1]!, iso[2]!, iso[3]!] : dayFirst ? [dayFirst[3]!, dayFirst[2]!, dayFirst[1]!] : us ? [us[3]!, us[1]!, us[2]!] : undefined;
    if (t.kind !== 'Date' || !day) throw gap();
    const key = Date.UTC(Number(day[0]), Number(day[1]) - 1, Number(day[2])) / MS_PER_DAY;
    return t.key < key ? -1 : t.key > key ? 1 : 0;
  }
  if (v.t === 'Boolean') return v.v === (wanted.toLowerCase() === 'true') ? 0 : 1;
  if (v.t === 'String') {
    if (field.type === 'reference' && !/^[0-9A-Za-z]{15}([0-9A-Za-z]{3})?$/.test(wanted)) throw gap();
    const a = field.type === 'string' || field.type === 'picklist' ? v.v.trim() : v.v;
    return a === wanted ? 0 : 1;
  }
  if (!/^[+-]?\d*\.?\d+$/.test(wanted)) throw gap();
  const [a, b] = Decimal.align(decimalOf(host, rollup, v), Decimal.parse(wanted));
  return a < b ? -1 : a > b ? 1 : 0;
}
