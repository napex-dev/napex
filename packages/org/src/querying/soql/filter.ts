// WHERE and HAVING: whether a value meets a comparison, and whether a record meets the whole condition (cases soql/003, 018, 023, 215, 533-539, 540-545).

import { NotImplementedError, dateFunctionOf, findRelationship, relationshipType, type FieldDescribe, type QueryCondition, type QueryOp, type SObjectDescribe, type Value } from '@napex/apex-model';
import type { Asking } from '../querier.ts';
import type { StoredRecord } from '../../records/index.ts';
import { compare, idBound, idOrderKey } from '../ordering/order.ts';
import { lastNDays, periodLiteral } from './date-literals.ts';
import { idMatch, isIdCompare, isIdField } from './ids.ts';
import { labelOf } from './label.ts';
import { describeOf, fieldAt, isIdPath, valueAt } from './paths.ts';
import { isHiddenAsName, isPolymorphic, pointsToUsers } from './polymorphic.ts';
import { parentRow } from '../views/computed-views.ts';

const ORDERINGS = new Set(['<', '>', '<=', '>=']);

type Comparison = Extract<QueryCondition, { kind: 'compare' }>;

export function groupHolds(at: Asking, d: SObjectDescribe, c: Comparison, v: Value, negated: boolean): boolean {
  if (!negated) return holds(at, d, c, v);
  if (c.op !== 'like') return !holds(at, d, c, v);
  const patterns = patternsOf(at, c);
  return !patterns.length || (v !== null && !likeAny(v, patterns));
}

function holds(at: Asking, d: SObjectDescribe, c: Comparison, v: Value): boolean {
  if (!c.fn && isIdCompare(c) && isIdField(fieldAt(at, d, c.path))) return idMatch(c, v);
  const bound = c.value;
  const ordersIds = ORDERINGS.has(c.op) && (!c.fn || c.fn === 'min' || c.fn === 'max') && isIdPath(at, d, c.path);
  if (ordersIds && !Array.isArray(bound) && bound?.t !== 'LastNDays' && bound?.t !== 'Period') return test(at, { ...c, value: idBound(bound) }, idOrderKey(v));
  return test(at, c, v);
}

