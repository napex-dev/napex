// Flow runner: the slot of a run that holds a flow resource, for a reader or a writer that knows its kind.

import type { Build } from '../running/compiled.ts';
import type { FlowResource } from './flow-reference.ts';

export function slotHolding(b: Build, resource: FlowResource | undefined): number | undefined {
  switch (resource?.kind) {
    case 'variable':
      return b.slotOf(resource.variable.name);
    case 'loop item':
    case 'found records':
    case 'created id':
      return b.slotOf(resource.element.name);
    case 'outcome':
      return b.outcomeSlot(resource.outcome);
    default:
      return undefined;
  }
}
