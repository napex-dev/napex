// The org session a UI API case asks in: the recording user's, or that of a user of the case's profile and permission sets, made once per org.

import { createHash } from 'node:crypto';
import { connectOrg, type OrgConnection } from '../scratch-orgs/connection.ts';
import type { UserChoice } from '@napex/project/live';
import { runSf } from '@napex/real-org';
import { openScratchOrg, type ScratchOrg } from '../scratch-orgs/scratch-org.ts';
import { UI_USER } from './uiapi-case.ts';

export interface UserIo {
  createUser(org: ScratchOrg, pairs: string[]): Promise<void>;
  connect(username: string): Promise<OrgConnection>;
}

const SF_IO: UserIo = {
  async createUser(org, pairs) {
    await runSf(['org', 'create', 'user', '--target-org', org.targetOrg, '--json', ...pairs]).catch((err: { stdout?: string; message: string }) => {
      throw new Error(`sf org create user failed: ${/"message":\s*"((?:[^"\\]|\\.)*)"/.exec(err.stdout ?? '')?.[1] ?? err.message}`);
    });
  },
  connect: (username) => connectOrg(username),
};

export type SessionFor = (user: UserChoice | undefined) => Promise<ScratchOrg>;

async function sessionOf(org: ScratchOrg, username: string, io: UserIo): Promise<ScratchOrg> {
  const session = await openScratchOrg(username, (name) => io.connect(name));
  if (session.orgId !== org.orgId) throw new Error(`${username} is a user of another org than ${org.targetOrg}`);
  return session;
}

async function userSession(org: ScratchOrg, choice: Extract<UserChoice, { profile: string }>, io: UserIo): Promise<ScratchOrg> {
  const sets = [...(choice.permissionSets ?? [])].sort();
  const hash = createHash('sha256').update(JSON.stringify([choice.profile, sets])).digest('hex').slice(0, 8);
  const stem = `sb-uiapi-${hash}-`;
  const domain = `@${org.orgId.toLowerCase()}.sb`;
  const soql = `SELECT Id, Username, IsActive FROM User WHERE Username LIKE '${stem}%${domain}'`;
  const { records } = (await org.rest(`/query?q=${encodeURIComponent(soql)}`)) as { records: { Id: string; Username: string; IsActive: boolean }[] };
  for (const user of records.filter((u) => u.IsActive)) {
    try {
      return await sessionOf(org, user.Username, io);
    } catch {
      const { status, body } = await org.send('PATCH', `/sobjects/User/${user.Id}`, { IsActive: false });
      if (status >= 300) throw new Error(`cannot sign in as ${user.Username}, nor deactivate it: ${JSON.stringify(body)}`);
    }
  }
  const taken = records.map((u) => Number(u.Username.slice(stem.length, -domain.length)) || 0);
  const username = `${stem}${Math.max(0, ...taken) + 1}${domain}`;
  await io.createUser(org, [
    `username=${username}`,
    `profileName=${choice.profile}`,
    ...(sets.length ? [`permsets=${sets.join(',')}`] : []),
    'lastName=Sb UI API',
    `timeZoneSidKey=${UI_USER.timeZone}`,
    `localeSidKey=${UI_USER.locale}`,
    `languageLocaleKey=${UI_USER.language}`,
  ]);
  return sessionOf(org, username, io);
}

export function uiSessions(org: ScratchOrg, io: UserIo = SF_IO): SessionFor {
  const made = new Map<string, Promise<ScratchOrg>>();
  return (user) => {
    if (!user) return Promise.resolve(org);
    if (!('profile' in user) || user.permissionSetGroups?.length || user.role) throw new Error('the recorder makes a case user from a profile and permission sets only');
    const key = JSON.stringify([user.profile, user.permissionSets ?? []]);
    let session = made.get(key);
    if (!session) made.set(key, (session = userSession(org, user, io)));
    return session;
  };
}
