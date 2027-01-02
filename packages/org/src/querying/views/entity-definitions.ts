// A query of EntityDefinition: a row per object, which the org finds, compares and orders by rules of its own (the soql cases named entitydefinition). A shape no recording shows is a Gap.

import { ApexException, NotImplementedError, conjunction, findField, integer, string, type Query, type QueryCondition, type SObjectDescribe, type Value } from '@napex/apex-model';
import type { Asking } from '../querier.ts';
import { ENTITY_QUERY_MORE, QUERY_BATCH_ROWS, type StoredRecord } from '../../records/index.ts';
import { compare, sortedBy } from '../ordering/order.ts';
import { like } from '../soql/like.ts';
import { allEntities, entityFact, entityGap, entityNamed, entityWithId, hasUnknownKeyPrefix, possibleFacts, startOfKeyPrefix, type Entity } from './entity-facts.ts';
import { TIED_BY_LABEL } from './standard-entities.ts';

type Compare = Extract<QueryCondition, { kind: 'compare' }>;

const NAMES = new Set(['qualifiedapiname', 'durableid']);
const NEVER_EQUAL = new Set(['id', 'internalsharingmodel', 'externalsharingmodel', 'deploymentstatus']);
const SHARING_MODELS = new Set(['internalsharingmodel', 'externalsharingmodel']);
const MODELS_IN_ORDER = ['Private', 'ReadSelect', 'ReadWrite', 'ReadWriteTransfer', 'FullAccess', 'ControlledByParent'];
const ORDERED_BY = new Set(['qualifiedapiname', 'durableid', 'developername', 'namespaceprefix', 'label', 'masterlabel', 'plurallabel', 'keyprefix', 'iscustomsetting', 'deploymentstatus', 'internalsharingmodel']);
const MOST_ROWS_RECORDED = 2000;

const fieldOf = (c: { path: string[] }): string => c.path.join('.').toLowerCase();

const valuesOf = (c: Compare): Value[] => (Array.isArray(c.value) ? c.value : [c.value as Value]);

const isEquality = (c: Compare): boolean => c.op === '=' || c.op === 'in';

const isNegated = (c: QueryCondition): boolean => c.kind === 'compare' && (c.op === '!=' || c.op === 'not in');

const hasEscape = (c: Compare): boolean => c.op === 'like' && valuesOf(c).some((v) => v?.t === 'String' && v.v.includes('\\'));

const hasUnrecordedEscape = (v: Value): boolean => v?.t === 'String' && /\\(?!_)/.test(v.v);

const comparesOf = (c: QueryCondition): Compare[] => (c.kind === 'compare' ? [c] : c.kind === 'not' ? comparesOf(c.item) : c.items.flatMap(comparesOf));

function joinedAlternatives(at: Asking, c: QueryCondition): QueryCondition {
  if (c.kind !== 'or') return c;
  const compares = comparesOf(c);
  if (new Set(compares.map(fieldOf)).size > 1) throw new ApexException('System.QueryException', 'MALFORMED QUERY: Disjunctions not supported');
  if (!compares.every((item) => c.items.includes(item) && isEquality(item))) throw entityGap(at, 'with an OR of anything but = and IN');
  return { ...compares[0]!, op: 'in', value: compares.flatMap(valuesOf) };
}

function conditionsOf(at: Asking, where: QueryCondition | undefined): QueryCondition[] {
  return conjunction(where).map((c) => {
    for (const compared of comparesOf(c)) {
      const { fn, toLabel, path, value, op } = compared;
      if (fn || toLabel || path.length > 1) throw entityGap(at, `filtered by ${path.join('.')} other than as a plain field`);
      if (!Array.isArray(value) && (value?.t === 'LastNDays' || value?.t === 'Period')) throw entityGap(at, 'filtered by a date');
      if (hasEscape(compared) && (c.kind === 'not' || fieldOf(compared) !== 'qualifiedapiname' || valuesOf(compared).some(hasUnrecordedEscape))) throw entityGap(at, 'with an escape in LIKE');
      if (op === 'includes' || op === 'excludes') throw entityGap(at, `filtered with ${op.toUpperCase()}`);
    }
    if (c.kind === 'not' && !(c.item.kind === 'compare' && c.item.op === 'like')) throw entityGap(at, 'with a NOT of anything but LIKE');
    return joinedAlternatives(at, c);
  });
}

const keyPrefixes = new WeakMap<Asking['run'], ReadonlySet<string>>();

function isPrefixOfAnother(at: Asking, prefix: string): boolean {
  let known = keyPrefixes.get(at.run);
  if (!known) keyPrefixes.set(at.run, (known = new Set(allEntities(at).flatMap(({ object, derived, standard }) => ((standard ? standard.keyPrefix : derived ? undefined : object.keyPrefix)?.toLowerCase() ?? [])))));
  return prefix.length !== 3 || known.has(prefix.toLowerCase());
}

