// Order of execution, what happens once per call: the DML statement and its rows counted, the callout mark, the null and duplicate checks, the mixed DML check, and the trigger depth across nested saves.

import { ApexException, type NativeContext } from '@napex/plugin-api';
import { markDml } from '../callouts.ts';
import { isEventObject } from '../event-bus.ts';
import { countDml, countPublishImmediate } from '../limits.ts';
import { mixedDmlError } from '../mixed-dml.ts';
import { dmlException } from './exception.ts';
import { forgetFlowRuns } from './flow-recursion.ts';
import { idOf, sobject } from './rows.ts';
import type { RowResult, SaveRequest } from './types.ts';

const DEPTH = { name: 'SaveDepth' };

/**
 * What the org checks once for a call, before any row is saved: the call counts as one DML statement of its rows, a list
 * must not hold a record twice on insert or upsert, a delete takes only rows with an Id, and setup and data objects do not mix.
 * Returns the results of a call that a mixed DML refuses without all or none; throws for the rest.
 */
export function checkCall(ctx: NativeContext, { verb, rows, allOrNone }: SaveRequest): RowResult[] | null {
  // A publish of events that publish immediately counts apart from DML (case tests/Tst_PublishImmediateCount).
  if (rows.length && rows.every((r) => sobject(r).describe.publishImmediately)) countPublishImmediate(ctx, rows.length);
  else countDml(ctx, rows.length);
  // A DML with no rows is not DML to a callout; a failed one is (case tests/Tst_HttpDml).
  // Publishing an event is no work a callout waits for.
  if (rows.length && !rows.some((r) => isEventObject(sobject(r).describe))) markDml(ctx);
  if ((verb === 'insert' || verb === 'upsert') && rows.some((r, i) => rows.indexOf(r) !== i)) {
    throw new ApexException('System.ListException', 'Before Insert or Upsert list must not have two identically equal elements');
  }
  if (verb === 'delete') {
    rows.forEach((r, i) => {
      if (idOf(r) === null) throw new ApexException('System.ListException', `Invalid id at index ${i}: null`);
    });
  }
  // A record that already carries an error is saved as any other: the save does not read it (case dml/467).
  const mixed = mixedDmlError(ctx, rows);
  if (!mixed) return null;
  if (!allOrNone) return rows.map(() => ({ id: null, errors: [mixed] }));
  throw dmlException(ctx, verb, rows.map((r, index) => ({ ...mixed, index, id: idOf(r) })), rows);
}

/**
 * Runs a save one level deeper than the save that is running (a trigger's own DML saves from inside it). The trigger depth is
 * limited where triggers run (fire.ts), not here.
 */
export function nested<T>(ctx: NativeContext, run: () => T): T {
  const depth = ctx.runState(DEPTH, () => ({ level: 0 }));
  depth.level++;
  try {
    return run();
  } finally {
    depth.level--;
    if (!depth.level) forgetFlowRuns(ctx);
  }
}
