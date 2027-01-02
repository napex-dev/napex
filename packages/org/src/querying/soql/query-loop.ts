// The batches a for loop over a query reads its rows in: which rows are fixed when the query runs, and what they hold is read batch by batch (cases soql/501-512, 603, limits/028).

import { ApexException, NotImplementedError, sobjectOf, type ApexObject, type LaterChildren, type Query, type SObjectState } from '@napex/apex-model';
import { countQueryRows, ENTITY_DEFINITION, ENTITY_QUERY_MORE, QUERY_BATCH_ROWS as BATCH_ROWS, type OrgRun } from '../../records/index.ts';
import type { Answer, Querier } from '../querier.ts';
import { isActivityView } from '../views/activity-views.ts';
import { rowsById } from '../views/computed-views.ts';
import { isAggregate } from './group.ts';
import { liveRows } from './held-rows.ts';
import { describeOf } from './paths.ts';
import { unqualified } from './qualified.ts';
import { inQueryMode } from './query.ts';
import { childQuery } from './shape.ts';

const CHILD_ROWS_AT_HAND = BATCH_ROWS - 1;

export type Batches = () => readonly ApexObject[];

export interface LoopedQuery {
  run: OrgRun;
  querier: Querier;
  query: Query;
  answer: Answer;
}

const idOf = (row: ApexObject): string | undefined => {
  const id = sobjectOf(row)!.fields.get('id')?.value;
  return id?.t === 'String' ? id.v : undefined;
};

export function queryBatches(looped: LoopedQuery, inLists: boolean): { first: readonly ApexObject[]; rest: Batches } {
  const { run, querier, query, answer } = looped;
  if (answer.type === ENTITY_DEFINITION && answer.rows.length > BATCH_ROWS) throw new ApexException('System.QueryException', ENTITY_QUERY_MORE);
  const ids = answer.rows.flatMap((row) => idOf(row) ?? []);
  const withoutIds = ids.length < answer.rows.length;
  if (withoutIds && !isAggregate(query) && answer.rows.length > BATCH_ROWS) throw new NotImplementedError(`a for loop over more than ${BATCH_ROWS} rows with no Id`, querier.loc);
  if (withoutIds || isAggregate(query)) return { first: answer.rows, rest: () => [] };
  countQueryRows(run, -answer.queryRows, querier.loc);
  let from = 0;
  const batch = (rowAt: (index: number) => ApexObject | undefined, split: boolean): ApexObject[] => {
    const end = split ? Math.min(from + BATCH_ROWS, ids.length) : ids.length;
    const rows: ApexObject[] = [];
    for (let held = 0; from < end; from++) {
      const row = rowAt(from);
      if (!row) continue;
      held += 1 + (split ? childRowsOf(run, row) : 0);
      if (rows.length && split && held > BATCH_ROWS) break;
      rows.push(row);
    }
    if (split) for (const row of rows) keepAtHand(looped, row);
    countQueryRows(run, rows.length, querier.loc);
    return rows;
  };
  const first = batch((i) => answer.rows[i], true);
  const rest = (): ApexObject[] => {
    if (from === ids.length) return [];
    return inQueryMode(run, querier, query, (at, q) => {
      const d = describeOf(at, q.from);
      const { row, shape } = liveRows(at, d, unqualified(d, q));
      return batch((i) => shape([row(ids[i]!)].flatMap((r) => r ?? []))[0], inLists);
    });
  };
  return { first, rest };
}

const childSlots = (row: ApexObject) => [...sobjectOf(row)!.children];

function childRowsOf({ host }: OrgRun, row: ApexObject): number {
  return childSlots(row).reduce((n, [, { value }]) => n + (value?.t === 'Ref' ? host.sizeOf(value) : 0), 0);
}

function keepAtHand(looped: LoopedQuery, row: ApexObject): void {
  const { run } = looped;
  if (childRowsOf(run, row) <= CHILD_ROWS_AT_HAND) return;
  const s = sobjectOf(row)!;
  const most = Math.ceil(CHILD_ROWS_AT_HAND / s.children.size);
  for (const [key, { value }] of childSlots(row)) {
    if (value?.t !== 'Ref' || run.host.sizeOf(value) <= most) continue;
    const rows = Array.from({ length: run.host.sizeOf(value) }, (_, i) => run.host.itemAt(value, i)).flatMap((item) => (item?.t === 'Ref' ? item.v : []));
    keepFirst(looped, s, key, rows, most);
  }
}

function keepFirst(looped: LoopedQuery, s: SObjectState, key: string, rows: ApexObject[], most: number): void {
  const slot = s.children.get(key)!;
  const type = sobjectOf(rows[0]!)!.describe.name;
  s.children.set(key, { name: slot.name, value: looped.run.host.listOf(type, rows.slice(0, most)) });
  const ids = rows.slice(most).map((row) => idOf(row)!);
  (s.incompleteChildren ??= new Map()).set(key, laterChildren(looped, key, ids));
}

function laterChildren({ run, querier, query }: LoopedQuery, key: string, ids: string[]): LaterChildren {
  const read = (batch: string[]): ApexObject[] =>
    inQueryMode(run, querier, query, (at, q) => {
      const d = describeOf(at, q.from);
      const selected = unqualified(d, q).select.flatMap((s) => (s.kind === 'children' ? { ...s.query, allRows: q.allRows } : []));
      const own = selected.find((sub) => childQuery(at, d, sub).name.toLowerCase() === key)!;
      const { cd, shape } = childQuery(at, d, own);
      if (isActivityView(cd.name)) throw new NotImplementedError(`more rows of ${cd.name} than a for loop over a query has at hand`, querier.loc);
      const row = rowsById(at, cd, own);
      return shape(batch.flatMap((id) => row(id) ?? []));
    });
  return {
    batches() {
      let from = 0;
      return () => {
        const batch = ids.slice(from, (from += BATCH_ROWS));
        const rows = batch.length ? read(batch) : [];
        countQueryRows(run, rows.length, querier.loc);
        return rows;
      };
    },
  };
}
