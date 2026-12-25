// Platform events in Apex: EventBus.publish and Test.getEventBus().deliver (docs/explanation/design/saves.md; cases events/*).
import { orgRun, saveHost } from '../apex-host/index.ts';
import { resultValue } from '../database/database-results.ts';
import { NotImplementedError, defineNativeClasses, nullPointer, sobjectOf, type ApexObject, type NativeContext, type Value } from '@napex/apex-model';
import { deliverEvents, save } from '@napex/org/saving';

const eventsOf = (ctx: NativeContext, value: Value, isList: boolean): ApexObject[] => {
  if (value === null || value.t !== 'Ref') throw nullPointer();
  const items = isList ? ctx.items(value) : [value];
  if (!items) throw new NotImplementedError('EventBus.publish with a list of this kind', ctx.loc);
  return items.map((v) => {
    if (v === null || v.t !== 'Ref' || !sobjectOf(v.v)) throw new NotImplementedError('EventBus.publish with null in the list', ctx.loc);
    return v.v;
  });
};

function publish(ctx: NativeContext, value: Value, isList: boolean): Value[] {
  const events = eventsOf(ctx, value, isList);
  const runs: ApexObject[][] = [];
  for (const e of events) {
    const last = runs[runs.length - 1];
    if (last && sobjectOf(last[0]!)!.describe.name === sobjectOf(e)!.describe.name) last.push(e);
    else runs.push([e]);
  }
  return runs.flatMap((rows) => save(saveHost(ctx), { verb: 'insert', rows, allOrNone: false, entry: 'eventBus' })).map((res) => resultValue(ctx, 'SaveResult', res));
}

export const eventsClasses = defineNativeClasses({
  name: 'apex-classes/events',
  register(r) {
    r.defineClass('EventBus', {
      namespace: 'System',
      statics: {
        publish: [
          { params: ['SObject'], returns: 'Database.SaveResult', impl: (ctx, [event]) => publish(ctx, event ?? null, false)[0]! },
          { params: ['List<SObject>'], returns: 'List<Database.SaveResult>', impl: (ctx, [events]) => ctx.listOf('Database.SaveResult', publish(ctx, events ?? null, true)) },
        ],
      },
    });
    r.defineClass('TestBroker', {
      namespace: 'EventBus',
      instance: { deliver: { params: [], returns: 'void', impl: (ctx) => deliverEvents(orgRun(ctx), saveHost(ctx).triggers) } },
    });
    r.defineClass('Test', {
      namespace: 'System',
      statics: {
        getEventBus: { params: [], returns: 'EventBus.TestBroker', impl: (ctx) => ctx.newObject({ name: 'EventBus.TestBroker', args: [] }, {}) },
      },
    });
  },
});
