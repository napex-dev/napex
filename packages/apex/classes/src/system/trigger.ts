// Trigger context: what Trigger.new and the other context variables return while a trigger runs (cases triggers/*).
import { boolean, defineNativeClasses, integer, type NativeContext, type NativeProperty, type Value } from '@napex/apex-model';
import { type TriggerContext, runningTrigger } from '@napex/org/records';
import { orgRun } from '../apex-host/index.ts';

const OPERATIONS = ['BEFORE_INSERT', 'BEFORE_UPDATE', 'BEFORE_DELETE', 'AFTER_INSERT', 'AFTER_UPDATE', 'AFTER_DELETE', 'AFTER_UNDELETE'];

const prop = (type: string, get: (c: TriggerContext, ctx: NativeContext) => Value): NativeProperty => ({
  type,
  get: (ctx) => {
    const c = runningTrigger(orgRun(ctx));
    return c ? get(c, ctx) : null;
  },
});

export const triggerClasses = defineNativeClasses({
  name: 'apex-classes/trigger',
  register(r) {
    r.defineClass('TriggerOperation', { namespace: 'System', enumValues: OPERATIONS });
    r.defineClass('System.TriggerContext', { aliases: ['TriggerContext'], notConstructible: true, documentedMethods: [], getters: {} });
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
        isExecuting: { type: 'Boolean', get: (ctx) => boolean(runningTrigger(orgRun(ctx)) !== undefined) },
      },
    });
  },
});
