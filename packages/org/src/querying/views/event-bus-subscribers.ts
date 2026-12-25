// EventBusSubscriber: one row per Apex trigger on a platform event of source, computed when the query runs (case tests/Tst_EventBusSubscriber); every query shape not built is a gap.

import { ApexException, NotImplementedError, conjunction, integer, string, type Query, type SObjectDescribe, type Value, isPlatformEvent } from '@napex/apex-model';
import type { Asking } from '../querier.ts';
import type { StoredRecord } from '../../records/index.ts';

const BUILT_FIELDS = new Set(['name', 'topic', 'type', 'retries', 'lasterror', 'status']);
const FILTERABLE_FIELDS = new Set(['name', 'topic', 'type']);

export const isEventBusSubscriber = (d: SObjectDescribe): boolean => d.name.toLowerCase() === 'eventbussubscriber';

export function refuseSubscriberAggregate(at: Asking, q: Query): never {
  if (q.select.some((s) => s.kind === 'aggregate' && s.fn === 'count' && s.path.join('.').toLowerCase() === 'id')) {
    throw new ApexException('System.QueryException', 'field Id does not support aggregate operator COUNT');
  }
  throw new NotImplementedError('an aggregate query of EventBusSubscriber', at.loc);
}

export function subscriberRows(at: Asking, d: SObjectDescribe, q: Query): StoredRecord[] {
  const gap = (what: string) => new NotImplementedError(`EventBusSubscriber ${what}`, at.loc);
  const counting = q.select.some((s) => s.kind === 'count');
  for (const s of q.select) {
    if (s.kind === 'count') continue;
    if (s.kind !== 'field' || s.path.length !== 1 || s.toLabel) throw gap('selected other than as plain fields');
    if (!BUILT_FIELDS.has(s.path[0]!.toLowerCase())) throw gap(`.${s.path[0]}, whose value is not recorded`);
  }
  if (q.orderBy.length || q.groupBy || q.having || q.offset !== undefined || q.allRows) throw gap('with ORDER BY, GROUP BY, OFFSET or ALL ROWS');
  const filters = new Map<string, string[]>();
  for (const c of conjunction(q.where)) {
    const name = c.kind === 'compare' && c.path.length === 1 ? c.path[0]!.toLowerCase() : '';
    const value = c.kind === 'compare' ? c.value : null;
    if (c.kind !== 'compare' || c.op !== '=' || c.fn || c.toLabel || !FILTERABLE_FIELDS.has(name) || !isString(value))
      throw gap('filtered other than by Name, Topic and Type with = joined by AND');
    filters.set(name, [...(filters.get(name) ?? []), value.v]);
  }
  const types = filters.get('type') ?? [];
  if (!types.length || types.some((t) => t.toLowerCase() !== 'apextrigger')) throw gap('without Type = \'ApexTrigger\': other kinds of subscriber are not listed');
  const topics = filters.get('topic') ?? [];
  if (!topics.length) throw gap('without a Topic filter: subscribers of standard events and packages are not listed');
  if (topics.some((t) => !t.toLowerCase().endsWith('__e'))) throw gap('of a Topic that is not a custom platform event');
  const topic = at.sobject(topics[0]!);
  const lowerSet = (xs: string[]) => new Set(xs.map((x) => x.toLowerCase()));
  const names = lowerSet(filters.get('name') ?? []);
  if (!topic || !isPlatformEvent(topic) || lowerSet(topics).size > 1 || names.size > 1) return [];
  const triggers = at.run.host.triggerNames(topic.name).filter((t) => !names.size || names.has(t.toLowerCase()));
  if (triggers.length > 1 && !counting) throw gap('rows of several triggers, whose order in the org is not recorded');
  return triggers.map((t) => subscriberRow(d, t, topic.name));
}

function subscriberRow(d: SObjectDescribe, trigger: string, topic: string): StoredRecord {
  const values: [string, Value][] = [
    ['Name', string(trigger)],
    ['Topic', string(topic)],
    ['Type', string('ApexTrigger')],
    ['Retries', integer(0)],
    ['Status', string('Running')],
  ];
  return { id: '', describe: d, fields: new Map(values.map(([name, value]) => [name.toLowerCase(), { name, value }])), deleted: false };
}

const isString = (v: unknown): v is { t: 'String'; v: string } => !!v && typeof v === 'object' && (v as { t?: unknown }).t === 'String';
