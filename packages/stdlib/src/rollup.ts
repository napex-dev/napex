// Roll-up summary fields (docs/explanation/design/data.md): a roll-up has no stored value; SOQL computes it from the child rows when it reads one.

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
  type NativeContext,
  type Value,
} from '@napex/plugin-api';
import { atMark, orgStore, type StoredRecord } from './org-store.ts';
import { setScale } from './decimal-rounding.ts';

/** A field of a child row as SOQL reads it; formula fields are computed. */
export type ReadField = (child: StoredRecord, f: FieldDescribe) => Value;

const BY_LOOKUP = new WeakMap<readonly StoredRecord[], Map<string, Map<string, StoredRecord[]>>>();

/** The rows whose lookup holds the Id, in order. The store gives the same list until a row of the object changes, so the grouping is kept with it. */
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

/**
 * The roll-up's value for the parent with this Id: the non-deleted child rows whose lookup holds it and that pass
 * the filters, folded. COUNT and SUM of no rows are 0, MIN and MAX null (case soql/120); a row without a value in
 * the summarized field is skipped (case soql/121).
 */
/** A roll-up over no child rows: COUNT and SUM are 0, MIN and MAX null (cases soql/120, sobjects/111). */
export function emptyRollupValue(f: FieldDescribe): Value {
  const op = f.rollup!.op;
  return op === 'count' || op === 'sum' ? fromDecimal(f, Decimal.fromInt(0)) : null;
}

export function rollupValue(ctx: NativeContext, parentId: string, f: FieldDescribe, read: ReadField): Value {
  const rollup = f.rollup!;
  const first = ctx.sobject(rollup.child);
  const lookup = first ? findField(first, rollup.field) : undefined;
  const summarized = rollup.summarized && first ? findField(first, rollup.summarized) : undefined;
  if (!first || !lookup || (rollup.summarized && !summarized)) throw new NotImplementedError(`the roll-up ${f.name}: the schema does not list ${rollup.child}.${rollup.summarized ?? rollup.field}`, ctx.loc);
  const tests = (rollup.filters ?? []).map((flt) => {
    const field = findField(first, flt.field);
    if (!field) throw new NotImplementedError(`the roll-up ${f.name}: the schema does not list ${rollup.child}.${flt.field}`, ctx.loc);
    if (flt.valueField) throw new NotImplementedError(`the roll-up ${f.name}: a filter against the field ${flt.valueField}`, ctx.loc);
    return { field, operation: flt.operation, value: flt.value };
  });

  const rows: StoredRecord[] = [];
  const store = orgStore(ctx);
  // A parent whose save was refused keeps the roll-up values it had (case dml/151).
  const held = store.heldRollups?.get(parentId);
  for (const c of rowsNaming(held ? atMark(store, held, () => store.records.rowsOf(first)) : store.records.rowsOf(first), lookup, parentId)) {
    if (tests.every((t) => passes(ctx, f, read(c, t.field), t.field, t.operation, t.value))) rows.push(c);
  }
  if (rollup.op === 'count') return fromDecimal(f, Decimal.fromInt(rows.length));
  const values = rows.map((c) => read(c, summarized!)).filter((v): v is Exclude<Value, null> => v !== null);
  if (!values.length) return rollup.op === 'sum' ? fromDecimal(f, Decimal.fromInt(0)) : null;
  if (rollup.op === 'sum') {
    let sum = Decimal.fromInt(0);
    for (const v of values) {
      const [a, b, scale] = Decimal.align(sum, decimalOf(ctx, f, v));
      sum = new Decimal(a + b, scale);
    }
    return fromDecimal(f, sum);
  }
  let best = values[0]!;
  for (const v of values) {
    const c = order(ctx, f, v, best);
    if (rollup.op === 'min' ? c < 0 : c > 0) best = v;
  }
  return fromBest(ctx, f, best);
}

function decimalOf(ctx: NativeContext, f: FieldDescribe, v: Exclude<Value, null>): Decimal {
  switch (v.t) {
    case 'Decimal':
      return v.v;
    case 'Integer':
    case 'Long':
      return Decimal.fromInt(v.v);
    case 'Double':
      return Decimal.fromDouble(v.v);
  }
  throw new NotImplementedError(`the roll-up ${f.name} over a ${v.t}`, ctx.loc);
}

