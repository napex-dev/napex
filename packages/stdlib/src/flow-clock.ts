// Flow clock: `$Flow.CurrentDate` and `$Flow.CurrentDateTime`, read from the clock of the runs (`nowMs`), the date in the running user's time zone.

import { MS_PER_DAY, dateValue, datetimeValue, nowMs, type NativeContext, type Value } from '@napex/plugin-api';
import { offsetAt } from './dates.ts';

export function flowClock(ctx: NativeContext): { date: Value; datetime: Value; ms: number; days: number } {
  const ms = nowMs();
  const days = Math.floor((ms + offsetAt(ctx.user().timeZone, ms)) / MS_PER_DAY);
  return { date: dateValue(days), datetime: datetimeValue(ms), ms, days };
}
