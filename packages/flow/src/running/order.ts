// Flow runner: the order the flows of one object and trigger type run in (docs/explanation/design/saves.md).

import type { FlowDefinition } from '@napex/schema';
import type { RecordFlowRun } from '@napex/apex-model';

const group = (def: FlowDefinition): number => (def.start.triggerOrder === undefined ? 1 : def.start.triggerOrder <= 1000 ? 0 : 2);

const apiName = (def: FlowDefinition): string => def.name.toLowerCase();

export function inRunOrder(defs: readonly FlowDefinition[]): FlowDefinition[] {
  return [...defs].sort((a, b) => group(a) - group(b) || (a.start.triggerOrder ?? 0) - (b.start.triggerOrder ?? 0) || (apiName(a) < apiName(b) ? -1 : apiName(a) > apiName(b) ? 1 : 0));
}

export function warnOfUnordered(run: RecordFlowRun, ran: readonly FlowDefinition[], warn: (message: string) => void): void {
  const names = ran.filter((def) => def.start.triggerOrder === undefined).map((def) => def.name);
  if (names.length < 2) return;
  const listed = `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
  warn(`flows ${listed} run ${run.phase} ${run.event === 'delete' ? 'delete' : 'save'} on ${run.object.name}: they have no trigger order, so the org runs them by activation date, which source does not hold, and this run took them by API name. Give each a trigger order`);
}
