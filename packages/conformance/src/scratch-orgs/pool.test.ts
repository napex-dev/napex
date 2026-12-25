import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { DANISH_USER, inPoolTurn, refuseOverEmailLimit, openPool, recordingUser, type Case, type ScratchOrg } from '@napex/conformance';

let dir: string;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'napex-pool-'));
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

const orgNamed = (targetOrg: string, soap: (body: string) => string = () => '') => ({ targetOrg, orgId: targetOrg, soap: async (_api: string, body: string) => soap(body) }) as unknown as ScratchOrg;

describe('openPool', () => {
  it('opens the orgs that are scratch orgs and says why another is left out', async () => {
    const left: string[] = [];
    const orgs = await openPool(['one', 'prod'], async (alias) => {
      if (alias === 'prod') throw new Error('refusing to record: prod is not a scratch org');
      return orgNamed(alias);
    }, (line) => left.push(line));
    expect(orgs.map((o) => o.targetOrg)).toEqual(['one']);
    expect(left).toEqual(['prod is left out of the pool: refusing to record: prod is not a scratch org']);
  });

  it('refuses a pool with no org to record in', async () => {
    await expect(openPool(['prod'], async () => Promise.reject(new Error('gone')), () => {})).rejects.toThrow('no org of the pool can be recorded in');
  });
});

describe('inPoolTurn', () => {
  const orgs = [orgNamed('one'), orgNamed('two')];

  function held(events: string[], name: string, among = orgs) {
    let finish!: () => void;
    const done = inPoolTurn(among, (org) => {
      events.push(`${name} in ${org.targetOrg}`);
      return new Promise<void>((resolve) => (finish = resolve));
    }, { dir, pollMs: 5, onWait: () => events.push(`${name} waits`) });
    return { done, finish: () => finish() };
  }

  it('gives two runs started together an org each, and a third one waits for the first to free', async () => {
    const events: string[] = [];
    const [a, b, c] = [held(events, 'a'), held(events, 'b'), held(events, 'c')];
    await delay(50);
    expect(events).toEqual(['a in one', 'b in two', 'c waits']);
    b.finish();
    await b.done;
    await delay(50);
    expect(events).toContain('c in two');
    a.finish();
    c.finish();
    await Promise.all([a.done, c.done]);
  });
});

describe('refuseOverEmailLimit', () => {
  const caseIn = () => ({ id: 'dml/001', expectedPath: join(dir, 'x.expected.json') }) as Case;

  it('refuses a recording of an org that has no single email left', () => {
    writeFileSync(caseIn().expectedPath, 'before');
    expect(() => refuseOverEmailLimit(caseIn(), { debug: 'SINGLE_EMAIL_LIMIT_EXCEEDED' })).toThrow('dml/001 met the daily limit of single emails');
  });

  it('keeps a recording that is about the limit', () => {
    writeFileSync(caseIn().expectedPath, 'SINGLE_EMAIL_LIMIT_EXCEEDED');
    expect(() => refuseOverEmailLimit(caseIn(), { debug: 'SINGLE_EMAIL_LIMIT_EXCEEDED again' })).not.toThrow();
  });
});

describe('recordingUser', () => {
  const ran: string[] = [];
  const org = orgNamed('one', (body) => {
    ran.push(/TimeZoneSidKey = &apos;([^&]+)&apos;/.exec(body)?.[1] ?? body);
    return '<result><compiled>true</compiled><success>true</success></result>';
  });
  const of = (variant = 'default', user?: Case['user']) => ({ variant, user }) as Case;

  it('sets the user before the first case, whatever an interrupted run left it as', async () => {
    ran.length = 0;
    await recordingUser(org).fit(of());
    expect(ran).toEqual(['America/Los_Angeles']);
  });

  it('records a case that asks for another user as that user, and leaves the org at rest', async () => {
    ran.length = 0;
    const user = recordingUser(org);
    await user.fit(of());
    await user.fit(of('default', DANISH_USER));
    await user.fit(of('default', DANISH_USER));
    await user.fit(of());
    await user.fit(of('default', DANISH_USER));
    await user.fit(of('person-accounts'));
    await user.rest();
    expect(ran).toEqual(['America/Los_Angeles', 'Europe/Paris', 'America/Los_Angeles', 'Europe/Paris', 'America/Los_Angeles']);
  });
});
