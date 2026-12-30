// Flow runner: the record filters that look inside a text (Contains, StartsWith, EndsWith) and in a list (In, NotIn), as conditions of a query (cases dml/1184-1189).

import { string, type FieldDescribe, type QueryCondition, type Value } from '@napex/apex-model';
import type { Frame } from '../../running/compiled.ts';
import { unhandledFault } from '../../running/fault.ts';
import { itemsOf } from '../../resources/collections.ts';

export type Source = 'collection' | 'single' | 'unknown';

export interface Compared {
  met(): QueryCondition;
  unmet(): QueryCondition;
}

export interface Comparing {
  fr: Frame;
  field: FieldDescribe;
  value: Value;
  source: Source;
  gap(detail: string): Error;
}

export const negatable = (met: QueryCondition): Compared => ({ met: () => met, unmet: () => ({ kind: 'not', item: met }) });

const swapped = ({ met, unmet }: Compared): Compared => ({ met: unmet, unmet: met });

function invalidId({ fr, gap }: Comparing): Error {
  if (fr.record || fr.host.runningTest()) return gap('that faults on an Id field, in a test or a record-triggered flow');
  return unhandledFault();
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

const textFilter = (pattern: (text: string) => string) => (c: Comparing): Compared => {
  if (c.field.type === 'id') throw invalidId(c);
  if (c.field.type !== 'string') throw c.gap(`on a field of the type ${c.field.type}`);
  const text = soughtText(c);
  const path = [c.field.name];
  if (!text) return negatable({ kind: 'compare', path, op: '!=', value: null });
  return negatable({ kind: 'compare', path, op: 'like', value: string(pattern(text.replace(/[\\%_]/g, '\\$&'))) });
};

const isBlank = (v: Value): boolean => v === null || (v.t === 'String' && v.v === '');

const hasIdShape = (v: Value): boolean => v?.t === 'String' && /^[0-9A-Za-z]{15}(?:[0-9A-Za-z]{3})?$/.test(v.v);

function listed(c: Comparing, items: Value[]): Compared {
  const { field, gap } = c;
  const kind = { string: 'String', id: 'String', double: 'Decimal' }[field.type as string];
  if (!kind) throw gap(`on a field of the type ${field.type}`);
  const other = items.find((v) => v !== null && v.t !== kind);
  if (other) throw gap(`with a ${other.t} on a field of the type ${field.type}`);
  const given = items.filter((v) => !isBlank(v));
  if (field.type === 'id' && !given.every(hasIdShape)) throw invalidId(c);
  if (field.type === 'double' && items.length > 1 && given.length < items.length) throw gap('with a null among several numbers');
  const excludesNull = field.type === 'string' && given.length < items.length;
  const path = [field.name];
  return {
    met: () => ({ kind: 'compare', path, op: 'in', value: given }),
    unmet: () => ({ kind: 'compare', path, op: 'not in', value: excludesNull ? [...given, null] : given }),
  };
}

function collectionOf({ value, source, gap }: Comparing): Value[] | undefined {
  if (value?.t === 'Ref') {
    if (!Array.isArray((value.v.native as { items?: Value[] } | undefined)?.items)) throw gap('with a value that is no collection of texts or numbers');
    return itemsOf(value);
  }
  if (value === null && source === 'unknown') throw gap('with a null that is not from a variable');
  return source === 'collection' ? [] : undefined;
}

function singleText({ field, value, gap }: Comparing): Value {
  if (field.type !== 'string') throw gap(`with a single value on a field of the type ${field.type}`);
  if (value !== null && value.t !== 'String') throw gap(`with a single ${value.t}`);
  return value && string(trimmed(value.v, gap));
}

const negatedSingle = ({ gap }: Comparing) => (): never => { throw gap('with a single value under NOT'); };

function isIn(c: Comparing): Compared {
  const items = collectionOf(c);
  if (items) return listed(c, items);
  singleText(c);
  return { met: () => ({ kind: 'compare', path: [c.field.name], op: 'in', value: [] }), unmet: negatedSingle(c) };
}

function isNotIn(c: Comparing): Compared {
  const items = collectionOf(c);
  if (items) return swapped(listed(c, items));
  return { met: listed(c, [singleText(c)]).unmet, unmet: negatedSingle(c) };
}

export const LIST_AND_TEXT_FILTERS: Record<string, (c: Comparing) => Compared> = {
  Contains: textFilter((text) => `%${text}%`),
  StartsWith: textFilter((text) => `${text}%`),
  EndsWith: textFilter((text) => `%${text}`),
  In: isIn,
  NotIn: isNotIn,
};
