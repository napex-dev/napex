// The rows a query cursor holds: their Ids and order stay as the cursor was made, and their values are read at each fetch, whether or not they still match the WHERE. A deleted row is left out, and a page goes past it. Only the user who made it may fetch, and a fetch checks no access again (cases soql/482-484, 491, tests/Tst_CursorAccess).

import { ApexException, NotImplementedError, isCustomMetadata, isEntityDefinition, sobjectOf, type ApexObject, type Query, type SObjectDescribe } from '@napex/apex-model';
import { runningUserId, type OrgRun, type StoredRecord } from '../../records/index.ts';
import { asking, type Asking, type Querier } from '../querier.ts';
import { rowsById } from '../views/computed-views.ts';
import { isAggregate } from './group.ts';
import { describeOf } from './paths.ts';
import { unqualified } from './qualified.ts';
import { inQueryMode, query } from './query.ts';
import { shaped } from './shape.ts';

export interface HeldQuery {
  readonly query: Query;
  readonly ids: readonly string[];
  readonly madeBy: string;
}

export interface HeldPage {
  rows: ApexObject[];
  next: number;
  deleted: number;
}

export function holdRows(run: OrgRun, querier: Querier, q: Query): HeldQuery {
  refuseForCursor(q);
  if (isCustomMetadata(describeOf(asking(run, querier), q.from))) throw new ApexException('System.QueryException', 'External Objects cannot be used in Cursor Queries');
  if (isEntityDefinition(describeOf(asking(run, querier), q.from))) throw new NotImplementedError('a cursor over EntityDefinition', querier.loc);
  const ids = query(run, querier, q).rows.map((row) => {
    const id = sobjectOf(row)!.fields.get('id')?.value;
    if (id?.t !== 'String') throw new NotImplementedError('a cursor over rows with no Id', querier.loc);
    return id.v;
  });
  return { query: q, ids, madeBy: runningUserId(run) };
}

function refuseForCursor(q: Query): void {
  const refuse = (message: string): never => {
    throw new ApexException('System.QueryException', message);
  };
  if (q.select.some((s) => s.kind === 'count')) refuse('use countQuery() for [select count()...] queries');
  if (q.select.some((s) => s.kind === 'children')) refuse('Query contains aggregate relationships, these are not permitted in cursor queries');
  if (isAggregate(q)) refuse('Query contains aggregate expressions, these are not permitted in cursor queries');
}

function refuseOtherUser(run: OrgRun, held: HeldQuery): void {
  if (held.madeBy !== runningUserId(run)) throw new ApexException('System.FatalCursorException', 'Only the user who executed the original query can access additional results.');
}

export function heldRows(run: OrgRun, querier: Querier, held: HeldQuery, from: number, size: number): ApexObject[] {
  refuseOtherUser(run, held);
  return inQueryMode(run, querier, held.query, (at, inMode) => {
    const { row, shape } = standing(at, inMode);
    return shape(held.ids.slice(from, from + size).flatMap((id) => row(id) ?? []));
  });
}

export function heldPage(run: OrgRun, querier: Querier, held: HeldQuery, from: number, size: number): HeldPage {
  refuseOtherUser(run, held);
  if (size === 0) throw new NotImplementedError('a pagination cursor page of size 0', querier.loc);
  const { ids } = held;
  return inQueryMode(run, querier, held.query, (at, inMode) => {
    const { row, shape } = standing(at, inMode);
    const picked: StoredRecord[] = [];
    let index = from;
    let deleted = 0;
    for (; index < ids.length; index++) {
      const live = row(ids[index]!);
      if (!live) deleted++;
      else if (picked.length < size) picked.push(live);
      else break;
    }
    return { rows: shape(picked), next: index < ids.length ? index : 0, deleted };
  });
}

export function liveRows(at: Asking, d: SObjectDescribe, q: Query) {
  return { row: rowsById(at, d, q), shape: (rows: StoredRecord[]) => shaped(at, d, rows, q).rows };
}

function standing(at: Asking, written: Query) {
  const d = describeOf(at, written.from);
  return liveRows(at, d, { ...unqualified(d, written), allRows: undefined });
}