/** The key a value is ordered by: the number or the instant. */
function order(ctx: NativeContext, f: FieldDescribe, a: Exclude<Value, null>, b: Exclude<Value, null>): number {
  const ta = temporalOf(a);
  const tb = temporalOf(b);
  if (ta && tb) return ta.key < tb.key ? -1 : ta.key > tb.key ? 1 : 0;
  const [x, y] = Decimal.align(decimalOf(ctx, f, a), decimalOf(ctx, f, b));
  return x < y ? -1 : x > y ? 1 : 0;
}

/** A number as the roll-up field holds it: rounded to its scale. */
function fromDecimal(f: FieldDescribe, d: Decimal): Value {
  if (f.type === 'int') return integer(Number(d.unscaled / 10n ** BigInt(d.scale)));
  return decimal(f.scale === undefined ? d : setScale(d, f.scale, 'HALF_UP'));
}

function fromBest(ctx: NativeContext, f: FieldDescribe, v: Exclude<Value, null>): Value {
  const t = temporalOf(v);
  if (t?.kind === 'Date') return dateValue(t.key);
  if (t?.kind === 'Datetime') return datetimeValue(t.key);
  return fromDecimal(f, decimalOf(ctx, f, v));
}

/**
 * Whether a child's value passes one filter item. A value with commas is a list: `equals` is any of them,
 * `notEqual` none of them (read from a project's filters; no case pins it). No value is a blank one: `equals` takes
 * blanks, `notEqual` anything that is not. Text `equals` is exact once the value's edge spaces are cut, and not
 * case-insensitive (case soql/124: `open` and `OPEN` fail, ` Open` passes); the other text operations are read
 * as SOQL's, which no case pins yet. A blank value fails every item but the negated ones.
 */
function passes(ctx: NativeContext, rollup: FieldDescribe, v: Value, field: FieldDescribe, operation: string, text: string | undefined): boolean {
  const wanted = text === undefined || text === '' ? [] : text.split(',').map((t) => t.trim());
  switch (operation) {
    case 'equals':
      return v === null ? !wanted.length : wanted.some((w) => compareTo(ctx, rollup, field, v, w) === 0);
    case 'notEqual':
      return v === null ? !!wanted.length : !wanted.some((w) => compareTo(ctx, rollup, field, v, w) === 0);
    case 'contains':
    case 'notContain': {
      const has = v !== null && v.t === 'String' && v.v.toLowerCase().includes((text ?? '').toLowerCase());
      return operation === 'contains' ? has : !has;
    }
    case 'startsWith':
      return v?.t === 'String' && v.v.toLowerCase().startsWith((text ?? '').toLowerCase());
    case 'lessThan':
    case 'greaterThan':
    case 'lessOrEqual':
    case 'greaterOrEqual': {
      if (v === null) return false;
      const c = compareTo(ctx, rollup, field, v, text ?? '');
      return operation === 'lessThan' ? c < 0 : operation === 'greaterThan' ? c > 0 : operation === 'lessOrEqual' ? c <= 0 : c >= 0;
    }
  }
  throw new NotImplementedError(`the roll-up ${rollup.name}: a filter with the operation ${operation}`, ctx.loc);
}

/** The value against the filter's text, read as the field's type reads it. */
function compareTo(ctx: NativeContext, rollup: FieldDescribe, field: FieldDescribe, v: Exclude<Value, null>, wanted: string): number {
  const gap = () => new NotImplementedError(`the roll-up ${rollup.name}: a filter on ${field.name} against ${wanted}`, ctx.loc);
  const t = temporalOf(v);
  if (t) {
    // The org writes a date as its user's locale does (31-12-2021 in da_DK, 12/31/2021 in en_US); ISO is read too.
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
    // A record type filter names the record type, which the store does not map to its Id.
    if (field.type === 'reference' && !/^[0-9A-Za-z]{15}([0-9A-Za-z]{3})?$/.test(wanted)) throw gap();
    // Text compares exactly and by the value's spaces cut; its order is by code unit.
    const a = field.type === 'string' || field.type === 'picklist' ? v.v.trim() : v.v;
    return a < wanted ? -1 : a > wanted ? 1 : 0;
  }
  if (!/^[+-]?\d*\.?\d+$/.test(wanted)) throw gap();
  const [a, b] = Decimal.align(decimalOf(ctx, rollup, v), Decimal.parse(wanted));
  return a < b ? -1 : a > b ? 1 : 0;
}
