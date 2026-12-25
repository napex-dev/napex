// WHERE and HAVING: whether a value meets a comparison, and whether a record meets the whole condition (cases soql/003, 018, 023, 215).

import { NotImplementedError, type QueryCondition, type QueryOp, type SObjectDescribe, type Value } from '@napex/apex-model';
import type { Asking } from '../querier.ts';
import type { StoredRecord } from '../../records/index.ts';
import { compare, idBound, idOrderKey } from '../ordering/order.ts';
import { lastNDays, periodLiteral } from './date-literals.ts';
import { idMatch, isIdCompare, isIdField } from './ids.ts';
import { labelOf } from './label.ts';
import { fieldAt, isIdPath, valueAt } from './paths.ts';

const ORDERINGS = new Set(['<', '>', '<=', '>=']);

export function holds(at: Asking, d: SObjectDescribe, c: Extract<QueryCondition, { kind: 'compare' }>, v: Value): boolean {
  if (!c.fn && isIdCompare(c) && isIdField(fieldAt(at, d, c.path))) return idMatch(c, v);
  const bound = c.value;
  const ordersIds = ORDERINGS.has(c.op) && (!c.fn || c.fn === 'min' || c.fn === 'max') && isIdPath(at, d, c.path);
  if (ordersIds && !Array.isArray(bound) && bound?.t !== 'LastNDays' && bound?.t !== 'Period') return test(at, { ...c, value: idBound(bound) }, idOrderKey(v));
  return test(at, c, v);
}

function test(at: Asking, c: Extract<QueryCondition, { kind: 'compare' }>, v: Value): boolean {
  if (!Array.isArray(c.value) && c.value?.t === 'LastNDays') return lastNDays(at, c.value, c.op, v);
  if (!Array.isArray(c.value) && c.value?.t === 'Period') return periodLiteral(at, c.value, c.op, v);
  const list = Array.isArray(c.value) ? c.value : [c.value];
  switch (c.op) {
    case '=':
      return equal(v, c.value as Value);
    case '!=':
      return !equal(v, c.value as Value);
    case 'in':
      return list.some((x) => equal(v, x));
    case 'not in':
      return !list.some((x) => equal(v, x));
    case 'like':
      return v?.t === 'String' && (c.value as Value)?.t === 'String' && like(v.v, ((c.value as Value) as { v: string }).v);
    case '<':
    case '>':
    case '<=':
    case '>=': {
      const n = compare(v, c.value as Value);
      if (n === undefined) return v === null && (c.op === '<' || c.op === '<=') && (c.value as Value)?.t === 'String';
      return c.op === '<' ? n < 0 : c.op === '>' ? n > 0 : c.op === '<=' ? n <= 0 : n >= 0;
    }
    default:
      throw new NotImplementedError(`the SOQL operator ${c.op.toUpperCase()}`, at.loc);
  }
}

const OPPOSITE: Partial<Record<QueryOp, QueryOp>> = { '<': '>=', '>=': '<', '>': '<=', '<=': '>' };

function negationOf(c: QueryCondition): QueryCondition | null {
  if (c.kind === 'not') return c.item;
  if (c.kind !== 'compare') return { kind: c.kind === 'and' ? 'or' : 'and', items: c.items.map((item) => ({ kind: 'not', item })) };
  const op = OPPOSITE[c.op];
  return op ? { ...c, op } : null;
}

function equal(a: Value, b: Value): boolean {
  const blank = (v: Value) => v === null || (v.t === 'String' && v.v === '');
  if (blank(a) || blank(b)) return blank(a) && blank(b);
  if (a === null || b === null) return a === b;
  return compare(a, b) === 0;
}

function like(text: string, pattern: string): boolean {
  const re = pattern.replace(/\\([%_\\])|([%_])|([.*+?^${}()|[\]\\])/g, (_, esc: string, wild: string, meta: string) =>
    esc ? `\\${esc}` : wild ? (wild === '%' ? '.*' : '.') : `\\${meta}`,
  );
  return new RegExp(`^${re}$`, 'is').test(text);
}

export function matches(at: Asking, d: SObjectDescribe, r: StoredRecord, c: QueryCondition, allRows: boolean | undefined): boolean {
  if (c.kind === 'not') {
    const negation = negationOf(c.item);
    return negation ? matches(at, d, r, negation, allRows) : !matches(at, d, r, c.item, allRows);
  }
  if (c.kind !== 'compare') return c.kind === 'and' ? c.items.every((x) => matches(at, d, r, x, allRows)) : c.items.some((x) => matches(at, d, r, x, allRows));
  const raw = valueAt(at, d, r, c.path, allRows);
  const v = c.toLabel ? labelOf(fieldAt(at, d, c.path), raw) : raw;
  return holds(at, d, c, v);
}
