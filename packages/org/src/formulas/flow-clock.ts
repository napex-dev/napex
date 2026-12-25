// Flow clock: `$Flow.CurrentDate` and `$Flow.CurrentDateTime`, read from the clock of the runs (`nowMs`), the date in the running user's time zone.

import { MS_PER_DAY, dateValue, datetimeValue, nowMs, type Value } from '@napex/apex-model';
import { offsetAt } from '@napex/apex-values';

export function flowClock(user: { readonly timeZone: string }): { date: Value; datetime: Value; ms: number; days: number } {
  const ms = nowMs();
  const days = Math.floor((ms + offsetAt(user.timeZone, ms)) / MS_PER_DAY);
  return { date: dateValue(days), datetime: datetimeValue(ms), ms, days };
}
