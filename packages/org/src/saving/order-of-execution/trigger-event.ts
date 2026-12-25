// A trigger event: the context its triggers share, and running them in load order (docs/explanation/design/saves.md).

import type { ApexObject, RunnableTrigger, TriggerFailure } from '@napex/apex-model';
import type { OrgRun, TriggerContext, TriggerOp } from '../../records/index.ts';

interface FiredEvent {
  object: string;
  op: TriggerOp;
  before: boolean;
  news: ApexObject[] | null;
  olds: ApexObject[] | null;
  newIds: string[] | null;
  oldIds: string[] | null;
}

function contextOf({ host }: OrgRun, { object, op, before, news, olds, newIds, oldIds }: FiredEvent, trigger: string): TriggerContext {
  const mapOf = (records: ApexObject[] | null, ids: string[] | null) => records && ids && host.mapOf(object, records.map((r, i) => [ids[i]!, r]));
  return {
    object,
    op,
    before,
    trigger,
    ids: new Set(oldIds ?? newIds),
    newList: news && host.listOf(object, news),
    oldList: olds && host.listOf(object, olds),
    newMap: mapOf(news, newIds),
    oldMap: mapOf(olds, oldIds),
    size: (news ?? olds)!.length,
  };
}

export function runTriggerEvent(run: OrgRun, triggers: readonly RunnableTrigger[], fired: FiredEvent, afterFailure: 'stop' | 'continue'): TriggerFailure | null {
  if (!triggers.length) return null;
  const context = contextOf(run, fired, triggers[0]!.name);
  run.saves.triggers.push(context);
  try {
    for (const trigger of triggers) {
      context.trigger = trigger.name;
      const failure = trigger.run();
      if (failure && afterFailure === 'stop') return failure;
    }
    return null;
  } finally {
    run.saves.triggers.pop();
  }
}
