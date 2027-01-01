// The flows an event triggers, in a test: for each flow a batch for each publisher, run as that user, undone and run again without the events that fail (docs/explanation/design/tests.md; cases events/Tst_EventFlow).

import { ApexException, NotImplementedError, findField, getField, leavable, orLeaveOut, sobjectOf, type ApexObject, type EventFlow, type SObjectDescribe } from '@napex/apex-model';
import type { DeliveryHost, FlowPort } from '../save-host.ts';
import { ownUserId, runAsUser, undoPoint, type OrgRun } from '../../records/index.ts';
import { stopAtFlow } from '../order-of-execution/unbuilt-automation.ts';

const LARGEST_BATCH = 450;

const flowNamed = (flow: string, d: SObjectDescribe): string => `event-triggered flow ${flow} on ${d.name}`;

export function startEventFlows(run: OrgRun, host: DeliveryHost, batch: readonly ApexObject[]): void {
  const d = sobjectOf(batch[0]!)!.describe;
  const orGap = (start: () => void) => {
    try {
      start();
    } catch (err) {
      if (!host.census || !(err instanceof NotImplementedError)) throw err;
      host.census.record(err, 'skip-phase');
    }
  };
  for (const { name } of d.eventProcesses ?? []) orGap(() => stopAtFlow(host, 'eventProcesses', name, d, batch.map((record) => ({ record }))));
  const flows = (d.eventFlows ?? []).filter(({ name }) => !host.leavesOut(leavable('Flow', name), () => true));
  const subscribers = [...host.triggers.on(d.name, 'after insert').map((t) => `trigger ${t.name}`), ...flows.map((f) => `flow ${f.name}`)];
  if (flows.length && subscribers.length > 1) host.warn(`${subscribers.join(', ')} run on ${d.name}: the org promises no order between them, and this run took them in this one`);
  if (flows.length) {
    orGap(() => {
      if (batch.length > LARGEST_BATCH) throw new NotImplementedError(`${batch.length} events of ${d.name} delivered to a flow at once`, host.loc);
      const waiting = [...run.events.subscribers].find(([, { held }]) => held.some((e) => sobjectOf(e)!.describe.name === d.name));
      if (waiting) throw new NotImplementedError(`event-triggered flows on ${d.name} beside the trigger ${waiting[0]}, which asks to be run again`, host.loc);
    });
  }
  for (const flow of flows) orGap(() => orLeaveOut(leavable('Flow', flow.name), () => runFlow(run, host, flow, d, batch)));
}

function runFlow(run: OrgRun, host: DeliveryHost, { name, asWorkflowUser }: EventFlow, d: SObjectDescribe, batch: readonly ApexObject[]): void {
  const { flows } = host;
  if (!flows) throw new NotImplementedError(flowNamed(name, d), host.loc);
  const byUser = new Map<string, ApexObject[]>();
  for (const event of batch) {
    const user = asWorkflowUser ? ownUserId(run) : publisherOf(host, d, event);
    byUser.set(user, [...(byUser.get(user) ?? []), event]);
  }
  for (const [user, events] of byUser) {
    host.freshStatics();
    runAsUser(run, user, () => runBatch(run, host, flows, name, d, events));
  }
}

function withoutId(run: OrgRun, event: ApexObject): ApexObject {
  const { v } = run.host.copy({ t: 'Ref', v: event }) as { v: ApexObject };
  delete sobjectOf(v)!.eventId;
  return v;
}

function publisherOf(host: DeliveryHost, d: SObjectDescribe, event: ApexObject): string {
  const f = findField(d, 'CreatedById');
  const id = f && getField(sobjectOf(event)!, f);
  if (id && 'v' in id && typeof id.v === 'string') return id.v;
  throw new NotImplementedError(`a flow on ${d.name} for an event with no CreatedById`, host.loc);
}

function runBatch(run: OrgRun, host: DeliveryHost, flows: FlowPort, flow: string, d: SObjectDescribe, batch: readonly ApexObject[]): void {
  for (let events = batch, again = false; events.length; again = true) {
    const before = undoPoint(run);
    let failed: ReadonlySet<number>;
    try {
      failed = new Set(flows.runOnEvents({ flow, events: events.map((e) => withoutId(run, e)) }));
    } catch (err) {
      if (!(err instanceof ApexException)) throw err;
      throw new NotImplementedError(`${flowNamed(flow, d)} that ends in ${err.type}`, host.loc);
    }
    if (!failed.size) return;
    if (again) throw new NotImplementedError(`${flowNamed(flow, d)}, in which more events fail when it runs again`, host.loc);
    before.refuse();
    events = events.filter((_, i) => !failed.has(i));
  }
}
