// Flow `$UserRole`: a field of the role of the user the flow runs as (the `runAs` user inside a block), null for every field when the user has no role (case tests/Tst_FlowUserRole).

import { NotImplementedError, findField, type Value } from '@napex/apex-model';
import { runningUserId } from '../records/index.ts';
import type { FormulaHost } from './formula-host.ts';

export function userRoleField(host: FormulaHost, field: string): Value {
  const describe = host.run.host.sobject('UserRole');
  if (!describe || !findField(describe, field)) throw new NotImplementedError(`$UserRole.${field}, as UserRole has no such field here`, host.loc);
  const store = host.run.store.records;
  const user = store.get(runningUserId(host.run));
  if (!user) throw new NotImplementedError('$UserRole, as the run has no record of the running user. Name it with --user-name', host.loc);
  const roleId = user.fields.get('userroleid')?.value ?? null;
  if (roleId === null) return null;
  const role = roleId.t === 'String' ? store.get(roleId.v) : undefined;
  if (!role) throw new NotImplementedError(`$UserRole.${field}, as the run has no record of the running user's role`, host.loc);
  return role.fields.get(field.toLowerCase())?.value ?? null;
}
