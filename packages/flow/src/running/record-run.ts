// Flow runner: running the record-triggered flows of one phase of a save, and which rows they fail.

import { copySObjectState, NotImplementedError, sobjectOf, type ApexObject, type RecordFlowFailure, type RecordFlowRun } from '@napex/apex-model';
import { compiledFlow, type Flows } from './compile.ts';
import type { Frame } from './compiled.ts';
import { recordFailure } from './fault.ts';
import { newFrame } from './frame.ts';
import type { FlowHost } from './host.ts';
import { inRunOrder, warnOfUnordered } from './order.ts';
import { advance } from './scheduler.ts';

function withCopy(record: ApexObject): ApexObject {
  const state = sobjectOf(record);
  return state ? { ...record, fields: new Map(record.fields), native: copySObjectState(state, (v) => v) } : record;
}

export function runRecordFlows(flows: Flows, host: FlowHost, run: RecordFlowRun): RecordFlowFailure[] {
  const defs = run.flows.map((name) => {
    const def = flows.get(name.toLowerCase());
    if (!def) throw new NotImplementedError(`flow ${name}: the project's source has no active flow of this name`, host.loc, 'project-data');
    return def;
  });
  const failed = new Map<number, RecordFlowFailure>();
  const ran: typeof defs = [];
  for (const def of inRunOrder(defs)) {
    const flow = compiledFlow(flows, def);
    const rowOf = new Map<Frame, number>();
    run.rows.forEach((row, i) => {
      if (flow.entry && !flow.entry.admits(host, run.object, row)) return;
      const copy = run.phase === 'after' && run.event !== 'delete';
      const record = copy ? withCopy(row.record) : row.record;
      rowOf.set(newFrame(host, flow, { record, prior: row.prior, recordWritable: run.phase === 'before' || copy, recordIsCopy: copy }), i);
    });
    if (!rowOf.size) continue;
    ran.push(def);
    const faults = new Map(advance([...rowOf.keys()], flow).map(({ frame, fault }) => [frame, fault]));
    for (const [frame, row] of rowOf) {
      const fault = faults.get(frame);
      const errors = fault ? [{ ...recordFailure(def.label ?? def.name, fault), fields: [] }] : [...(frame.customErrors?.values() ?? [])];
      if (errors.length) failed.set(row, { row, errors: [...(failed.get(row)?.errors ?? []), ...errors] });
    }
  }
  warnOfUnordered(run, ran, (message) => host.warn(message));
  return [...failed.values()].sort((a, b) => a.row - b.row);
}
