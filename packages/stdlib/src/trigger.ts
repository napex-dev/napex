// Trigger context (docs/explanation/design/saves.md, cases triggers/*): what `Trigger.new` and the
// rest return while a trigger runs. DML (database.ts) sets the context up and
// runs the triggers through NativeContext.runTriggers.

import { boolean, definePlugin, integer, type NativeContext, type NativeProperty, type Value } from '@napex/plugin-api';

export type TriggerOp = 'insert' | 'update' | 'delete' | 'undelete';

/** One trigger event's context: Trigger.new, Trigger.old and their maps are made once per event. */
export interface TriggerContext {
  /** The API name of the object the trigger is on. */
  object: string;
  op: TriggerOp;
  before: boolean;
  newList: Value;
  oldList: Value;
  newMap: Value;
  oldMap: Value;
  size: number;
}

/** The run-state key of the trigger contexts, innermost last: DML in a trigger fires triggers of its own. */
const CONTEXTS = { name: 'TriggerContexts' };

const contexts = (ctx: NativeContext) => ctx.runState(CONTEXTS, () => [] as TriggerContext[]);

/** The trigger events running now, outermost first: a trigger's own DML runs the triggers of its records one level deeper. */
export const runningTriggers = (ctx: NativeContext): readonly TriggerContext[] => contexts(ctx);

/** Runs `fn` with `c` as the trigger context. */
export function inTrigger<T>(ctx: NativeContext, c: TriggerContext, fn: () => T): T {
  const stack = contexts(ctx);
  stack.push(c);
  try {
    return fn();
  } finally {
    stack.pop();
  }
}

const OPERATIONS = ['BEFORE_INSERT', 'BEFORE_UPDATE', 'BEFORE_DELETE', 'AFTER_INSERT', 'AFTER_UPDATE', 'AFTER_DELETE', 'AFTER_UNDELETE'];

/** A property of the current trigger context. Outside a trigger every one is null, except isExecuting (case triggers/015). */
const prop = (type: string, get: (c: TriggerContext, ctx: NativeContext) => Value): NativeProperty => ({
  type,
  get: (ctx) => {
    const c = contexts(ctx).at(-1);
    return c ? get(c, ctx) : null;
  },
});

export const triggerPlugin = definePlugin({
  name: 'stdlib/trigger',
  register(r) {
    r.defineClass('TriggerOperation', { namespace: 'System', enumValues: OPERATIONS });
    r.defineClass('Trigger', {
      namespace: 'System',
      properties: {
        new: prop('List<SObject>', (c) => c.newList),
        old: prop('List<SObject>', (c) => c.oldList),
        newMap: prop('Map<Id, SObject>', (c) => c.newMap),
        oldMap: prop('Map<Id, SObject>', (c) => c.oldMap),
        isBefore: prop('Boolean', (c) => boolean(c.before)),
        isAfter: prop('Boolean', (c) => boolean(!c.before)),
        isInsert: prop('Boolean', (c) => boolean(c.op === 'insert')),
        isUpdate: prop('Boolean', (c) => boolean(c.op === 'update')),
        isDelete: prop('Boolean', (c) => boolean(c.op === 'delete')),
        isUndelete: prop('Boolean', (c) => boolean(c.op === 'undelete')),
        size: prop('Integer', (c) => integer(c.size)),
        operationType: prop('System.TriggerOperation', (c, ctx) => ctx.enumValue('TriggerOperation', `${c.before ? 'BEFORE' : 'AFTER'}_${c.op.toUpperCase()}`)),
        isExecuting: { type: 'Boolean', get: (ctx) => boolean(contexts(ctx).length > 0) },
      },
    });
  },
});
