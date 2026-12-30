// Flow runner: the record filters that look inside a text (Contains, StartsWith, EndsWith) and in a list (In, NotIn), as conditions of a query, by the type of the field (cases dml/1184-1213).

import { idSuffix, isIdText, string, temporalOf, type FieldDescribe, type QueryCondition, type Value } from '@napex/apex-model';
import { holdsGivenItem, itemsOf, kindOf } from '../../resources/collections.ts';
import { likeText, negatable, type Compared } from './compared.ts';
import { containsInMultiSelect } from './multi-select-contains.ts';

export type Source = 'collection' | 'input collection' | 'single' | 'unknown';

export interface Refused {
  problem: string;
  written?: () => string;
}

export const isRefused = (c: Compared | Refused): c is Refused => 'problem' in c;

export interface Comparing {
  field: FieldDescribe;
  value: Value;
  source: Source;
  isKeyPrefix(prefix: string): boolean;
  gap(detail: string): Error;
}

const TEXTS: ReadonlySet<string> = new Set(['string', 'picklist', 'textarea', 'email', 'phone', 'url']);
const ITEM_KINDS: Readonly<Record<string, string>> = { id: 'String', reference: 'String', multipicklist: 'String', double: 'Decimal', currency: 'Decimal', date: 'Date', datetime: 'Datetime', boolean: 'Boolean' };
const LEAVES_OUT_BLANK_FIELDS: ReadonlySet<string> = new Set([...TEXTS, 'reference', 'multipicklist']);
const LONGEST_SHORT_TEXT = 255;

const holdsId = (f: FieldDescribe): boolean => f.type === 'id' || f.type === 'reference';
const isLongText = (f: FieldDescribe): boolean => f.type === 'textarea' && !(f.length !== undefined && f.length <= LONGEST_SHORT_TEXT);
const isDay = (f: FieldDescribe): boolean => f.type === 'date' || f.type === 'datetime';
const itemKind = (f: FieldDescribe): string | undefined => (TEXTS.has(f.type) ? 'String' : ITEM_KINDS[f.type]);

export function asWritten(text: string, gap: Comparing['gap']): string {
  if (!/^[\w ]*$/.test(text)) throw gap(`in a query that faults, with the text ${text}`);
  return text;
}

function trimmed(text: string, gap: Comparing['gap']): string {
  const kept = text.replace(/^[ \t\n]+|[ \t\n]+$/g, '');
  if (/^[^\S\xa0]|[^\S\xa0]$/.test(kept)) throw gap('with a text that starts or ends in white space other than a space, tab or newline');
  return kept;
}

function soughtText({ value, gap }: Comparing): string {
  if (value === null) return '';
  if (value.t === 'String') return trimmed(value.v, gap);
  const whole = value.t === 'Decimal' && /^(-?\d+)(?:\.0*)?$/.exec(value.v.toString())?.[1];
  if (whole) return whole;
  throw gap(value.t === 'Decimal' ? 'with a number that has decimals' : `with a ${value.t}`);
}

function multiSelectContains(c: Comparing): Compared {
  if (c.value !== null && c.value.t !== 'String') throw c.gap(`with a ${kindOf(c.value)} on a field of the type multipicklist`);
  const text = soughtText(c);
  return containsInMultiSelect(c.field, text, text.split(';').map((item) => trimmed(item, c.gap)).filter(Boolean));
}

const textFilter = (before: '%' | '', after: '%' | '') => (c: Comparing): Compared | Refused => {
  const { field, gap } = c;
  if (holdsId(field)) {
    return {
      problem: 'invalid operator on id field',
      written: () => `${field.name} LIKE '${before}${asWritten(soughtText(c), gap)}${after}'`,
    };
  }
  if (field.type === 'multipicklist' && before && after) return multiSelectContains(c);
  if (isLongText(field) || field.type === 'multipicklist') return { problem: `a text sought in a ${field.type}` };
  if (!TEXTS.has(field.type)) throw gap(`on a field of the type ${field.type}`);
  const text = soughtText(c);
  if (!text) return negatable({ kind: 'compare', path: [field.name], op: '!=', value: null });
  return negatable(likeText(field, before, text, after));
};

const isBlank = (v: Value): boolean => v === null || (v.t === 'String' && v.v === '');

const isLowered = (id: string, suffix: string): boolean => id === id.toLowerCase() && suffix !== 'aaa';

function isId({ isKeyPrefix, gap }: Comparing, v: Value): boolean {
  if (v?.t !== 'String' || !/^[0-9A-Za-z]{15}(?:[0-9A-Za-z]{3})?$/.test(v.v)) return false;
  if (!isIdText(v.v) || !isKeyPrefix(v.v.slice(0, 3))) throw gap(`with ${v.v}, which has the length of an Id but is the Id of no known object`);
  const suffix = v.v.slice(15);
  if (suffix && suffix !== idSuffix(v.v.slice(0, 15)) && !isLowered(v.v, suffix)) throw gap(`with ${v.v}, an Id whose last three characters do not fit the others`);
  return true;
}

function inPicklistOrder({ field, gap }: Comparing, v: Value): Value {
  if (v?.t !== 'String' || !v.v.includes(';')) return v;
  const listed = (field.picklist ?? []).map((p) => p.value);
  const places = v.v.split(';').map((selected) => listed.findIndex((value) => value.toLowerCase() === selected.toLowerCase()));
  if (places.includes(-1) || new Set(places).size < places.length) throw gap('with a selection that repeats a value or holds one the picklist lacks');
  return string(places.sort((a, b) => a - b).map((i) => listed[i]!).join(';'));
}

