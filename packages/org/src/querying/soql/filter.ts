// WHERE and HAVING: whether a value meets a comparison, and whether a record meets the whole condition (cases metadata/029, soql/003, 018, 023, 215, 533-539, 562, 565, 567-572).

import { NotImplementedError, dateFunctionOf, findRelationship, isCustomMetadata, relationshipType, type FieldDescribe, type QueryCondition, type QueryOp, type SObjectDescribe, type Value } from '@napex/apex-model';
import type { Asking } from '../querier.ts';
import type { StoredRecord } from '../../records/index.ts';
import { compare, idBound, idOrderKey } from '../ordering/order.ts';
import { comparedPath } from './date-function.ts';
import { lastNDays, periodLiteral } from './date-literals.ts';
import { idMatch, isIdCompare, isIdField } from './ids.ts';
import { labelOf } from './label.ts';
import { like } from './like.ts';
import { askedEntries, isPicklistFilter, meets, type AskedEntries, type PicklistFilter } from './multi-picklist.ts';
import { describeOf, fieldAt, isIdPath, objectAt, valueAt } from './paths.ts';
import { isHiddenAsName, isPolymorphic, pointsToUsers } from './polymorphic.ts';
import { parentRow } from '../views/computed-views.ts';

type Comparison = Extract<QueryCondition, { kind: 'compare' }>;

const ORDERINGS = new Set(['<', '>', '<=', '>=']);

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
  const filter: Filter = { at, d, allRows, asked: new Map() };
  const parents = excludesOnParent(where) ? [...requiredParents(filter, where).values()] : [];
  return rows.filter((r) => parents.every((path) => hasParent(filter, r, path)) && matches(filter, r, where) && owners.every((o) => ownerShows(at, r, o, allRows)));
}

interface Filter {
  at: Asking;
  d: SObjectDescribe;
  allRows: boolean | undefined;
  asked: Map<PicklistFilter, AskedEntries>;
}

function askedBy({ at, d, asked }: Filter, c: PicklistFilter): AskedEntries {
  if (c.toLabel) throw new NotImplementedError(`toLabel with ${c.op.toUpperCase()}`, at.loc);
  let out = asked.get(c);
  if (!out) asked.set(c, (out = askedEntries(at, objectAt(at, d, c.path), fieldAt(at, d, c.path)!, c.value as Value[])));
  return out;
}

function matches(filter: Filter, r: StoredRecord, c: QueryCondition): boolean {
  const { at, d, allRows } = filter;
  const inner = c.kind === 'not' ? c.item : c;
  if (isPicklistFilter(inner)) return meets(inner.op, c.kind === 'not', valueAt(at, d, r, inner.path, allRows, 'filtering on'), askedBy(filter, inner));
  if (c.kind === 'not') {
    if (c.item.kind === 'compare' && c.item.op === 'like') return unlike(at, d, r, c.item, allRows);
    const negation = negationOf(c.item);
    return negation ? matches(filter, r, negation) : !matches(filter, r, c.item);
  }
  if (c.kind !== 'compare') return c.kind === 'and' ? c.items.every((x) => matches(filter, r, x)) : c.items.some((x) => matches(filter, r, x));
  const value = filteredValue(at, d, r, c, allRows);
  return isCheckbox(at, d, c) ? checkboxHolds(at, d, c, value) : holds(at, d, c, value);
}

const isCheckbox = (at: Asking, d: SObjectDescribe, c: Comparison): boolean => !c.fn && !c.toLabel && fieldAt(at, d, c.path)?.type === 'boolean';

function checkboxHolds(at: Asking, d: SObjectDescribe, c: Comparison, v: Value): boolean {
  const againstNull = Array.isArray(c.value) ? c.value.includes(null) : c.value === null;
  if (isCustomMetadata(d) && againstNull) throw new NotImplementedError('a checkbox of a custom metadata type compared with null', at.loc);
  if (isCustomMetadata(d)) return holds(at, d, c, v);
  return test(at, { ...c, value: Array.isArray(c.value) ? c.value.map(checked) : checked(c.value) }, checked(v));
}

const checked = <T>(v: T): NonNullable<T> | Value => v ?? { t: 'Boolean', v: false };

function filteredValue(at: Asking, d: SObjectDescribe, r: StoredRecord, c: Comparison, allRows: boolean | undefined): Value {
  const raw = valueAt(at, d, r, comparedPath(c), allRows, 'filtering on');
  return c.toLabel ? labelOf(fieldAt(at, d, c.path), raw) : raw;
}

function excludesOnParent(c: QueryCondition): boolean {
  if (c.kind === 'compare') return c.op === 'excludes' && c.path.length > 1;
  return c.kind === 'not' ? excludesOnParent(c.item) : c.items.some(excludesOnParent);
}

type ParentPaths = ReadonlyMap<string, readonly string[]>;

const NO_PARENTS: ParentPaths = new Map();

function requiredParents(filter: Filter, c: QueryCondition, negated = false): ParentPaths {
  if (c.kind === 'not') {
    const negation = negationOf(c.item);
    return negation ? requiredParents(filter, negation) : requiredParents(filter, c.item, true);
  }
  if (c.kind !== 'compare') {
    const required = c.items.map((x) => requiredParents(filter, x));
    if (c.kind === 'and') return new Map(required.flatMap((paths) => [...paths]));
    const [first = NO_PARENTS, ...rest] = required;
    return new Map([...first].filter(([key]) => rest.every((paths) => paths.has(key))));
  }
  const path = dateFunctionOf(c.path)?.path ?? c.path;
  if (path.length < 2 || metWithoutParent(filter, c, negated)) return NO_PARENTS;
  return new Map(path.slice(0, -1).map((_, i) => [path.slice(0, i + 1).join('.').toLowerCase(), path.slice(0, i + 1)]));
}

function metWithoutParent(filter: Filter, c: Comparison, negated: boolean): boolean {
  if (!isPicklistFilter(c)) return holds(filter.at, filter.d, c, null) !== negated;
  return (negated || c.op === 'includes') && meets(c.op, negated, null, askedBy(filter, c));
}

function hasParent({ at, d, allRows }: Filter, r: StoredRecord, path: readonly string[]): boolean {
  let row: StoredRecord | undefined = r;
  let on = d;
  for (const name of path) {
    row = parentRow(at, row, findRelationship(on, name)!, allRows);
    if (!row) return false;
    on = row.describe;
  }
  return true;
}
