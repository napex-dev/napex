// Flow `$UserRole`: a field of the role of the user the flow runs as (the `runAs` user inside a block), null for every field when the user has no role (case tests/Tst_FlowUserRole).

import { NotImplementedError, findField, type NativeContext, type Value } from '@napex/plugin-api';
import { orgStore } from './org-store.ts';
import { runningUserId } from './userinfo.ts';

/** The value of `$UserRole.<field>`: the running user's UserRole row, null when the user has no role. */
export function userRoleField(ctx: NativeContext, field: string): Value {
  const describe = ctx.sobject('UserRole');
  if (!describe || !findField(describe, field)) throw new NotImplementedError(`$UserRole.${field}, as UserRole has no such field here`, ctx.loc);
  const store = orgStore(ctx).records;
  const user = store.get(runningUserId(ctx));
  if (!user) throw new NotImplementedError('$UserRole, as the run has no record of the running user. Name it with --user-name', ctx.loc);
  const roleId = user.fields.get('userroleid')?.value ?? null;
  if (roleId === null) return null;
  const role = roleId.t === 'String' ? store.get(roleId.v) : undefined;
  if (!role) throw new NotImplementedError(`$UserRole.${field}, as the run has no record of the running user's role`, ctx.loc);
  return role.fields.get(field.toLowerCase())?.value ?? null;
}
