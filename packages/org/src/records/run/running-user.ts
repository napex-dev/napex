// The running user and organization, with fixed local Ids and runAs (cases userinfo/*, tests/Tst_RunAs).

import { NotImplementedError, idSuffix, type SourceLoc, type Value } from '@napex/apex-model';
import type { OrgRun } from './run-state.ts';
import { USER_ID_RANGE } from '../store/stored-record.ts';

const id18 = (id15: string): string => id15 + idSuffix(id15);

export const RUNNING_USER_ID = id18(`005${USER_ID_RANGE}000000001`);

export const ORGANIZATION_ID = id18(`00D${USER_ID_RANGE}000000001`);

export const ownUserId = (run: OrgRun): string => run.host.user().id ?? RUNNING_USER_ID;

export function runningUserId(run: OrgRun): string {
  const users = run.user.runAs;
  return (users.length ? users[users.length - 1] : undefined) ?? ownUserId(run);
}

export function runAs<T>({ user }: OrgRun, id: string | null, body: () => T): T {
  user.runAs.push(id);
  user.changedGrants.push(new Set());
  try {
    return body();
  } finally {
    user.runAs.pop();
    user.changedGrants.pop();
  }
}

export function noteGrantChange({ user }: OrgRun, grant: string): void {
  for (const context of user.changedGrants) context.add(grant.toLowerCase());
}

export const grantChanged = ({ user }: OrgRun, grant: string): boolean => !!user.changedGrants.at(-1)?.has(grant.toLowerCase());

export const runAsUser = <T>(run: OrgRun, id: string, body: () => T): T => (id === runningUserId(run) ? body() : runAs(run, id, body));

export function runningTimeZone(run: OrgRun, loc: SourceLoc): string {
  if (!run.user.runAs.length) return run.host.user().timeZone;
  const zone = userField(run, 'TimeZoneSidKey', 'getTimeZone', loc);
  if (zone?.t !== 'String') throw new NotImplementedError('the time zone of a runAs user whose record has no TimeZoneSidKey', loc);
  return zone.v;
}

export function runningLocale(run: OrgRun, loc: SourceLoc): string {
  if (!run.user.runAs.length) return run.host.user().locale;
  const locale = userField(run, 'LocaleSidKey', 'getLocale', loc);
  if (locale?.t !== 'String') throw new NotImplementedError('the locale of a runAs user whose record has no LocaleSidKey', loc);
  return locale.v;
}

export function runningLanguage(run: OrgRun, loc: SourceLoc): string {
  if (!run.user.runAs.length) return run.host.user().language ?? 'en_US';
  const language = userField(run, 'LanguageLocaleKey', 'getLanguage', loc);
  return language?.t === 'String' ? language.v : 'en_US';
}

export function userField(run: OrgRun, field: string, member: string, loc: SourceLoc): Value {
  const row = run.store.records.get(runningUserId(run));
  if (!row) throw new NotImplementedError(`UserInfo.${member}, as the run has no record of the running user. Name it with --user-name`, loc);
  return row.fields.get(field.toLowerCase())?.value ?? null;
}

export const inRunAs = ({ user }: OrgRun): boolean => user.runAs.length > 0;
