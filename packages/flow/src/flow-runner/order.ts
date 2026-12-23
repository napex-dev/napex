// Flow runner: the order the flows of one object and trigger type run in (docs/explanation/design/saves.md).

import type { FlowDefinition } from '@napex/mirror';

/** 0 for trigger orders 1 to 1,000, 1 for a flow without one, 2 for 1,001 to 2,000. */
const group = (def: FlowDefinition): number => (def.start.triggerOrder === undefined ? 1 : def.start.triggerOrder <= 1000 ? 0 : 2);

const apiName = (def: FlowDefinition): string => def.name.toLowerCase();

/**
 * The flows in the order they run: trigger order 1 to 1,000 ascending, then the flows without a trigger order, then 1,001 to 2,000
 * ascending; ties by API name. The org orders the middle group by activation date, which source does not hold, so Napex orders it by
 * API name: a flow whose order matters needs a trigger order.
 */
export function inRunOrder(defs: readonly FlowDefinition[]): FlowDefinition[] {
  return [...defs].sort((a, b) => group(a) - group(b) || (a.start.triggerOrder ?? 0) - (b.start.triggerOrder ?? 0) || (apiName(a) < apiName(b) ? -1 : apiName(a) > apiName(b) ? 1 : 0));
}
