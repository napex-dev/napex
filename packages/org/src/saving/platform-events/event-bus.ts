// The event bus: the write adapter for `__e` objects, owning the publish queue, event Ids and ReplayIds, and delivery to after insert triggers in a test (docs/explanation/design/saves.md).
import type { TriggerPort } from '../save-host.ts';
import { randomUUID } from 'node:crypto';
import {
  datetimeValue,
  double,
  findField,
  getField,
  nowMs,
  setField,
  sobjectOf,
  string,
  type ApexObject,
  type SObjectState,
  type Value,
} from '@napex/apex-model';
import { inJobLimits, type OrgRun, runningUserId } from '../../records/index.ts';
import { runTriggerEvent } from '../order-of-execution/trigger-event.ts';

export const queuedEvents = (run: OrgRun): readonly ApexObject[] => run.events.queue;

export function unrunEvents(run: OrgRun): string[] {
  const names = new Set(queuedEvents(run).map((e) => sobjectOf(e)!.describe.name));
  return [...names].map((name) => `${name} was published; its triggers and flows do not run in a component preview`);
}

const eventId = (n: number, prefix = 'e00'): string => `${prefix}xx${String(n).padStart(10, '0')}AAA`;

export const enqueued = () => ({ code: 'OPERATION_ENQUEUED', message: randomUUID(), fields: [] as string[] });

export function enqueueEvent(run: OrgRun, event: ApexObject, position: number, now: Value): string {
  const state = run.events;
  const held = sobjectOf(event)!;
  const uuidField = findField(held.describe, 'EventUuid');
  const uuid = uuidField && getField(held, uuidField)?.t === 'String' ? (getField(held, uuidField) as { v: string }).v : randomUUID();
  if (uuidField) setField(held, uuidField, string(uuid));
  const id = eventId(position, held.describe.keyPrefix);
  held.eventId = id;
  const copy = run.host.copy({ t: 'Ref', v: event } as Value) as { v: ApexObject };
  const s = sobjectOf(copy.v)!;
  const platformSet: [string, Value][] = [
    ['ReplayId', string(String(++state.published))],
    ['EventUuid', string(uuid)],
    ['CreatedDate', now ?? datetimeValue(nowMs())],
    ['CreatedById', string(runningUserId(run))],
  ];
  for (const [name, v] of platformSet) {
    const f = findField(s.describe, name);
    if (f) setField(s, f, v);
  }
  for (const slot of s.fields.values()) {
    if (slot.value?.t === 'Integer' || slot.value?.t === 'Long') slot.value = double(Number(slot.value.v));
    else if (slot.value?.t === 'Decimal') slot.value = double(slot.value.v.toNumber());
  }
  state.queue.push(copy.v);
  return id;
}

export function deliverEvents(run: OrgRun, triggers: TriggerPort): void {
  const queued = run.events.queue.splice(0);
  const byType = new Map<string, ApexObject[]>();
  for (const e of queued) {
    const name = sobjectOf(e)!.describe.name;
    byType.set(name, [...(byType.get(name) ?? []), e]);
  }
  for (const batch of byType.values()) inJobLimits(run, () => deliverBatch(run, triggers, batch), true);
}

function deliverBatch(run: OrgRun, triggers: TriggerPort, batch: ApexObject[]): void {
  const d = sobjectOf(batch[0]!)!.describe;
  const replayOf = (e: ApexObject): string => {
    const s: SObjectState = sobjectOf(e)!;
    const f = findField(d, 'ReplayId')!;
    return String(Number((getField(s, f) as { v: string }).v));
  };
  for (const e of batch) sobjectOf(e)!.readOnly = true;
  const newIds = batch.map((e) => eventId(Number(replayOf(e)), d.keyPrefix));
  runTriggerEvent(run, triggers.on(d.name, 'after insert'), { object: d.name, op: 'insert', before: false, news: batch, olds: null, newIds, oldIds: null }, 'continue');
}

export const publishedId = (event: ApexObject): string | null => sobjectOf(event)?.eventId ?? null;
