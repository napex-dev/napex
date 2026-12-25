// Approval.LockResult, Approval.UnlockResult and Approval.ProcessResult as types: declared, read from JSON, their getters (case dml/245).

import { errorJson, errorValue } from '../database/database-results.ts';
import { NotImplementedError, boolean, defineNativeClasses, string, stringOrNull, type ApexObject, type ApexType, type JsonValue, type NativeContext, type Value } from '@napex/apex-model';
import type { RowError } from '@napex/org/saving';
import { errorOf } from './json-results.ts';
import type { Node } from '@napex/apex-values';

interface ApprovalState {
  success: boolean;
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
    errors: errors?.k === 'arr' ? errors.items.map((e) => errorOf(ctx, e)) : qualified === 'approval.processresult' ? null : [],
    instanceId: text('instanceid'),
    instanceStatus: text('instancestatus'),
    newWorkitemIds: ids?.k === 'arr' ? ids.items.flatMap((x) => (x.k === 'str' ? [x.v] : [])) : [],
  };
  return ctx.newObject({ name: NAMES.get(qualified)!, args: [] }, state);
}

function approvalJson(ctx: NativeContext, self: ApexObject): JsonValue {
  const s = self.native as ApprovalState;
  const text = (v: string | null): JsonValue => (v === null ? null : string(v));
  const errors: JsonValue = s.errors === null ? null : { items: s.errors.map((e) => errorJson(ctx, e)) };
  if (self.type.name === 'Approval.ProcessResult') {
    return {
      members: [
        ['actorIds', null],
        ['entityId', text(s.id)],
        ['errors', errors],
        ['instanceId', text(s.instanceId)],
        ['instanceStatus', text(s.instanceStatus)],
        ['newWorkitemIds', { items: s.newWorkitemIds.map(string) }],
        ['success', boolean(s.success)],
      ],
    };
  }
  if (s.id === null) throw new NotImplementedError(`JSON.serialize of a ${self.type.name} without an id`, ctx.loc);
  return { members: [['id', string(s.id)], ['success', boolean(s.success)], ['errors', errors]] };
}

const common = {
  isSuccess: { params: [], returns: 'Boolean', impl: (_: NativeContext, self: Value) => boolean(stateOf(self).success) },
  getErrors: {
    params: [],
    returns: 'List<Database.Error>',
    impl: (ctx: NativeContext, self: Value) => {
      const errors = stateOf(self).errors;
      return errors === null ? null : ctx.listOf('Database.Error', errors.map((e) => errorValue(ctx, e)));
    },
  },
};
const idGetter = { params: [], returns: 'Id', impl: (_: NativeContext, self: Value) => stringOrNull(stateOf(self).id) };

export const approvalResultsClasses = defineNativeClasses({
  name: 'apex-classes/approval-results',
  register(r) {
    r.defineClass('LockResult', { namespace: 'Approval', json: approvalJson, instance: { ...common, getId: idGetter } });
    r.defineClass('UnlockResult', { namespace: 'Approval', json: approvalJson, instance: { ...common, getId: idGetter } });
    r.defineClass('ProcessResult', {
      namespace: 'Approval',
      json: approvalJson,
      instance: {
        ...common,
        getEntityId: idGetter,
        getInstanceId: { params: [], returns: 'Id', impl: (_: NativeContext, self: Value) => stringOrNull(stateOf(self).instanceId) },
        getInstanceStatus: { params: [], returns: 'String', impl: (_: NativeContext, self: Value) => stringOrNull(stateOf(self).instanceStatus) },
        getNewWorkitemIds: {
          params: [],
          returns: 'List<Id>',
          impl: (ctx: NativeContext, self: Value) => ctx.listOf('Id', stateOf(self).newWorkitemIds.map(string)),
        },
      },
    });
  },
});
