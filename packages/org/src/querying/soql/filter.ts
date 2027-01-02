// WHERE and HAVING: whether a value meets a comparison, and whether a record meets the whole condition (cases metadata/029, soql/003, 018, 023, 215, 533-539, 562, 565, 567-572, 581-583, 588).

import { NotImplementedError, ORDERINGS, dateFunctionOf, findRelationship, isCustomMetadata, relationshipType, type FieldDescribe, type QueryCondition, type QueryOp, type SObjectDescribe, type Value } from '@napex/apex-model';
import type { Asking } from '../querier.ts';
import type { StoredRecord } from '../../records/index.ts';
import { compare, idBound, idOrderKey } from '../ordering/order.ts';
import { comparedPath } from './date-function.ts';
import { lastNDays, periodLiteral } from './date-literals.ts';
import { idMatch, isIdCompare, isIdField } from './ids.ts';
import { labelOf } from './label.ts';
import { like } from './like.ts';
import { askedEntries, isPicklistFilter, meets, type AskedEntries, type PicklistFilter } from './multi-picklist.ts';
import { describeOf, fieldAt, isIdPath, objectAt, valueAt, valueWithoutParent } from './paths.ts';
import { isHiddenAsName, isPolymorphic, pointsToUsers } from './polymorphic.ts';
import { parentRow } from '../views/computed-views.ts';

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

function parentAt(at: Asking, r: StoredRecord, path: readonly string[], allRows: boolean | undefined): StoredRecord | undefined {
  return path.reduce<StoredRecord | undefined>((row, name) => row && parentRow(at, row, findRelationship(row.describe, name)!, allRows), r);
}

interface OwnerPath {
  hops: readonly string[];
  owner: FieldDescribe;
}

function ownerPathOf(at: Asking, d: SObjectDescribe, path: readonly string[]): OwnerPath | undefined {
  let on = d;
  for (const [i, head] of path.slice(0, -1).entries()) {
    const lookup = findRelationship(on, head);
    if (!lookup) return undefined;
    if (isPolymorphic(lookup)) return pointsToUsers(lookup) && i === path.length - 2 ? { hops: path.slice(0, i), owner: lookup } : undefined;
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
  const row = parentAt(at, r, hops, allRows);
  if (!row && hops.length > 1) throw new NotImplementedError('a test\'s filter on the owner of a parent\'s parent that is not there', at.loc);
  if (!row) return false;
  if (hops.length) return true;
  const named = parentRow(at, row, owner, allRows);
  return !!named && !isHiddenAsName(at, named);
}

export function filtered<R extends StoredRecord>(at: Asking, d: SObjectDescribe, rows: readonly R[], where: QueryCondition, allRows: boolean | undefined): R[] {
  const owners = at.run.host.isolatedTest() ? ownerPaths(at, d, where) : [];
  const filter: Filter = { at, d, allRows, asked: new Map() };
  const joined = [...joinedParents(filter, where, false).values()];
  return rows.filter((r) => joined.every((path) => parentAt(at, r, path, allRows)) && matches(filter, r, where, false) && owners.every((o) => ownerShows(at, r, o, allRows)));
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

const allMustHold = (c: QueryCondition, negated: boolean): boolean => (c.kind === 'and') !== negated;

function matches(filter: Filter, r: StoredRecord, c: QueryCondition, negated: boolean): boolean {
  if (c.kind === 'not') return matches(filter, r, c.item, !negated);
  if (c.kind === 'compare') return meetsComparison(filter, c, filteredValue(filter, r, c), negated);
  const met = (item: QueryCondition) => matches(filter, r, item, negated);
  return allMustHold(c, negated) ? c.items.every(met) : c.items.some(met);
}

const OPPOSITE: Partial<Record<QueryOp, QueryOp>> = { '<': '>=', '>=': '<', '>': '<=', '<=': '>' };

function meetsComparison(filter: Filter, c: Comparison, v: Value, negated: boolean): boolean {
  const { at, d } = filter;
  if (isPicklistFilter(c)) return meets(c.op, negated, v, askedBy(filter, c));
  if (negated && c.op === 'like') return !likeAny(v, patternsOf(at, c));
  const opposite = negated && OPPOSITE[c.op];
  const asked = opposite ? { ...c, op: opposite } : c;
  return (isCheckbox(at, d, c) ? checkboxHolds(at, d, asked, v) : holds(at, d, asked, v)) !== (negated && !opposite);
}

const isCheckbox = (at: Asking, d: SObjectDescribe, c: Comparison): boolean => !c.fn && !c.toLabel && fieldAt(at, d, c.path)?.type === 'boolean';

function checkboxHolds(at: Asking, d: SObjectDescribe, c: Comparison, v: Value): boolean {
  const againstNull = Array.isArray(c.value) ? c.value.includes(null) : c.value === null;
  if (isCustomMetadata(d) && againstNull) throw new NotImplementedError('a checkbox of a custom metadata type compared with null', at.loc);
  if (isCustomMetadata(d)) return holds(at, d, c, v);
  return test(at, { ...c, value: Array.isArray(c.value) ? c.value.map(checked) : checked(c.value) }, checked(v));
}

const checked = <T>(v: T): NonNullable<T> | Value => v ?? { t: 'Boolean', v: false };

function filteredValue({ at, d, allRows }: Filter, r: StoredRecord, c: Comparison): Value {
  const raw = valueAt(at, d, r, comparedPath(c), allRows, 'filtering on');
  return c.toLabel ? labelOf(fieldAt(at, d, c.path), raw) : raw;
}

type ParentPaths = ReadonlyMap<string, readonly string[]>;

const NO_PARENTS: ParentPaths = new Map();

function joinedParents(filter: Filter, c: QueryCondition, negated: boolean): ParentPaths {
  if (c.kind === 'not') return joinedParents(filter, c.item, !negated);
  if (c.kind !== 'compare') {
    const [first = NO_PARENTS, ...rest] = c.items.map((item) => joinedParents(filter, item, negated));
    if (allMustHold(c, negated)) return new Map([first, ...rest].flatMap((paths) => [...paths]));
    return new Map([...first].filter(([key]) => rest.every((paths) => paths.has(key))));
  }
  const path = dateFunctionOf(c.path)?.path ?? c.path;
  if (path.length < 2 || !joinsParent(filter, c, negated)) return NO_PARENTS;
  return new Map(path.slice(0, -1).map((_, i) => [path.slice(0, i + 1).join('.').toLowerCase(), path.slice(0, i + 1)]));
}

function joinsParent(filter: Filter, c: Comparison, negated: boolean): boolean {
  if (isPicklistFilter(c)) return !negated && !askedBy(filter, c).blanks;
  if (negated && c.op === 'like' && patternsOf(filter.at, c).includes(BLANK)) return true;
  return !meetsComparison(filter, c, valueWithoutParent(filter.at, filter.d, c.path), negated);
}
