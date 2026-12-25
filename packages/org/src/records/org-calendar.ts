// What the org's calendar says: today in the running user's zone, the day a week starts in their locale, and the month the fiscal year starts.

import { MS_PER_DAY, NotImplementedError, nowMs, type SourceLoc } from '@napex/apex-model';
import { offsetAt } from '@napex/apex-values';
import { rowsNamed } from './store/held-store.ts';
import type { OrgRun } from './run/run-state.ts';
import { runningLocale, runningTimeZone } from './run/running-user.ts';

export function todayOf(run: OrgRun, loc: SourceLoc): number {
  const now = nowMs();
  return Math.floor((now + offsetAt(runningTimeZone(run, loc), now)) / MS_PER_DAY);
}

export function fiscalYearStartsInJanuary(run: OrgRun): boolean {
  const start = run.host.sobject('Organization') && rowsNamed(run, 'Organization')[0]?.fields.get('fiscalyearstartmonth')?.value;
  return !start || Number(run.host.textOf(start)) === 1;
}

export function weekStart(run: OrgRun, loc: SourceLoc): number {
  const locale = runningLocale(run, loc);
  if (locale === 'da_DK') return 1;
  if (locale === 'en_US') return 0;
  throw new NotImplementedError(`toStartOfWeek in the locale ${locale}`, loc);
}
