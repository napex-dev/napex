// Flow runner: the in-step scheduler, which advances the interviews of one save together so those that reach the same batch element are served by one call.

import { isWait, type Batch, type CompiledFlow, type Element, type Entry, type Frame, type Wait } from './compiled.ts';
import type { Fault } from './fault.ts';
import { NotImplementedError } from '@napex/plugin-api';

/** An element's step. In a census run (docs/explanation/design/tests.md) an element that met a Gap ends its interview. */
function runElement(iv: Running): ReturnType<Element['run']> {
  try {
    return iv.at!.run(iv.frame);
  } catch (err) {
    const census = iv.frame.ctx.census;
    if (!census || !(err instanceof NotImplementedError)) throw err;
    census.record(err, 'end-flow');
    return null;
  }
}

/** A batch's work. In a census run a batch that met a Gap does nothing, and its interviews go on. */
function performBatch(batch: Batch<any>, entries: Entry<any>[]): void {
  try {
    batch.perform(entries);
  } catch (err) {
    const census = entries[0]?.frame.ctx.census;
    if (!census || !(err instanceof NotImplementedError)) throw err;
    census.record(err, 'skip-batch');
  }
}

interface Running {
  frame: Frame;
  at: Element | null;
}

/** An interview that ended with a fault nothing handled. */
export interface Failure {
  frame: Frame;
  fault: Fault;
}

/**
 * Runs every interview to its end. Each interview runs element by element until it ends or waits at a batch element; then
 * the waiting ones are grouped by batch, each batch is performed once for all of its interviews, and they go on. The rounds
 * repeat until none is left, so interviews of one DML are always at the same element when a batch runs.
 *
 * An interview whose batch work faulted goes on at the element's fault connector with `$Flow.FaultMessage` set; with no
 * connector it ends and is returned as a failure (the others carry on).
 */
export function advance(frames: readonly Frame[], flow: CompiledFlow): Failure[] {
  const failures: Failure[] = [];
  let active: Running[] = frames.map((frame) => ({ frame, at: flow.start }));
  while (active.length) {
    const waiting = new Map<Batch<any>, { entries: Entry<any>[]; running: Running[]; waits: Wait<any>[] }>();
    for (const iv of active) {
      let wait: Wait<any> | undefined;
      while (iv.at && !wait) {
        const step = runElement(iv);
        if (step === null) iv.at = null;
        else if (isWait(step)) wait = step;
        else iv.at = step;
      }
      if (!wait) continue;
      let group = waiting.get(wait.batch);
      if (!group) waiting.set(wait.batch, (group = { entries: [], running: [], waits: [] }));
      group.entries.push({ frame: iv.frame, request: wait.request });
      group.running.push(iv);
      group.waits.push(wait);
    }
    active = [];
    for (const [batch, group] of waiting) {
      performBatch(batch, group.entries);
      group.running.forEach((iv, i) => {
        const { fault } = group.entries[i]!;
        const wait = group.waits[i]!;
        if (fault && wait.onFault === undefined) return void failures.push({ frame: iv.frame, fault });
        if (fault) iv.frame.faultMessage = fault.message;
        iv.at = fault ? wait.onFault! : wait.then;
        if (iv.at) active.push(iv);
      });
    }
  }
  return failures;
}
