import { describe, expect, it } from 'vitest';
import { builtInProfile } from '../src/builtin-profiles.ts';

// The built-in profiles of the recorded org and the Read Only profile it lacks (cases tests/Tst_ProfileObjectAccess).

describe('built-in profile grants', () => {
  const grant = (profile: string, object: string) => builtInProfile(profile)?.objects.get(object);

  it('give the Contract Manager and Marketing User what the Standard User has, and the Solution Manager all of Solution', () => {
    for (const p of ['Contract Manager', 'Marketing User']) expect(builtInProfile(p)?.objects).toEqual(builtInProfile('Standard User')?.objects);
    expect(grant('Standard User', 'solution')).toEqual({ read: true, create: true, edit: false, delete: false });
    expect(grant('Solution Manager', 'solution')).toEqual({ read: true, create: true, edit: true, delete: true });
  });

  it('give the Read Only profile a read of what the Standard User may change, and nothing more', () => {
    for (const object of ['account', 'contact', 'opportunity', 'lead', 'case', 'task', 'event']) expect(grant('Read Only', object)).toEqual({ read: true, create: false, edit: false, delete: false });
    expect(grant('Read Only', 'apexclass')).toEqual(grant('Standard User', 'apexclass'));
  });

  it('know no profile of another name', () => {
    expect(builtInProfile('Custom Profile')).toBeNull();
  });
});
