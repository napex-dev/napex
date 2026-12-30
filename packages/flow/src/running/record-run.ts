// Flow runner: running the record-triggered flows of one phase of a save, and which rows they fail.

import { NotImplementedError, findField, getField, sobjectOf, type RecordFlowFailure, type RecordFlowRun } from '@napex/apex-model';
import { activeFlow, compiledFlow, type Flows } from './compile.ts';
import type { Frame } from './compiled.ts';
import { recordFailure } from './fault.ts';
import { withCopy } from '../resources/collections.ts';
import { newFrame } from './frame.ts';
import type { FlowHost } from './host.ts';
import { inRunOrder, warnOfUnordered } from './order.ts';
import { advance } from './scheduler.ts';

function repeatsOne({ object, rows }: RecordFlowRun, admitted: readonly number[]): boolean {
  const id = findField(object, 'Id');
  if (!id) return false;
  const ids = admitted.map((i) => getField(sobjectOf(rows[i]!.record)!, id)).map((v) => (v as { v: string } | null)?.v);
  return new Set(ids).size < ids.length;
}

export function runRecordFlows(flows: Flows, host: FlowHost, run: RecordFlowRun): RecordFlowFailure[] {
  const defs = run.flows.map((name) => activeFlow(flows, host, name));
  const failed = new Map<number, RecordFlowFailure>();
  const ran: typeof defs = [];
  for (const def of inRunOrder(defs)) {
    const flow = compiledFlow(flows, def);
    const rowOf = new Map<Frame, number>();
    run.rows.forEach((row, i) => {
      if (flow.entry && !flow.entry.admits(host, run.object, row)) return;
      const copy = run.phase === 'after' && run.event !== 'delete';
      const record = copy ? withCopy(row.record) : row.record;
      rowOf.set(newFrame(host, flow, { record, prior: row.prior, recordWritable: run.phase === 'before' || copy, recordIsCopy: copy, ...(run.phase === 'after' && { savedBeside: run.rows }) }), i);
    });
    if (!rowOf.size) continue;
    if (run.writesOneTwice && repeatsOne(run, [...rowOf.values()])) throw new NotImplementedError(`flow ${def.name}: a statement that writes one record twice`, host.loc);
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