type ListOperator = 'IN' | 'NOT IN';

const askedPath = (f: FieldDescribe): string[] => [isLongText(f) ? 'Id' : f.name];
const inList = (field: FieldDescribe, value: Value[]): QueryCondition => ({ kind: 'compare', path: askedPath(field), op: 'in', value });
const notInList = (field: FieldDescribe, value: Value[]): QueryCondition => ({ kind: 'compare', path: askedPath(field), op: 'not in', value });

function inOrNotIn(operator: ListOperator, among: () => QueryCondition, outside: () => QueryCondition): Compared {
  return operator === 'IN' ? { met: among, unmet: outside } : { met: outside, unmet: among };
}

function comparedToList(c: Comparing, items: Value[], operator: ListOperator): Compared | Refused {
  const { field, source, gap } = c;
  const kind = itemKind(field);
  if (!kind) throw gap(`on a field of the type ${field.type}`);
  const other = items.find((v) => v !== null && kindOf(v) !== kind);
  if (other) throw gap(`with a ${kindOf(other)} on a field of the type ${field.type}`);
  if (isLongText(field) && items.length) return { problem: 'a list on a long text' };
  const given = items.filter((v) => !isBlank(v));
  const blanks = given.length < items.length;
  const stranger = holdsId(field) ? given.find((v) => !isId(c, v)) : undefined;
  if (stranger?.t === 'String') {
    const written = () => {
      if (items.length > 1) throw gap('that faults, with several values');
      return `${field.name} ${operator} ('${asWritten(stranger.v, gap)}')`;
    };
    return { problem: `invalid ID field: ${stranger.v}`, written };
  }
  if (kind !== 'String' && items.length > 1 && blanks) throw gap(`with a null among several values on a field of the type ${field.type}, which crashes the org`);
  if (isDay(field) && given.length && (source === 'input collection' || holdsGivenItem(items))) throw gap(`with ${field.type} values from a collection given to the flow, which crashes the org`);
  const multi = field.type === 'multipicklist';
  const sought = multi ? given.map((v) => inPicklistOrder(c, v)) : given;
  const crash = (what: string) => gap(`with ${what} on a field of the type multipicklist, which crashes the org`);
  return inOrNotIn(
    operator,
    () => {
      if (multi && blanks) throw crash('a blank');
      return inList(field, sought);
    },
    () => {
      if (multi && given.length) throw crash('a value outside the list');
      return notInList(field, LEAVES_OUT_BLANK_FIELDS.has(field.type) && blanks ? [...sought, null] : sought);
    },
  );
}

function collectionOf({ value, source, gap }: Comparing): Value[] | undefined {
  if (value === null && source === 'unknown') throw gap('with a null that is not from a variable');
  if (value === null) return source === 'single' ? undefined : [];
  if (value.t !== 'Ref' || temporalOf(value)) return undefined;
  if (!Array.isArray((value.v.native as { items?: Value[] } | undefined)?.items)) throw gap('with a value that is no collection of texts, numbers, dates or checkboxes');
  return itemsOf(value);
}

function comparedToSingle(c: Comparing, operator: ListOperator): Compared | Refused {
  const { field, value, gap } = c;
  const unrecorded = (detail: string) => (): never => { throw gap(`with a single value ${detail}`); };
  const none = () => inList(field, []);
  const kind = itemKind(field);
  if (value !== null && kindOf(value) !== kind) throw gap(`with a single ${kindOf(value)} on a field of the type ${field.type}`);
  switch (field.type) {
    case 'string':
    case 'picklist': {
      const text = value?.t === 'String' ? string(trimmed(value.v, gap)) : null;
      const underNot = unrecorded('under NOT');
      return operator === 'IN' ? { met: none, unmet: underNot } : { met: () => notInList(field, isBlank(text) ? [null] : [text]), unmet: underNot };
    }
    case 'reference':
      if (isBlank(value)) return inOrNotIn(operator, none, unrecorded('that is blank on a lookup, which crashes the org'));
      if (isId(c, value)) throw gap('with a single Id on a lookup, which crashes the org');
      return { problem: 'a single text that is no Id' };
    case 'date':
    case 'boolean':
    case 'currency':
      if (value === null) return operator === 'IN' ? { met: none, unmet: unrecorded('under NOT') } : { met: () => notInList(field, []), unmet: unrecorded('under NOT') };
      if (field.type === 'currency') throw gap('with a single value on a field of the type currency, which crashes the org');
      return { problem: `a single value on a ${field.type}` };
    default:
      throw gap(`with a single value on a field of the type ${field.type}`);
  }
}

const listFilter = (operator: ListOperator) => (c: Comparing): Compared | Refused => {
  const items = collectionOf(c);
  return items ? comparedToList(c, items, operator) : comparedToSingle(c, operator);
};

export const LIST_AND_TEXT_FILTERS: Record<string, (c: Comparing) => Compared | Refused> = {
  Contains: textFilter('%', '%'),
  StartsWith: textFilter('', '%'),
  EndsWith: textFilter('%', ''),
  In: listFilter('IN'),
  NotIn: listFilter('NOT IN'),
};
