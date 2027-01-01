// The save's ports for tests: an in-memory org run over the stated objects, and triggers given as functions.

import { copySObjectState, sobjectOf, unreadSettings, type ApexObject, type AsyncKind, type RunnableTrigger, type SObjectDescribe, type TriggerEvent, type TriggerFailure, type Value } from '@napex/apex-model';
import { itemsOf, mapEntriesOf } from '@napex/apex-values';
import { formulaHost } from '../src/formulas/index.ts';
import { createOrgRun, runningTrigger, type OrgRun } from '../src/records/index.ts';
import type { DeliveryHost, SaveHost } from '../src/saving/index.ts';
import { automatedProcessRow, fakeOrgHost, userObject } from './org-host.ts';

interface Seen {
  event: TriggerEvent;
  news: ApexObject[];
  olds: ApexObject[];
  newMap: Map<string, ApexObject> | null;
  oldMap: Map<string, ApexObject> | null;
}

export type Trigger = (seen: Seen) => TriggerFailure | void;

const recordOf = (v: Value): ApexObject => (v as { v: ApexObject }).v;
const recordsIn = (list: Value): ApexObject[] => (itemsOf(list) ?? []).map(recordOf);
const recordsById = (map: Value) => map && new Map(mapEntriesOf(map)!.map(([id, r]) => [(id as { v: string }).v, recordOf(r)]));

function seenIn(run: OrgRun): Seen {
  const c = runningTrigger(run)!;
  return { event: `${c.before ? 'before' : 'after'} ${c.op}`, news: recordsIn(c.newList), olds: recordsIn(c.oldList), newMap: recordsById(c.newMap), oldMap: recordsById(c.oldMap) };
}

export function fakeHost(objectsOfTheTest: SObjectDescribe[], triggers: Record<string, Trigger | Record<string, Trigger>> = {}, stated: Partial<SaveHost & DeliveryHost> = {}) {
  const objects = [...objectsOfTheTest, userObject];
  const byName = new Map(objects.map((d) => [d.name.toLowerCase(), d]));
  const sobject = (name: string) => byName.get(name.toLowerCase());
  const copy = (v: Value) => ({ t: 'Ref', v: { type: (v as { v: ApexObject }).v.type, fields: new Map(), native: copySObjectState(sobjectOf((v as { v: ApexObject }).v)!, (x) => x) } }) as Value;
  const orgHost = fakeOrgHost({ objects, copy, orgData: () => [automatedProcessRow] });
  const run = createOrgRun(orgHost);
  const triggersOn = (object: string): RunnableTrigger[] => {
    const stated = triggers[object] ?? {};
    const named = typeof stated === 'function' ? { [`${object}_Trg`]: stated } : stated;
    return Object.entries(named).map(([name, body]) => ({ name, run: () => body(seenIn(run)) ?? null }));
  };
  const host: SaveHost & DeliveryHost = {
    run,
    loc: undefined as unknown as SaveHost['loc'],
    caller: { loc: undefined as unknown as SaveHost['loc'], classSharing: () => 'without', callerApiVersion: () => undefined, equals: (a, b) => a === b },
    formulas: formulaHost(run, {} as Parameters<typeof formulaHost>[1]),
    triggers: { on: triggersOn },
    flows: undefined,
    sobject,
    orgSettings: unreadSettings,
    orgHolds: () => false,
    runningTest: () => false,
    hidesFields: () => false,
    leavesOut: () => false,
    freshStatics: () => {},
    warn: () => {},
    textOf: orgHost.textOf,
    equals: (a, b) => a === b,
    ...stated,
  };
  const queued = () => run.jobs.queue.map((job) => job.kind);
  const enqueue = (kind: AsyncKind) => void run.jobs.queue.push({ kind, seq: run.jobs.seq++ });
  return { host, queued, enqueue };
}
