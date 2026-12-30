// The flows of `napex gaps`: the active ones a test can start that have a step which is not built, by the object and event whose save they stop, and the count of those that have none.

import { unbuiltSteps, type FlowDefinition, type UnbuiltStep } from '@napex/flow';

type FlowEvent = 'insert' | 'update' | 'delete' | 'publish';

interface BlockedFlows {
  object: string | null;
  event: FlowEvent | null;
  flows: { flow: string; steps: UnbuiltStep[] }[];
}

export interface FlowGaps {
  startable: number;
  built: number;
  blocked: BlockedFlows[];
  apart: { scheduled: string[]; screen: string[]; surveys: string[] };
}

const SAVED: Readonly<Record<string, readonly FlowEvent[]>> = { Create: ['insert'], Update: ['update'], CreateAndUpdate: ['insert', 'update'], Delete: ['delete'] };
const RECORD_TRIGGERS = new Set(['RecordBeforeSave', 'RecordAfterSave', 'RecordBeforeDelete']);

function apartAs({ processType, start }: FlowDefinition): keyof FlowGaps['apart'] | undefined {
  if (processType === 'Flow') return 'screen';
  if (processType === 'Survey') return 'surveys';
  return start.triggerType === 'Scheduled' ? 'scheduled' : undefined;
}

function startedBy({ processType, start }: FlowDefinition): readonly { object: string | null; event: FlowEvent | null }[] {
  if (processType !== undefined && processType !== 'AutoLaunchedFlow') return [];
  const { object = null, triggerType, recordTriggerType = '' } = start;
  if (triggerType === undefined) return [{ object: null, event: null }];
  if (triggerType === 'PlatformEvent') return [{ object, event: 'publish' }];
  if (!RECORD_TRIGGERS.has(triggerType)) return [];
  const events = triggerType === 'RecordBeforeDelete' ? SAVED.Delete! : SAVED[recordTriggerType] ?? [];
  return events.map((event) => ({ object, event }));
}

function mostBlockedFirst(groups: BlockedFlows[]): BlockedFlows[] {
  const ofObject = new Map<string | null, Set<string>>();
  for (const { object, flows } of groups) {
    const held = ofObject.get(object) ?? new Set();
    for (const { flow } of flows) held.add(flow);
    ofObject.set(object, held);
  }
  const blocked = (g: BlockedFlows) => (g.object === null ? 0 : ofObject.get(g.object)!.size);
  return groups.sort((a, b) => blocked(b) - blocked(a) || (a.object ?? '').localeCompare(b.object ?? '') || b.flows.length - a.flows.length || (a.event ?? '').localeCompare(b.event ?? ''));
}

export function findFlowGaps(flows: ReadonlyMap<string, FlowDefinition>): FlowGaps {
  const apart: FlowGaps['apart'] = { scheduled: [], screen: [], surveys: [] };
  const groups = new Map<string, BlockedFlows>();
  let startable = 0;
  let built = 0;
  for (const def of [...flows.values()].sort((a, b) => a.name.localeCompare(b.name))) {
    if (def.status !== 'Active') continue;
    const kind = apartAs(def);
    if (kind) {
      apart[kind].push(def.name);
      continue;
    }
    const starts = startedBy(def);
    if (!starts.length) continue;
    startable++;
    const steps = unbuiltSteps(flows, def);
    if (!steps.length) {
      built++;
      continue;
    }
    for (const { object, event } of starts) {
      const key = `${object?.toLowerCase()} ${event}`;
      const group = groups.get(key) ?? { object, event, flows: [] };
      groups.set(key, group);
      group.flows.push({ flow: def.name, steps });
    }
  }
  return { startable, built, blocked: mostBlockedFirst([...groups.values()]), apart };
}
