// The pool of default conformance orgs: which ones a recording run can use, taking a free one, and a case one of them cannot record, for single emails or a key prefix (org/README.md).

import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { Case } from '../case.ts';
import { withFirstFreeLock, type LockOptions } from '../local/machine-lock.ts';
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

export function inPoolTurn<T>(orgs: ScratchOrg[], run: (org: ScratchOrg) => T | Promise<T>, options?: LockOptions): Promise<T> {
  return withFirstFreeLock(
    orgs.map((o) => `record-${o.orgId}`),
    (i) => run(orgs[i]!),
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
