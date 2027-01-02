// Deleting the records that cases and questions commit: before a run, since one that was stopped leaves its own, and after each case that commits.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { runAnonymousIn, type ScratchOrg } from '../scratch-orgs/scratch-org.ts';

const CLEAN_SCRIPT = fileURLToPath(new URL('../../org/clean.apex', import.meta.url));

export async function cleanOrg(org: ScratchOrg, when: string): Promise<void> {
  const clean = await runAnonymousIn(org, readFileSync(CLEAN_SCRIPT, 'utf8'));
  if (!clean.success) throw new Error(`cleaning the org ${when} failed: ${clean.exceptionMessage || clean.compileProblem}`);
}
