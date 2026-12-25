// The classes a run's cases need in the org: each suite's deployed before the run, but those that shadow platform names, which hold only while their own cases record.

import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { deployClasses, removeClasses } from './scratch-orgs/deploy.ts';
import type { Case } from './case.ts';
import { kindOf } from './kinds.ts';
import type { ScratchOrg } from './scratch-orgs/scratch-org.ts';

const shadows = (dir: string): boolean => existsSync(join(dir, 'shadows-platform'));

export function suiteClasses(org: ScratchOrg, log: (line: string) => void) {
  let held: string | undefined;
  const deploy = async (dir: string) => log((await deployClasses(dir, org)) === 'deployed' ? `deployed ${dir}` : `already in the org: ${dir}`);
  const rest = async () => {
    if (!held) return;
    await removeClasses(held, org);
    log(`removed ${held}`);
    held = undefined;
  };
  return {
    async deployShared(cases: Case[]): Promise<void> {
      for (const dir of new Set(cases.flatMap((c) => kindOf(c).classDirs(c)))) if (!shadows(dir)) await deploy(dir);
    },
    async fit(c: Case): Promise<void> {
      const needed = c.classesDir && shadows(c.classesDir) ? c.classesDir : undefined;
      if (needed === held) return;
      await rest();
      if (!needed) return;
      held = needed;
      await deploy(needed);
    },
    rest,
  };
}
