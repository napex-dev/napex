// Approval.LockResult, Approval.UnlockResult and Approval.ProcessResult as types: declared, read from JSON, their getters (case dml/245).

import { NotImplementedError, boolean, definePlugin, string, stringOrNull, type ApexObject, type ApexType, type NativeContext, type Value } from '@napex/plugin-api';
import type { RowError } from './order-of-execution/index.ts';
import { errorOf } from './json-results.ts';
import { errorValue, listOf } from './database-results.ts';
import type { Node } from './json.ts';
import { errorNode } from './json-result-nodes.ts';

interface ApprovalState {
  success: boolean;
  /** `id` for a lock or unlock, `entityId` for a process. */
  id: string | null;
  errors: RowError[] | null;
  instanceId: string | null;
  instanceStatus: string | null;
  newWorkitemIds: string[];
}

const NAMES = new Map([
  ['approval.lockresult', 'Approval.LockResult'],
  ['approval.unlockresult', 'Approval.UnlockResult'],
  ['approval.processresult', 'Approval.ProcessResult'],
]);
const stateOf = (self: Value) => (self as { v: ApexObject }).v.native as ApprovalState;

/** The result an Approval result type reads from a JSON object; undefined when the type is not one. */
export function deserializeApprovalResult(ctx: NativeContext, n: Node, type: ApexType): Value | undefined {
  const lower = type.name.toLowerCase();
  const qualified = lower.startsWith('approval.') ? lower : `approval.${lower}`;
  if (!NAMES.has(qualified)) return undefined;
  if (n.k !== 'obj') throw new NotImplementedError(`JSON.deserialize of a ${n.k} into ${type.name}`, ctx.loc);
  const entries = new Map(n.entries.map(([k, v]) => [k.toLowerCase(), v] as const));
  const text = (key: string) => {
    const v = entries.get(key);
    return v?.k === 'str' ? v.v : null;
  };
  const success = entries.get('success');
  const errors = entries.get('errors');
  const ids = entries.get('newworkitemids');
  const state: ApprovalState = {
    success: success?.k === 'bool' ? success.v : false,
    id: text(qualified === 'approval.processresult' ? 'entityid' : 'id'),
    // Only a ProcessResult without `errors` has getErrors() null (case dml/245).
    errors: errors?.k === 'arr' ? errors.items.map((e) => errorOf(ctx, e)) : qualified === 'approval.processresult' ? null : [],
    instanceId: text('instanceid'),
    instanceStatus: text('instancestatus'),
    newWorkitemIds: ids?.k === 'arr' ? ids.items.flatMap((x) => (x.k === 'str' ? [x.v] : [])) : [],
  };
  return ctx.newObject({ name: NAMES.get(qualified)!, args: [] }, state);
}

/** The JSON of an Approval result (case json/034): a ProcessResult writes its nulls, a Lock or Unlock result its id and success. */
export function approvalNode(ctx: NativeContext, o: ApexObject): Node | undefined {
  const s = o.native as ApprovalState | undefined;
  if (!s || !('newWorkitemIds' in s)) return undefined;
  const text = (v: string | null): Node => (v === null ? { k: 'null' } : { k: 'str', v, pos: 0 });
  const errors: Node = s.errors === null ? { k: 'null' } : { k: 'arr', items: s.errors.map((e) => errorNode(ctx, e)), pos: 0 };
  const success: Node = { k: 'bool', v: s.success };
  const obj = (entries: [string, Node][]): Node => ({ k: 'obj', entries, pos: 0 });
  if (o.type.name === 'Approval.ProcessResult') {
    return obj([
      ['actorIds', { k: 'null' }],
      ['entityId', text(s.id)],
      ['errors', errors],
      ['instanceId', text(s.instanceId)],
      ['instanceStatus', text(s.instanceStatus)],
      ['newWorkitemIds', { k: 'arr', items: s.newWorkitemIds.map((x): Node => ({ k: 'str', v: x, pos: 0 })), pos: 0 }],
      ['success', success],
    ]);
  }
  if (s.id === null) throw new NotImplementedError(`JSON.serialize of a ${o.type.name} without an id`, ctx.loc);
  return obj([['id', text(s.id)], ['success', success], ['errors', errors]]);
}

const common = {
  isSuccess: { params: [], returns: 'Boolean', impl: (_: NativeContext, self: Value) => boolean(stateOf(self).success) },
  getErrors: {
    params: [],
    returns: 'List<Database.Error>',
    impl: (ctx: NativeContext, self: Value) => {
      const errors = stateOf(self).errors;
      return errors === null ? null : listOf(ctx, 'Database.Error', errors.map((e) => errorValue(ctx, e)));
    },
  },
};
const idGetter = { params: [], returns: 'Id', impl: (_: NativeContext, self: Value) => stringOrNull(stateOf(self).id) };

export const approvalResultsPlugin = definePlugin({
  name: 'stdlib/approval-results',
  register(r) {
    r.defineClass('LockResult', { namespace: 'Approval', instance: { ...common, getId: idGetter } });
    r.defineClass('UnlockResult', { namespace: 'Approval', instance: { ...common, getId: idGetter } });
    r.defineClass('ProcessResult', {
      namespace: 'Approval',
      instance: {
        ...common,
        getEntityId: idGetter,
        getInstanceId: { params: [], returns: 'Id', impl: (_: NativeContext, self: Value) => stringOrNull(stateOf(self).instanceId) },
        getInstanceStatus: { params: [], returns: 'String', impl: (_: NativeContext, self: Value) => stringOrNull(stateOf(self).instanceStatus) },
        getNewWorkitemIds: {
          params: [],
          returns: 'List<Id>',
          impl: (ctx: NativeContext, self: Value) => listOf(ctx, 'Id', stateOf(self).newWorkitemIds.map(string)),
        },
      },
    });
  },
});