function test(at: Asking, c: Comparison, v: Value): boolean {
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
      return v === null ? patternsOf(at, c).includes(BLANK) : likeAny(v, patternsOf(at, c));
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

const BLANK = '';

function patternsOf(at: Asking, c: Comparison): string[] {
  return (Array.isArray(c.value) ? c.value : [c.value]).map((x) => {
    if (x === null) return BLANK;
    if (x.t === 'String') return x.v;
    throw new NotImplementedError('a LIKE pattern that is not text', at.loc);
  });
}

const likeAny = (v: Value, patterns: readonly string[]): boolean => v?.t === 'String' && patterns.some((p) => p !== BLANK && like(v.v, p));

function unlike(at: Asking, d: SObjectDescribe, r: StoredRecord, c: Comparison, allRows: boolean | undefined): boolean {
  const patterns = patternsOf(at, c);
  if (patterns.includes(BLANK) && lacksParent(at, d, r, c.path, allRows)) return false;
  return !likeAny(filteredValue(at, d, r, c, allRows), patterns);
}

function lacksParent(at: Asking, d: SObjectDescribe, r: StoredRecord, path: readonly string[], allRows: boolean | undefined): boolean {
  if (path.length === 1) return false;
  const lookup = findRelationship(d, path[0]!);
  const parent = lookup && parentRow(at, r, lookup, allRows);
  if (path.length === 2) return !parent;
  if (!parent || lacksParent(at, parent.describe, parent, path.slice(1), allRows)) throw new NotImplementedError('NOT LIKE a null pattern through several relationships, one of them without a parent', at.loc);
  return false;
}

const LONE_BACKSLASH = /(?<!\\)\\(?![\\%_])/g;
const UNFINISHED = /(?<!\\)(?:\\\\)*\\$/;

function like(text: string, pattern: string): boolean {
  const escaped = pattern.replace(LONE_BACKSLASH, '\\\\');
  if (UNFINISHED.test(escaped)) throw new NotImplementedError('a LIKE pattern that ends with an escape');
  const re = escaped.replace(/\\([\s\S])|([%_])|[.*+?^${}()|[\]]/g, (char, literal: string, wild: string) => (wild ? (wild === '%' ? '.*' : '.') : (literal ?? char).replace(/[\\.*+?^${}()|[\]]/, '\\$&')));
  return new RegExp(`^${re}$`, 'is').test(text);
}

interface OwnerPath {
  hops: FieldDescribe[];
  owner: FieldDescribe;
}

function ownerPathOf(at: Asking, d: SObjectDescribe, path: readonly string[]): OwnerPath | undefined {
  const hops: FieldDescribe[] = [];
  let on = d;
  for (const [i, head] of path.slice(0, -1).entries()) {
    const lookup = findRelationship(on, head);
    if (!lookup) return undefined;
    if (isPolymorphic(lookup)) return pointsToUsers(lookup) && i === path.length - 2 ? { hops, owner: lookup } : undefined;
    hops.push(lookup);
    on = describeOf(at, relationshipType(lookup));
  }
  return undefined;
}

function ownerPaths(at: Asking, d: SObjectDescribe, c: QueryCondition): OwnerPath[] {
  if (c.kind === 'not') return [];
  if (c.kind !== 'compare') return c.items.flatMap((x) => ownerPaths(at, d, x));
  const found = ownerPathOf(at, d, dateFunctionOf(c.path)?.path ?? c.path);
  return found ? [found] : [];
}

function ownerShows(at: Asking, r: StoredRecord, { hops, owner }: OwnerPath, allRows: boolean | undefined): boolean {
  let row = r;
  for (const hop of hops) {
    const parent = parentRow(at, row, hop, allRows);
    if (!parent && hops.length > 1) throw new NotImplementedError('a test\'s filter on the owner of a parent\'s parent that is not there', at.loc);
    if (!parent) return false;
    row = parent;
  }
  if (hops.length) return true;
  const named = parentRow(at, row, owner, allRows);
  return !!named && !isHiddenAsName(at, named);
}

export function filtered<R extends StoredRecord>(at: Asking, d: SObjectDescribe, rows: readonly R[], where: QueryCondition, allRows: boolean | undefined): R[] {
  const owners = at.run.host.isolatedTest() ? ownerPaths(at, d, where) : [];
  return rows.filter((r) => matches(at, d, r, where, allRows) && owners.every((o) => ownerShows(at, r, o, allRows)));
}

function matches(at: Asking, d: SObjectDescribe, r: StoredRecord, c: QueryCondition, allRows: boolean | undefined): boolean {
  if (c.kind === 'not') {
    if (c.item.kind === 'compare' && c.item.op === 'like') return unlike(at, d, r, c.item, allRows);
    const negation = negationOf(c.item);
    return negation ? matches(at, d, r, negation, allRows) : !matches(at, d, r, c.item, allRows);
  }
  if (c.kind !== 'compare') return c.kind === 'and' ? c.items.every((x) => matches(at, d, r, x, allRows)) : c.items.some((x) => matches(at, d, r, x, allRows));
  const value = filteredValue(at, d, r, c, allRows);
  return isCheckbox(at, d, c) ? test(at, { ...c, value: Array.isArray(c.value) ? c.value.map(checked) : checked(c.value) }, checked(value)) : holds(at, d, c, value);
}

const isCheckbox = (at: Asking, d: SObjectDescribe, c: Comparison): boolean => !c.fn && !c.toLabel && fieldAt(at, d, c.path)?.type === 'boolean';

const checked = <T>(v: T): NonNullable<T> | Value => v ?? { t: 'Boolean', v: false };

function filteredValue(at: Asking, d: SObjectDescribe, r: StoredRecord, c: Comparison, allRows: boolean | undefined): Value {
  const raw = valueAt(at, d, r, c.path, allRows, 'filtering on');
  return c.toLabel ? labelOf(fieldAt(at, d, c.path), raw) : raw;
}
