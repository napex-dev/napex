// The locale and time zone the running user of a default org records with: en_US in Los Angeles, where the org rests between runs, or da_DK in Paris for a case that says so.

import type { Case } from '../case.ts';
import { SCRATCH_USER } from '../local/case-runtime.ts';
import { runAnonymousIn, type ScratchOrg } from '../scratch-orgs/scratch-org.ts';

export interface RecordingUser {
  timeZone: string;
  locale: string;
}

export const restingUser = (): RecordingUser => SCRATCH_USER;

async function setUser(org: ScratchOrg, { timeZone, locale }: RecordingUser): Promise<void> {
  const run = await runAnonymousIn(org, `update new User(Id = UserInfo.getUserId(), TimeZoneSidKey = '${timeZone}', LocaleSidKey = '${locale}');`);
  if (!run.success) throw new Error(`could not set the running user of ${org.targetOrg} to ${locale} ${timeZone}: ${run.exceptionMessage || run.compileProblem}`);
}

export function recordingUser(org: ScratchOrg): { fit(c: Case): Promise<void>; rest(): Promise<void> } {
  let current: RecordingUser | undefined;
  const become = async (user: RecordingUser) => {
    if (current === user) return;
    await setUser(org, user);
    current = user;
  };
  return {
    async fit(c) {
      await become(c.user ?? SCRATCH_USER);
    },
    async rest() {
      await become(restingUser());
    },
  };
}
