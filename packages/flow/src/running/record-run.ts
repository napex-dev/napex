// Flow runner: running the record-triggered flows of one phase of a save, and which rows they fail.

import type { FlowDefinition } from '@napex/schema';
import { leavable, NotImplementedError, orLeaveOut, repeatsAnId, type RecordFlowFailure, type RecordFlowRow, type RecordFlowRun } from '@napex/apex-model';
import { activeFlow, compiledFlow, type Flows } from './compile.ts';
import type { CompiledFlow, Frame } from './compiled.ts';
import { recordFailure } from './fault.ts';
import { withCopy } from '../resources/collections.ts';
import { newFrame } from './frame.ts';
import type { FlowHost } from './host.ts';
import { inRunOrder, warnOfUnordered } from './order.ts';
import { advance } from './scheduler.ts';

const admits = (host: FlowHost, { entry }: CompiledFlow, { object }: RecordFlowRun, row: RecordFlowRow): boolean => !entry || entry.admits(host, object, row);

export function runRecordFlows(flows: Flows, host: FlowHost, run: RecordFlowRun): RecordFlowFailure[] {
  const defs = run.flows.map((name) => activeFlow(flows, host, name));
  const failed = new Map<number, RecordFlowFailure>();
  const ran: typeof defs = [];
  const start = (def: FlowDefinition): void => {
    const flow = compiledFlow(flows, def);
    const rowOf = new Map<Frame, number>();
    run.rows.forEach((row, i) => {
      if (!admits(host, flow, run, row)) return;
      const copy = run.phase === 'after' && run.event !== 'delete';
      const record = copy ? withCopy(row.record) : row.record;
      rowOf.set(newFrame(host, flow, { record, prior: row.prior, recordWritable: run.phase === 'before' || copy, recordIsCopy: copy, ...(run.phase === 'after' && { savedBeside: run.rows }) }), i);
    });
    if (!rowOf.size) return;
    if (run.writesOneTwice && repeatsAnId([...rowOf.values()].map((i) => run.rows[i]!.record))) throw new NotImplementedError(`flow ${def.name}: a statement that writes one record twice`, host.loc);
    ran.push(def);
    const faults = new Map(advance([...rowOf.keys()], flow).map(({ frame, fault }) => [frame, fault]));
    for (const [frame, row] of rowOf) {
      const fault = faults.get(frame);
      const errors = fault ? [{ ...recordFailure(def.label ?? def.name, fault), fields: [] }] : [...(frame.customErrors?.values() ?? [])];
      if (errors.length) failed.set(row, { row, errors: [...(failed.get(row)?.errors ?? []), ...errors] });
    }
  };
  for (const def of inRunOrder(defs)) {
    const what = leavable('Flow', def.name);
    if (host.leavesOut(what, () => run.rows.some((row) => admits(host, compiledFlow(flows, def), run, row)))) continue;
    orLeaveOut(what, () => start(def));
  }
  warnOfUnordered(run, ran, (message) => host.warn(message));
  return [...failed.values()].sort((a, b) => a.row - b.row);
}
