import { describe, expect, it } from 'vitest';
import { UNRECORDED_PROFILES, builtInProfile } from './builtin-profiles.ts';

describe('built-in profile grants', () => {
  const grant = (profile: string, object: string) => builtInProfile(profile)?.objects.get(object);

  it('give the Contract Manager and Marketing User what the Standard User has, and the Solution Manager all of Solution', () => {
    for (const p of ['Contract Manager', 'Marketing User']) expect(builtInProfile(p)?.objects).toEqual(builtInProfile('Standard User')?.objects);
    expect(grant('Standard User', 'solution')).toEqual({ read: true, create: true, edit: false, delete: false });
    expect(grant('Solution Manager', 'solution')).toEqual({ read: true, create: true, edit: true, delete: true });
  });

  it('hold no grants for a profile no org has been asked about', () => {
    for (const name of UNRECORDED_PROFILES) expect(builtInProfile(name)).toBeNull();
  });

  it('know no profile of another name', () => {
    expect(builtInProfile('Custom Profile')).toBeNull();
  });
});
