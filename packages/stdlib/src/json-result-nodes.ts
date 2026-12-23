// JSON.serialize of the Database and Approval result types (cases json/033-035): each type's keys, their order and which nulls are written.

import { NotImplementedError, type ApexObject, type NativeContext, type Value } from '@napex/plugin-api';
import type { RowError } from './order-of-execution/index.ts';
import { succeeded, type ResultState } from './database-results.ts';
import { approvalNode } from './approval-results.ts';
import { invocableNode } from './invocable-results.ts';
import { NULL, type Node } from './json.ts';

const str = (v: string): Node => ({ k: 'str', v, pos: 0 });
const arr = (items: Node[]): Node => ({ k: 'arr', items, pos: 0 });
const obj = (entries: [string, Node][]): Node => ({ k: 'obj', entries, pos: 0 });
const orNull = (s: string | null | undefined): Node => (s === null || s === undefined ? NULL : str(s));
const ids = (xs: string[] | null | undefined): Node => (xs ? arr(xs.map(str)) : NULL);

export function errorNode(ctx: NativeContext, e: RowError): Node {
  if (e.duplicate) throw new NotImplementedError('JSON.serialize of a Database.DuplicateError', ctx.loc);
  return obj([
    ['statusCode', str(e.code)],
    ['message', str(e.message)],
    ['fields', arr(e.fields.map(str))],
  ]);
}

/** The JSON of a Database result or an Approval result; undefined when the value is neither. */
export function resultNode(ctx: NativeContext, v: Value): Node | undefined {
  if (v?.t !== 'Ref') return undefined;
  const o: ApexObject = v.v;
  const name = o.type.name;
  if (name.startsWith('Approval.')) return approvalNode(ctx, o);
  if (name.startsWith('Invocable.Action.')) return invocableNode(ctx, o);
  if (!name.startsWith('Database.')) return undefined;
  const state = o.native as ResultState | undefined;
  if (!state?.kind || state.kind !== name.slice('Database.'.length)) return undefined;
  const r = state.result;
  const errors = arr(r.errors.map((e) => errorNode(ctx, e)));
  const success: [string, Node] = ['success', { k: 'bool', v: succeeded(r) }];
  const id: [string, Node][] = r.id === null ? [] : [['id', str(r.id)]];
  switch (state.kind) {
    case 'SaveResult':
    case 'DeleteResult':
      return obj([...id, success, ['errors', errors]]);
    case 'UpsertResult':
      return obj([...id, success, ['errors', errors], ['created', { k: 'bool', v: r.created === true }]]);
    case 'UndeleteResult':
      return obj([...id, success, ...(r.errors.length ? ([['errors', errors]] as [string, Node][]) : [])]);
    case 'EmptyRecycleBinResult':
      return obj([...id, success, ...(r.errorsAbsent ? [] : ([['errors', errors]] as [string, Node][]))]);
    case 'MergeResult':
      return obj([
        ['errors', r.errorsAbsent ? NULL : errors],
        ['id', orNull(r.id)],
        ['mergedRecordIds', ids(state.lists?.mergedrecordids)],
        success,
        ['updatedRelatedIds', ids(state.lists?.updatedrelatedids)],
      ]);
    case 'LeadConvertResult': {
      const entries: [string, Node][] = [];
      for (const key of ['accountid', 'contactid', 'leadid', 'opportunityid', 'relatedpersonaccountid']) {
        const value = state.ids?.[key];
        if (value) entries.push([key, str(value)]);
      }
      return obj([...entries, success, ['errors', errors]]);
    }
  }
}
