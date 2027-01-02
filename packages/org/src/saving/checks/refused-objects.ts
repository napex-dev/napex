// Objects Apex may not save although a generic SObject compiles: an insert of BusinessHours throws before any row is checked (case dates/127).

import { ApexException, NotImplementedError, type SourceLoc } from '@napex/apex-model';
import { sobject } from '../order-of-execution/rows.ts';
import type { SaveRequest } from '../order-of-execution/types.ts';

export function refuseObject({ verb, rows, allOrNone }: SaveRequest, loc: SourceLoc): void {
  if (!rows.some((r) => sobject(r).describe.name === 'BusinessHours')) return;
  if (verb !== 'insert' || !allOrNone || rows.length > 1) throw new NotImplementedError('a save of BusinessHours other than the insert of one record', loc);
  throw new ApexException('System.TypeException', 'DML not allowed on BusinessHours');
}
