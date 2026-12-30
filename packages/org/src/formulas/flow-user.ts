// Flow `$User.Id` and `$Profile.Name`: the Id, as 15 characters, and the profile name of the user the flow runs as, the `runAs` user inside a block (flow-answers/187.json).

import { NotImplementedError } from '@napex/apex-model';
import { runningUserId } from '../records/index.ts';
import type { FormulaHost } from './formula-host.ts';

export const userId = (host: FormulaHost): string => runningUserId(host.run).slice(0, 15);

export function profileName(host: FormulaHost): string {
  const store = host.run.store.records;
  const profileId = store.get(runningUserId(host.run))?.fields.get('profileid')?.value;
  const name = profileId?.t === 'String' ? store.get(profileId.v)?.fields.get('name')?.value : undefined;
  if (name?.t !== 'String') throw new NotImplementedError('$Profile.Name, as the run has no record of the running user\'s profile. Name it with --user-name', host.loc);
  return name.v;
}
