// EventBusSubscriber: one row per Apex trigger on a platform event of source, computed when the query runs (case tests/Tst_EventBusSubscriber); every query shape not built is a gap.

import { NotImplementedError, conjunction, integer, string, type NativeContext, type Query, type SObjectDescribe, type Value } from '@napex/plugin-api';
import { isEventObject } from './event-bus.ts';
import type { StoredRecord } from './org-store.ts';

/** The fields a row carries; the rest (Position, Tip, LastProcessed, ...) are not recorded. Id is not: its value is not recorded. */
const BUILT_FIELDS = new Set(['name', 'topic', 'type', 'retries', 'lasterror', 'status']);
/** The fields a query may filter on, with `=` joined by AND. */
const FILTERABLE_FIELDS = new Set(['name', 'topic', 'type']);

export const isEventBusSubscriber = (d: SObjectDescribe): boolean => d.name.toLowerCase() === 'eventbussubscriber';

/**
 * The EventBusSubscriber rows a query sees: one per Apex trigger on the `__e` object its Topic names, whether or not
 * anything was published. Retries 0, no LastError and Status Running hold before a delivery, after one, and after one in
 * which the trigger threw an exception that is not retried: Sb_Event_Trg always throws in the org, as its insert misses a
 * required field. A retried delivery cannot happen: EventBus.RetryableException is not built.
 * Nothing is stored. A query this cannot answer exactly raises a gap instead of returning fewer rows.
 */
export function subscriberRows(ctx: NativeContext, d: SObjectDescribe, q: Query): StoredRecord[] {
  const gap = (what: string) => new NotImplementedError(`EventBusSubscriber ${what}`, ctx.loc);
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
  const topic = ctx.sobject(topics[0]!);
  // A Topic no event of the schema has lists no row, as Sb_None__e in the case; nor do two different values ANDed with =.
  const lowerSet = (xs: string[]) => new Set(xs.map((x) => x.toLowerCase()));
  const names = lowerSet(filters.get('name') ?? []);
  if (!topic || !isEventObject(topic) || lowerSet(topics).size > 1 || names.size > 1) return [];
  const triggers = ctx.triggerNames(topic.name).filter((t) => !names.size || names.has(t.toLowerCase()));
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
