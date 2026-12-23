// The event bus: the write adapter for `__e` objects. It owns the queue of published events, their Ids and ReplayIds, and their delivery to the object's after insert triggers in a test (docs/explanation/design/tests.md, docs/explanation/design/saves.md).
// An event saved through the order of execution is queued, never stored in the org store. In a test it reaches the `__e` object's triggers at
// Test.getEventBus().deliver() and at Test.stopTest(), everything queued so far as one trigger event; events a trigger publishes wait for the
// next delivery. Outside a test (anonymous Apex) the org delivers them after the transaction, so the script sees no trigger effect (cases events/001-005).

import { randomUUID } from 'node:crypto';
import {
  datetimeValue,
  double,
  findField,
  getField,
  isPlatformEvent,
  nowMs,
  setField,
  sobjectOf,
  string,
  type ApexObject,
  type NativeContext,
  type SObjectDescribe,
  type SObjectState,
  type Value,
} from '@napex/plugin-api';
import { listOf } from './database-results.ts';
import { inTrigger } from './trigger.ts';
import { runningUserId } from './userinfo.ts';

interface EventState {
  /** Events published and not yet delivered, oldest first: copies, with the fields the platform sets. */
  queue: ApexObject[];
  /** Events published in the run: the last ReplayId. */
  published: number;
}

const KEY = { name: 'PlatformEvents' };
const eventState = (ctx: NativeContext): EventState => ctx.runState<EventState>(KEY, () => ({ queue: [], published: 0 }));

/** The events published and not yet delivered, oldest first. */
export const queuedEvents = (ctx: NativeContext): readonly ApexObject[] => eventState(ctx).queue;

/** Whether an object is a platform event: the `__e` objects take the event bus instead of the org store. */
export const isEventObject = (d: SObjectDescribe): boolean => isPlatformEvent(d);

/** An event's Id as the org writes it: `e00xx`, the count to ten digits, `AAA`. A result's is the event's place in its call, a trigger's key the ReplayId. */
const eventId = (n: number, prefix = 'e00'): string => `${prefix}xx${String(n).padStart(10, '0')}AAA`;

/** What the org answers a published event: a success that carries one error, OPERATION_ENQUEUED, whose message is an id of the request. */
export const enqueued = () => ({ code: 'OPERATION_ENQUEUED', message: randomUUID(), fields: [] as string[] });

/**
 * Queues an event for delivery and returns the Id the org gives it: its place in the call, `position` from 1 (case events/010).
 * The event the code holds gets its EventUuid and that Id, and keeps the UUID when it is published again (cases events/001, 007).
 */
export function enqueueEvent(ctx: NativeContext, event: ApexObject, position: number, now: Value): string {
  const state = eventState(ctx);
  const held = sobjectOf(event)!;
  const uuidField = findField(held.describe, 'EventUuid');
  const uuid = uuidField && getField(held, uuidField)?.t === 'String' ? (getField(held, uuidField) as { v: string }).v : randomUUID();
  if (uuidField) setField(held, uuidField, string(uuid));
  const id = eventId(position, held.describe.keyPrefix);
  held.eventId = id;
  const copy = ctx.copy({ t: 'Ref', v: event } as Value) as { v: ApexObject };
  const s = sobjectOf(copy.v)!;
  // The platform sets CreatedById to the user the code runs as, the runAs user inside runAs (case events/Tst_EventCreatedBy).
  const platformSet: [string, Value][] = [
    ['ReplayId', string(String(++state.published))],
    ['EventUuid', string(uuid)],
    ['CreatedDate', now ?? datetimeValue(nowMs())],
    ['CreatedById', string(runningUserId(ctx))],
  ];
  for (const [name, v] of platformSet) {
    const f = findField(s.describe, name);
    if (f) setField(s, f, v);
  }
  // The org hands a trigger its Number fields as Doubles: 1 prints as 1.0 (cases events/Tst_EventBus).
  for (const slot of s.fields.values()) {
    if (slot.value?.t === 'Integer' || slot.value?.t === 'Long') slot.value = double(Number(slot.value.v));
    else if (slot.value?.t === 'Decimal') slot.value = double(slot.value.v.toNumber());
  }
  state.queue.push(copy.v);
  return id;
}

/**
 * Delivers everything queued so far to the object's triggers as one trigger event. Each trigger is a subscriber of its own:
 * one that throws does not stop the next, and its exception is not raised (cases events/Tst_EventBus, tests/Tst_EventBusSubscriber).
 */
export function deliverEvents(ctx: NativeContext): void {
  const state = eventState(ctx);
  const queued = state.queue.splice(0);
  // Each type is delivered to its own triggers, in the order its first event was published (case events/Tst_EventBusTwoTypes).
  const byType = new Map<string, ApexObject[]>();
  for (const e of queued) {
    const name = sobjectOf(e)!.describe.name;
    byType.set(name, [...(byType.get(name) ?? []), e]);
  }
  for (const batch of byType.values()) deliverBatch(ctx, batch);
}

/** Delivers events of one type to the object's triggers as one trigger event. */
function deliverBatch(ctx: NativeContext, batch: ApexObject[]): void {
  const d = sobjectOf(batch[0]!)!.describe;
  const replayOf = (e: ApexObject): string => {
    const s: SObjectState = sobjectOf(e)!;
    const f = findField(d, 'ReplayId')!;
    return String(Number((getField(s, f) as { v: string }).v));
  };
  for (const e of batch) sobjectOf(e)!.readOnly = true;
  const news = listOf(ctx, d.name, batch.map((e) => ({ t: 'Ref', v: e }) as Value));
  const byKey = ctx.construct({ name: 'Map', args: [{ name: 'Id', args: [] }, { name: d.name, args: [] }] }, []);
  for (const e of batch) ctx.call(byKey, 'put', [string(eventId(Number(replayOf(e)), d.keyPrefix)), { t: 'Ref', v: e } as Value]);
  for (const trigger of ctx.triggerNames(d.name)) {
    inTrigger(ctx, { object: d.name, op: 'insert', before: false, newList: news, oldList: null, newMap: byKey, oldMap: null, size: batch.length }, () => ctx.runTriggers(d.name, 'after insert', trigger));
  }
}

/** The Id an event the code holds carries once published, or null: what a second insert of it is refused for. */
export const publishedId = (event: ApexObject): string | null => sobjectOf(event)?.eventId ?? null;