const byCharacterCode = (a: string, b: string): number => Number(a > b) - Number(a < b);

const isOne = (fact: Value, values: Value[]): boolean => values.some((v) => v !== null && fact !== null && v.t === fact.t && 'v' in v && 'v' in fact && v.v === fact.v);

function equals(fact: Value, c: Compare): boolean {
  const field = fieldOf(c);
  if (c.value === null) return fact?.t === 'Boolean' ? !fact.v : fact === null && field !== 'namespaceprefix';
  return !NEVER_EQUAL.has(field) && isOne(fact, valuesOf(c));
}

function passes(at: Asking, fact: Value, c: Compare): boolean {
  if (isEquality(c)) return equals(fact, c);
  if (isNegated(c)) return !equals(fact, c);
  const bound = c.value as Value;
  if (bound?.t !== 'String') throw entityGap(at, `with ${c.op.toUpperCase()} and no text`);
  if (c.op === 'like') {
    return !hasEscape(c) && !NEVER_EQUAL.has(fieldOf(c)) && fact?.t === 'String' && like(fact.v, bound.v);
  }
  if (fieldOf(c) !== 'qualifiedapiname') throw entityGap(at, `with ${c.op} on ${c.path[0]}`);
  const n = byCharacterCode((fact as { v: string }).v, bound.v);
  return c.op === '<' ? n < 0 : c.op === '>' ? n > 0 : c.op === '<=' ? n <= 0 : n >= 0;
}

function cannotStart(entity: Entity, v: Value): boolean {
  const start = startOfKeyPrefix(entity);
  return start !== undefined && v?.t === 'String' && /^[a-z0-9]/i.test(v.v) && v.v[0]!.toLowerCase() !== start;
}

function missesKeyPrefix(at: Asking, entity: Entity, c: Compare): boolean {
  if (!hasUnknownKeyPrefix(entity)) return false;
  const alone = isEquality(c) || isNegated(c);
  return (alone || c.op === 'like') && valuesOf(c).every((v) => cannotStart(entity, v) || (alone && v?.t === 'String' && isPrefixOfAnother(at, v.v)));
}

function meets(at: Asking, entity: Entity, c: QueryCondition): boolean {
  if (c.kind === 'not') return !meets(at, entity, c.item);
  if (c.kind !== 'compare') throw entityGap(at, 'with an AND or OR inside another condition');
  const field = fieldOf(c);
  const values = valuesOf(c);
  if (NEVER_EQUAL.has(field) && values.every((v) => v !== null) && (isEquality(c) || isNegated(c))) return isNegated(c);
  if (field === 'keyprefix' && missesKeyPrefix(at, entity, c)) return isNegated(c);
  const facts = possibleFacts(at, entity, field);
  if (field === 'durableid' && !isOne(facts[0]!, values) && isOne(string(entity.name), values)) throw entityGap(at, 'with the name of a custom object as DurableId beside another name');
  const passed = new Set(facts.map((fact) => passes(at, fact, c)));
  if (passed.size > 1) throw entityGap(at, `filtered by the DeveloperName of ${entity.name}, made for an object of a package`);
  return passed.has(true);
}

function namedBy(at: Asking, c: Compare): Entity[] {
  const written = valuesOf(c).flatMap((v) => (v?.t === 'String' ? [v.v] : [])).sort(byCharacterCode);
  const found = new Map<string, Entity>();
  for (const value of written) {
    const entity = entityNamed(at, value) ?? (fieldOf(c) === 'durableid' ? entityWithId(at, value) : undefined);
    if (entity && !found.has(entity.name)) found.set(entity.name, entity);
  }
  return [...found.values()];
}

interface Found {
  entities: Entity[];
  named: boolean;
}

function foundBy(at: Asking, conditions: QueryCondition[]): Found {
  const first = conditions.find((c) => comparesOf(c).some((x) => NAMES.has(fieldOf(x))));
  const naming = first?.kind === 'compare' && isEquality(first) ? first : undefined;
  const namesAgain = (c: QueryCondition): c is Compare => !!naming && c.kind === 'compare' && isEquality(c) && fieldOf(c) === fieldOf(naming);
  const tests = conditions.filter((c) => c !== naming).map((c): ((entity: Entity) => boolean) => {
    if (!namesAgain(c)) return (entity) => meets(at, entity, c);
    const names = new Set(namedBy(at, c).map((entity) => entity.name));
    return (entity) => names.has(entity.name);
  });
  const entities = (naming ? namedBy(at, naming) : allEntities(at)).filter((entity) => tests.every((test) => test(entity)));
  const unsettled = entities.find((entity) => entity.unsettled);
  if (unsettled) throw entityGap(at, `that finds ${unsettled.name}, ${unsettled.unsettled}`);
  return { entities, named: !!naming };
}

