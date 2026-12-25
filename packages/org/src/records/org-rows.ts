// What the org's own setup rows say: its name, and whether it has a site that is not Visualforce (cases userinfo/*, tests/Tst_Sites).

import type { Value } from '@napex/apex-model';
import { rowsNamed } from './store/held-store.ts';
import type { OrgRun } from './run/run-state.ts';

export function organizationName(run: OrgRun): Value | undefined {
  return rowsNamed(run, 'Organization').map((r) => r.fields.get('name')?.value).find((name) => name?.t === 'String');
}

export const hasCommunitySite = (run: OrgRun): boolean => rowsNamed(run, 'Site').some((s) => (s.fields.get('sitetype')?.value as { v?: unknown } | null)?.v !== 'Visualforce');
