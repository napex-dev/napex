// Order of execution, what the org refuses of an `__e` object before it counts the call: every verb but an insert, and an insert by the DML statement.

import type { SaveHost } from '../save-host.ts';
import { ApexException, NotImplementedError, isPlatformEvent } from '@napex/apex-model';
import { sobject } from './rows.ts';
import type { SaveRequest } from './types.ts';

export function eventRefusal(host: Pick<SaveHost, 'loc'>, { verb, rows, entry }: Pick<SaveRequest, 'verb' | 'rows' | 'allOrNone' | 'entry'>): void {
  const events = rows.filter((r) => isPlatformEvent(sobject(r).describe));
  if (!events.length) return;
  if (events.length < rows.length) throw new NotImplementedError('DML on a list of events and other SObject types', host.loc);
  if (verb === 'update' || verb === 'delete' || (verb === 'insert' && entry === 'statement')) {
    throw new ApexException('System.DmlException', `Argument must be of internal sObject type. use ${verb}Async() or ${verb}Immediate() instead`);
  }
  if (verb !== 'insert') throw new NotImplementedError(`${verb} of an event`, host.loc);
}
