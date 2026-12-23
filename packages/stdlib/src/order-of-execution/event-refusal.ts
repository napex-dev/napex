// Order of execution, what the org refuses of an `__e` object before it counts the call: every verb but an insert, and an insert by the DML statement.

import { ApexException, NotImplementedError, type NativeContext } from '@napex/plugin-api';
import { isEventObject } from '../event-bus.ts';
import { sobject } from './rows.ts';
import type { SaveRequest } from './types.ts';

/**
 * An event is published, not saved: the `insert`, `update` and `delete` statements throw and name the async call to use (cases events/009, 010),
 * and so do `Database.update` and `Database.delete`. `Database.insert` and `EventBus.publish` publish it. Events mixed with other objects are a Gap.
 */
export function eventRefusal(ctx: NativeContext, { verb, rows, entry }: Pick<SaveRequest, 'verb' | 'rows' | 'allOrNone' | 'entry'>): void {
  const events = rows.filter((r) => isEventObject(sobject(r).describe));
  if (!events.length) return;
  if (events.length < rows.length) throw new NotImplementedError('DML on a list of events and other SObject types', ctx.loc);
  if (verb === 'update' || verb === 'delete' || (verb === 'insert' && entry === 'statement')) {
    throw new ApexException('System.DmlException', `Argument must be of internal sObject type. use ${verb}Async() or ${verb}Immediate() instead`);
  }
  if (verb !== 'insert') throw new NotImplementedError(`${verb} of an event`, ctx.loc);
}
