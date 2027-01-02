// Calls the org refuses for the records they name: BusinessHours takes no DML (cases dates/127, 134), nor does EntityDefinition (case soql/547), and an update or a delete names a record once (case dates/135).

import { ApexException, NotImplementedError, isEntityDefinition, type SourceLoc } from '@napex/apex-model';
import { idOf, isFromId, sobject } from '../order-of-execution/rows.ts';
import type { RowResult, SaveRequest } from '../order-of-execution/types.ts';

function refuseBusinessHours({ verb, rows, allOrNone, single }: SaveRequest, loc: SourceLoc): RowResult[] {
  const message = verb === 'delete' ? 'DML operation DELETE not allowed on BusinessHours' : 'DML not allowed on BusinessHours';
  const mixed = rows.some((r) => sobject(r).describe.name !== 'BusinessHours');
  if (mixed || verb === 'undelete' || verb === 'merge') throw new NotImplementedError('this DML on BusinessHours', loc);
  if (single || allOrNone) throw new ApexException('System.TypeException', message);
  if (verb === 'upsert') throw new NotImplementedError('a partial upsert of a list of BusinessHours', loc);
  const code = verb === 'delete' ? 'DELETE_FAILED' : 'CANNOT_INSERT_UPDATE_ACTIVATE_ENTITY';
  return rows.map((r) => ({ id: idOf(r), errors: [{ code, message, fields: [] }] }));
}

function refuseRepeated({ verb, rows, asSObjects, ofFlow }: SaveRequest): void {
  if (ofFlow || rows.some(isFromId) || !(verb === 'update' || (verb === 'delete' && !asSObjects))) return;
  const ids = rows.map(idOf);
  const repeated = ids.find((id, i) => id !== null && ids.indexOf(id) !== i);
  if (repeated) throw new ApexException('System.ListException', `Duplicate id in list: ${repeated}`);
}

function refuseEntityDefinitions({ verb, single }: SaveRequest, loc: SourceLoc): never {
  if (verb !== 'update' || !single) throw new NotImplementedError(`this ${verb} of EntityDefinition`, loc);
  throw new ApexException('System.DmlException', 'Argument must be of internal sObject type. use updateAsync() or updateImmediate() instead');
}

export function refusedCall(request: SaveRequest, loc: SourceLoc): RowResult[] | null {
  if (request.rows.some((r) => isEntityDefinition(sobject(r).describe))) refuseEntityDefinitions(request, loc);
  refuseRepeated(request);
  return request.rows.some((r) => sobject(r).describe.name === 'BusinessHours') ? refuseBusinessHours(request, loc) : null;
}
