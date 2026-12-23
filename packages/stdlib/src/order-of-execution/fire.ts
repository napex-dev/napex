// Order of execution: running an object's Apex triggers for one event, with the context Trigger.new and the rest read (docs/explanation/design/saves.md).

import { ref, string, type ApexObject, type NativeContext, type SObjectDescribe } from '@napex/plugin-api';
import { listOf } from '../database-results.ts';
import { fillFormulas } from '../formula.ts';
import { inTrigger, runningTriggers } from '../trigger.ts';
import { idOf, sobject } from './rows.ts';
import type { RowError, RowKind } from './types.ts';

const EVENT_NAME: Record<RowKind, string> = { insert: 'Insert', update: 'Update', delete: 'Delete', undelete: 'Undelete' };

/**
 * Runs the object's triggers for an event with its context. A trigger's
 * uncaught exception fails every row of the event (cases triggers/009-011).
 */
export function fire(ctx: NativeContext, d: SObjectDescribe, op: RowKind, before: boolean, news: ApexObject[] | null, olds: ApexObject[] | null): RowError | null {
  // An object with nothing on this event runs nothing: no Apex lists are built for it.
  if (!ctx.hasTriggers(d.name, `${before ? 'before' : 'after'} ${op}`)) return null;
  const tooDeep = refuseTooDeep(ctx, d, op, before);
  if (tooDeep) return tooDeep;
  // A trigger sees the formula fields of its records, computed from their values as they stand: before insert too, and Trigger.old by its own values (case triggers/058).
  for (const rec of [...(news ?? []), ...(olds ?? [])]) fillFormulas(ctx, sobject(rec), true);
  const list = (recs: ApexObject[] | null) => (recs ? listOf(ctx, d.name, recs.map(ref)) : null);
  const map = (recs: ApexObject[] | null) => {
    if (!recs) return null;
    const m = ctx.construct({ name: 'Map', args: [{ name: 'Id', args: [] }, { name: d.name, args: [] }] }, []);
    for (const r of recs) ctx.call(m, 'put', [string(idOf(r)!), ref(r)]);
    return m;
  };
  const failure = inTrigger(
    ctx,
    {
      object: d.name,
      op,
      before,
      newList: list(news),
      oldList: list(olds),
      // Before insert, the new records have no Ids yet (case triggers/001).
      newMap: before && op === 'insert' ? null : map(news),
      oldMap: map(olds),
      size: (news ?? olds)!.length,
    },
    () => (before && op === 'delete' ? runBeforeDelete(ctx, d, new Set(olds!.map((r) => idOf(r)!))) : ctx.runTriggers(d.name, `${before ? 'before' : 'after'} ${op}`)),
  );
  if (!failure) return null;
  // A refusal that already wrapped a chain's failure is reported unchanged by every trigger above it (case triggers/023).
  if (typeof failure.chain === 'object') return { ...failure.chain, chain: failure.chain };
  const message = `${failure.trigger}: execution of ${before ? 'Before' : 'After'}${EVENT_NAME[op]}\n\ncaused by: ${failure.message}\n\n${failure.stackTrace}`;
  const refusal: RowError = { code: 'CANNOT_INSERT_UPDATE_ACTIVATE_ENTITY', message, fields: [] };
  // The one that wraps the save the depth refused is the one the frames above pass on.
  return failure.chain === 'depth' ? { ...refusal, chain: { ...refusal } } : refusal;
}

const DELETING = { name: 'DeletingRecords' };

/** The records whose before delete triggers are running, outermost first, with those triggers. */
const deleting = (ctx: NativeContext) => ctx.runState(DELETING, () => [] as { ids: ReadonlySet<string>; trigger: string }[]);

/** Runs the before delete triggers one by one, noting which is running on which records. */
function runBeforeDelete(ctx: NativeContext, d: SObjectDescribe, ids: ReadonlySet<string>) {
  for (const trigger of ctx.triggerNames(d.name, 'before delete')) {
    deleting(ctx).push({ ids, trigger });
    try {
      const failure = ctx.runTriggers(d.name, 'before delete', trigger);
      if (failure) return failure;
    } finally {
      deleting(ctx).pop();
    }
  }
  return null;
}

/** The refusal of a delete of a record from inside its own before delete trigger, however far inside (case dml/465), or null. */
export function selfDeleteRefusal(ctx: NativeContext, id: string): RowError | null {
  const running = deleting(ctx).find((c) => c.ids.has(id));
  if (!running) return null;
  return { code: 'SELF_REFERENCE_FROM_TRIGGER', message: `Object (id = ${id.slice(0, 15)}) is currently in trigger ${running.trigger}, therefore it cannot recursively delete itself`, fields: [] };
}

/** The deepest a chain of triggers may go: each trigger's own DML runs the triggers of its records one level deeper (case triggers/023). */
const MAX_TRIGGER_DEPTH = 16;

/**
 * The save whose triggers would run past the depth fails before any of them runs, naming the first trigger of the event and the events
 * running now, outermost first (case triggers/023).
 */
function refuseTooDeep(ctx: NativeContext, d: SObjectDescribe, op: RowKind, before: boolean): RowError | null {
  const running = runningTriggers(ctx);
  if (running.length < MAX_TRIGGER_DEPTH) return null;
  const [trigger] = ctx.triggerNames(d.name, `${before ? 'before' : 'after'} ${op}`);
  const lines = running.map((c) => `${c.object.replace(/__c$/i, '')} trigger event ${c.before ? 'Before' : 'After'}${EVENT_NAME[c.op]}`);
  return { code: 'CANNOT_INSERT_UPDATE_ACTIVATE_ENTITY', message: `${trigger}: maximum trigger depth exceeded\n${lines.join('\n')}`, fields: [], chain: 'depth' };
}

/** The error an `addError` on a trigger record refuses its row with. */
export function addedError(rec: ApexObject | undefined): RowError | null {
  const e = rec ? sobject(rec).errors?.[0] : undefined;
  return e ? { code: 'FIELD_CUSTOM_VALIDATION_EXCEPTION', message: e.message, fields: e.fields } : null;
}
