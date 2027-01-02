// The pool of default conformance orgs: which ones a recording run can use, taking a free one, and a case one of them cannot record, for single emails or a key prefix (org/README.md).

import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { Case } from '../case.ts';
import { takeFreeLock, withFirstFreeLock, type LockOptions } from '@napex/project';
import { openScratchOrg, type ScratchOrg } from './scratch-org.ts';

const POOL_FILE = fileURLToPath(new URL('../../org/pool.json', import.meta.url));

export const poolAliases = (): string[] => JSON.parse(readFileSync(POOL_FILE, 'utf8')) as string[];

export async function openPool(aliases = poolAliases(), open: (alias: string) => Promise<ScratchOrg> = openScratchOrg, log: (line: string) => void = console.log): Promise<ScratchOrg[]> {
  const opened = await Promise.allSettled(aliases.map((a) => open(a)));
  const orgs = opened.flatMap((o, i) => {
    if (o.status === 'fulfilled') return [o.value];
    log(`${aliases[i]} is left out of the pool: ${(o.reason as Error).message}`);
    return [];
  });
  if (!orgs.length) throw new Error(`no org of the pool can be recorded in (${aliases.join(', ')}): build one as org/README.md says, or name an org with --target-org`);
  return orgs;
}

const turnOf = (org: ScratchOrg): string => `record-${org.orgId}`;

export function inPoolTurn<T>(orgs: ScratchOrg[], run: (org: ScratchOrg) => T | Promise<T>, options?: LockOptions): Promise<T> {
  return withFirstFreeLock(
    orgs.map(turnOf),
    (i) => run(orgs[i]!),
    options,
  );
}

export function inPoolTurns<T>(orgs: ScratchOrg[], most: number, run: (orgs: ScratchOrg[]) => Promise<T>, options?: LockOptions): Promise<T> {
  const leavingOneFree = Math.min(most, orgs.length - 1);
  return inPoolTurn(
    orgs,
    async (first) => {
      const taken = [first];
      const releases: (() => void)[] = [];
      for (const org of orgs) {
        if (taken.length >= leavingOneFree) break;
        const release = org === first ? undefined : takeFreeLock([turnOf(org)], options?.dir);
        if (!release) continue;
        taken.push(org);
        releases.push(release);
      }
      try {
        return await run(taken);
      } finally {
        for (const release of releases) release();
      }
    },
    options,
  );
}

const OVER_LIMIT = /SINGLE_EMAIL_LIMIT_EXCEEDED|Email limit exceeded/;

export class OtherOrgError extends Error {}

export function refuseOverEmailLimit(c: Case, recording: unknown): void {
  const before = existsSync(c.expectedPath) ? readFileSync(c.expectedPath, 'utf8') : '';
  if (OVER_LIMIT.test(before) || !OVER_LIMIT.test(JSON.stringify(recording))) return;
  throw new OtherOrgError(`${c.id} met the daily limit of single emails in this org: its recording is left as it was`);
}
