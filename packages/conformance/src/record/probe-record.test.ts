import { describe, expect, it } from 'vitest';
import { openScratchOrg } from '@napex/conformance';
import { recordProbe } from './probe-record.ts';

describe('recordProbe', () => {
  const calls: string[] = [];
  const sf = (...args: string[]) => {
    calls.push(args.slice(0, 3).join(' '));
    return { id: 'x', url: '', username: 'u@x', records: [] };
  };
  const orgThatIs = (organization: object) => (alias: string) =>
    openScratchOrg(alias, async () => ({ targetOrg: alias, rest: async () => ({ records: [organization] }) }) as never);

  it('asks nothing of an org that is not a scratch org, whatever its alias says', async () => {
    const sandbox = orgThatIs({ Id: '00D', IsSandbox: true, TrialExpirationDate: null });
    await expect(recordProbe('sandbar-conformance-pool9', { open: sandbox, sf })).rejects.toThrow('is not a scratch org');
    expect(calls).toEqual([]);
  });

  it('refuses an alias outside the pool before connecting', async () => {
    await expect(recordProbe('my-sandbox', { sf })).rejects.toThrow('only in a conformance scratch org');
    expect(calls).toEqual([]);
  });
});
