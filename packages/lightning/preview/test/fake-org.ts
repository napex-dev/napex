// A live org for the server's tests that answers every question with nothing, but for what a test gives it.

import type { LiveOrg, PreviewUser } from '@napex/project/live';

export const nobody: PreviewUser = { id: '005000000000001AAA', username: 'me@example.com', name: 'Me', profile: 'System Administrator', customPermissions: [], userPermissions: [] };

export const returned = (value: string | { [name: string]: string } | null) => ({ outcome: { kind: 'result' as const, value }, debug: [], warnings: [], ms: 1 });

export function fakeOrg(given: Partial<LiveOrg> = {}): LiveOrg {
  const nothing: LiveOrg = {
    call: () => returned(null),
    uiCall: () => returned(null),
    runJobs: () => [],
    pendingJobs: false,
    reload: () => {},
    reset: () => {},
    records: () => ({ records: [] }),
    objectOf: () => ({}),
    check: () => undefined,
    userChoices: () => ({ users: [], profiles: [], permissionSets: [], permissionSetGroups: [], roles: [] }),
    setUser: () => ({ user: nobody }),
    currentUser: () => nobody,
    setCalloutMock: () => undefined,
    calloutMocks: () => [],
  };
  return Object.defineProperties(nothing, Object.getOwnPropertyDescriptors(given));
}
