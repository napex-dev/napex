// Record-triggered flows from flow definitions: the active before-save, after-save and before-delete flows of an object, and the saves each runs on (docs/explanation/design/saves.md).

import type { FlowDefinition } from './flow-definitions.ts';
import type { RecordFlow } from '@napex/plugin-api';
import { qualify } from './namespace.ts';
import { byName } from './rules.ts';

const PHASES: Record<string, RecordFlow['phase']> = { RecordBeforeSave: 'before', RecordBeforeDelete: 'before', RecordAfterSave: 'after' };
const EVENTS: Record<string, RecordFlow['on']> = { Create: ['insert'], Update: ['update'], CreateAndUpdate: ['insert', 'update'], Delete: ['delete'] };

/** The active record-triggered flows of a folder's flow definitions, by the object they start on. A flow that is not active, is not record-triggered, or starts on a schedule or an event is left out. */
export function recordFlowsOf(definitions: ReadonlyMap<string, FlowDefinition>, namespace?: string): Map<string, RecordFlow[]> {
  const out = new Map<string, RecordFlow[]>();
  for (const flow of definitions.values()) {
    if (flow.status !== 'Active') continue;
    const { start } = flow;
    const phase = PHASES[start.triggerType ?? ''];
    if (!phase || !start.object) continue;
    // A before-delete flow has no record trigger type: it runs on delete.
    const on = start.triggerType === 'RecordBeforeDelete' ? ['delete' as const] : EVENTS[start.recordTriggerType ?? ''];
    if (!on) continue;
    const key = qualify(namespace, start.object);
    out.set(key, byName([...(out.get(key) ?? []), { name: flow.name, phase, on }]));
  }
  return out;
}
