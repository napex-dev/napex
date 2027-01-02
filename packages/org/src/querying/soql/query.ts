// SOQL: a parsed query goes in and its rows come out, in steps: validate, find rows, filter, group, sort, shape (cases soql/*).
import { ApexException, findField, isCustomMetadata, type ApexObject, type Query, type SObjectDescribe } from '@napex/apex-model';
import { countQuery, filterableType, type OrgRun } from '../../records/index.ts';
import { inMode } from '../../access/index.ts';
import { asking, type Answer, type Asking, type Querier } from '../querier.ts';
import { semiJoined } from './semi-join.ts';
import { refuseViewAggregate, settlesItsRows, sourceRows } from '../views/computed-views.ts';
import { filtered } from './filter.ts';
import { aggregateColumns, grouped, isAggregate } from './group.ts';
import { inaccessibleFields } from './inaccessible-fields.ts';
import { describeOf } from './paths.ts';
import { unqualified } from './qualified.ts';
import { arranged, shaped } from './shape.ts';
import { admit } from './validate.ts';

export function query(run: OrgRun, querier: Querier, q: Query): Answer {
  return inQueryMode(run, querier, q, answer);
}

type Read = (sub: Query) => ApexObject[];

export function inQueryMode<T>(run: OrgRun, querier: Querier, q: Query, answering: (at: Asking, q: Query, read: Read) => T): T {
  if (q.mode === 'system') return inMode(run, 'system', () => inQueryMode(run, querier, { ...q, mode: undefined }, answering));
  if (q.userMode) return inMode(run, 'user', () => inQueryMode(run, querier, { ...q, userMode: undefined }, answering));
  if (q.securityEnforced) return inMode(run, 'securityEnforced', () => inQueryMode(run, querier, { ...q, securityEnforced: undefined }, answering));
  const at = asking(run, querier);
  const read: Read = (sub) => unnamed(() => query(run, querier, sub).rows);
  return at.access.defaultsToSystem() ? inMode(run, 'system', () => answering(at, q, read)) : answering(at, q, read);
}

function unnamed<T>(semiJoin: () => T): T {
  try {
    return semiJoin();
  } catch (e) {
    if (e instanceof ApexException && inaccessibleFields(e.data)) e.data = undefined;
    throw e;
  }
}

export function countedQuery(run: OrgRun, querier: Querier, q: Query): ApexObject[] {
  const { rows, queryRows } = query(run, querier, q);
  countQuery(run, queryRows, querier.loc);
  return rows;
}

function answer(at: Asking, written: Query, read: Read): Answer {
  const d = describeOf(at, written.from);
  const unprefixed = unqualified(d, written);
  admit(at, d, unprefixed);
  const q = semiJoined(at, unprefixed, read);
  const aggregate = isAggregate(q);
  if (aggregate) refuseViewAggregate(at, d, q);
  const columns = aggregate ? aggregateColumns(at, d, q) : undefined;
  const found = at.access.readable(d, sourceRows(at, d, q));
  const settled = settlesItsRows(d);
  const matched = q.where && !settled ? filtered(at, d, found, q.where, q.allRows) : found;
  if (columns) return grouped(at, d, matched, q, columns);
  const rows = settled ? matched : arranged(at, d, matched, q);
  const rowsOnly = isCustomMetadata(d) && !selectsLongText(d, q);
  if (!q.select.some((s) => s.kind === 'count')) return { ...shaped(at, d, rows, q), rowsOnly };
  return { type: d.name, rows: [], count: rows.length, queryRows: 1, rowsOnly };
}

function selectsLongText(d: SObjectDescribe, q: Query): boolean {
  return q.select.some((s) => {
    const field = s.kind === 'field' && s.path.length === 1 ? findField(d, s.path[0]!) : undefined;
    return field?.type === 'textarea' && !filterableType(field);
  });
}
