// Platform events in Apex: EventBus.publish and Test.getEventBus().deliver (docs/explanation/design/tests.md, docs/explanation/design/saves.md; cases events/*).
// Publishing is a save through the order of execution; the queue, the Ids and the delivery are the event bus (event-bus.ts).

import { NotImplementedError, definePlugin, nullPointer, sobjectOf, type ApexObject, type NativeContext, type Value } from '@napex/plugin-api';
import { listOf, resultValue } from './database-results.ts';
import { deliverEvents } from './event-bus.ts';
import { save } from './order-of-execution/index.ts';

const eventsOf = (ctx: NativeContext, value: Value, isList: boolean): ApexObject[] => {
  if (value === null || value.t !== 'Ref') throw nullPointer();
  const items = isList ? (value.v.native as { items?: Value[] }).items : [value];
  if (!Array.isArray(items)) throw new NotImplementedError('EventBus.publish with a list of this kind', ctx.loc);
  return items.map((v) => {
    if (v === null || v.t !== 'Ref' || !sobjectOf(v.v)) throw new NotImplementedError('EventBus.publish with null in the list', ctx.loc);
    return v.v;
  });
};

/** EventBus.publish is an insert of the events that is not all or none and may publish an event again: the event bus is the write adapter of the save. */
function publish(ctx: NativeContext, value: Value, isList: boolean): Value[] {
  const events = eventsOf(ctx, value, isList);
  // A list of several types is published as runs of consecutive events of one type, each run a call of its own: an Id counts from 1 in its run (case events/Tst_EventBusTwoTypesIds).
  const runs: ApexObject[][] = [];
  for (const e of events) {
    const last = runs[runs.length - 1];
    if (last && sobjectOf(last[0]!)!.describe.name === sobjectOf(e)!.describe.name) last.push(e);
    else runs.push([e]);
  }
  return runs.flatMap((rows) => save(ctx, { verb: 'insert', rows, allOrNone: false, entry: 'eventBus' })).map((res) => resultValue(ctx, 'SaveResult', res));
}

export const eventsPlugin = definePlugin({
  name: 'stdlib/events',
  register(r) {
    r.defineClass('EventBus', {
      namespace: 'System',
      statics: {
        publish: [
          { params: ['SObject'], returns: 'Database.SaveResult', impl: (ctx, [event]) => publish(ctx, event ?? null, false)[0]! },
          { params: ['List<SObject>'], returns: 'List<Database.SaveResult>', impl: (ctx, [events]) => listOf(ctx, 'Database.SaveResult', publish(ctx, events ?? null, true)) },
        ],
      },
    });
    r.defineClass('TestBroker', {
      namespace: 'EventBus',
      instance: { deliver: { params: [], returns: 'void', impl: (ctx) => deliverEvents(ctx) } },
    });
    r.defineClass('Test', {
      namespace: 'System',
      statics: {
        getEventBus: { params: [], returns: 'EventBus.TestBroker', impl: (ctx) => ctx.newObject({ name: 'EventBus.TestBroker', args: [] }, {}) },
      },
    });
  },
});