function orderKey(at: Asking, entity: Entity, field: string): Value {
  if (!ORDERED_BY.has(field)) throw entityGap(at, `ordered by ${field}`);
  const fact = entityFact(at, entity, field);
  if (field === 'namespaceprefix') return fact ?? string('');
  if (field !== 'internalsharingmodel' || fact?.t !== 'String') return fact;
  const place = MODELS_IN_ORDER.indexOf(fact.v);
  if (place < 0) throw entityGap(at, `ordered by InternalSharingModel with the model ${fact.v}`);
  return integer(place);
}

const sameKey = (a: Value, b: Value): boolean => (a === null || b === null ? a === b : compare(a, b) === 0);

function sortKeys(at: Asking, q: Query, fields: string[]): Query['orderBy'] {
  const selected = new Set(['durableid', ...fields.map((field) => field.toLowerCase())]);
  return q.orderBy.filter((o) => {
    if (selected.has(fieldOf(o))) return true;
    if (!ORDERED_BY.has(fieldOf(o))) throw entityGap(at, `ordered by ${fieldOf(o)}`);
    return false;
  });
}

function unordered(at: Asking, rows: number): NotImplementedError {
  const gap = entityGap(at, 'that finds several objects by something else than their names, with no ORDER BY of a selected field');
  if (rows > QUERY_BATCH_ROWS) gap.inQueryLoop = new ApexException('System.QueryException', ENTITY_QUERY_MORE);
  return gap;
}

function inOrder(at: Asking, { orderBy, limit = Infinity }: Pick<Query, 'orderBy' | 'limit'>, conditions: QueryCondition[], { entities, named }: Found): Entity[] {
  if (entities.length < 2) return entities;
  if (!orderBy.length) {
    if (!named) throw unordered(at, Math.min(entities.length, limit));
    if (conditions.flatMap(comparesOf).some((c) => SHARING_MODELS.has(fieldOf(c)))) throw entityGap(at, 'that finds several objects with a filter on a sharing model and no ORDER BY');
    return entities;
  }
  const placed = [...entities].sort((a, b) => TIED_BY_LABEL.indexOf(a.name) - TIED_BY_LABEL.indexOf(b.name));
  const keyed = placed.map((entity) => ({ entity, keys: orderBy.map((o) => orderKey(at, entity, fieldOf(o))) }));
  const sorted = sortedBy(keyed, orderBy, ({ keys }, o) => keys[orderBy.indexOf(o)]!);
  const tiedAt = (i: number): boolean => i > 0 && sorted[i]!.keys.every((key, k) => sameKey(key, sorted[i - 1]!.keys[k]!));
  if (sorted.some(({ entity }, i) => tiedAt(i) && !(orderBy.every((o) => fieldOf(o) === 'label') && [entity, sorted[i - 1]!.entity].every(({ name }) => TIED_BY_LABEL.includes(name))))) throw entityGap(at, 'with an ORDER BY that leaves objects tied');
  return sorted.map(({ entity }) => entity);
}

function selectedFields(at: Asking, q: Query): string[] {
  return q.select.flatMap((s) => {
    if (s.kind === 'count') return [];
    if (s.kind !== 'field' || s.path.length > 1 || s.toLabel || s.format) throw entityGap(at, 'that selects anything but plain fields');
    return [s.path[0]!];
  });
}

function refuseShape(at: Asking, q: Query): void {
  if (q.forUpdate) throw new ApexException('System.QueryException', 'SObject type does not allow locking rows');
  if (q.offset !== undefined) throw entityGap(at, 'with OFFSET');
  if (q.limit === 0) throw entityGap(at, 'with LIMIT 0');
}

export function refuseEntityAggregate(at: Asking, q: Query): void {
  if (!q.select.some((s) => s.kind === 'aggregate') || q.select.some((s) => s.kind === 'aggregate' && s.fn === 'grouping')) throw entityGap(at, 'with GROUP BY and no aggregate function');
}

export function entityRows(at: Asking, d: SObjectDescribe, q: Query): StoredRecord[] {
  const conditions = conditionsOf(at, q.where);
  const counting = q.select.some((s) => s.kind === 'count');
  refuseShape(at, q);
  const fields = selectedFields(at, q);
  const found = foundBy(at, conditions);
  const entities = counting ? found.entities : inOrder(at, { ...q, orderBy: sortKeys(at, q, fields) }, conditions, found).slice(0, q.limit);
  if (!counting && entities.length > MOST_ROWS_RECORDED) throw entityGap(at, `that returns more than ${MOST_ROWS_RECORDED} objects`);
  return entities.map((entity) => ({
    id: '',
    describe: d,
    deleted: false,
    fields: new Map(['Id', 'DurableId', ...fields].map((name) => [name.toLowerCase(), { name: findField(d, name)!.name, value: entityFact(at, entity, name) }])),
  }));
}
