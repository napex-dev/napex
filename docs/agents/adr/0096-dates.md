# Dates, times and time zones follow the org's Java behaviour

## Context

The org carries out-of-range parts into the next unit, resolves daylight saving gaps with the earlier offset, and formats with a SimpleDateFormat subset that depends on locale.

## Decision

Date and time logic is written to the recorded cases, and zone offsets are cached per minute from 1973 on. Unrecorded formats, locales and inputs raise a Gap (Gaps `format in the locale <locale>`, `the date pattern letter <letters>`).

## Consequences

Do not rely on JavaScript Date parsing or two-digit year handling. The per-minute offset cache is only valid from 1973.

## In the code

- `packages/apex/classes/src/system/date-classes.ts`, `formatted`: The running user's locale and language are read only for a pattern with an `E` or `MMM`, so a runAs user whose record has no locale stops no other pattern.
- `packages/apex/values/src/dates/date-format.ts`, `formatPattern`: The week year and week of the year, of weeks that start on Sunday, the first holding 1 January (case tests/Tst_UserLocaleDates).
- `packages/apex/values/src/dates/date-format.ts`, `formatPattern`: English day names (case tests/Tst_CronNextFire); the names of another locale are not recorded (Gap `the date pattern letter EEEE`).
- `packages/apex/values/src/dates/date-format.ts`, `ENGLISH_MONTHS`: Month names are English under every recorded locale and language, alone or beside a day (cases dates/120, tests/Tst_MonthNamesLocale); a locale or language outside those is not recorded (Gap `the date pattern letter MMM in the locale ...`).
- `packages/apex/values/src/dates/date-format.ts`, `formatPattern`: Day number of the week, Monday = 1 ... Sunday = 7; not locale-dependent (case dates/005).
- `packages/apex/values/src/dates/date-format.ts`, `weekOf`: A week belongs to the year of its Saturday, in en_US and da_DK alike (case tests/Tst_UserLocaleDates).
- `packages/apex/values/src/dates/date-zones.ts`, `WHOLE_MINUTES`: From 1973 on every zone changes its offset at a whole minute (Hebron at 00:01 in 2011), so one answer holds for the minute.
- `packages/apex/values/src/dates/date-zones.ts`, `offsetAt.ofDay`: Two changes of a zone's offset since 1973 are at least a week apart (read from the zone files of macOS), so a day that starts and ends on one offset has it throughout.
- `packages/apex/values/src/dates/date-zones.ts`, `offsetOf.wall`: Date.UTC maps the years 0-99 to 1900-1999, so build the wall clock the way dayNumber does.
- `packages/apex/values/src/dates/date-zones.ts`, `localToUtc`: The instant of a local wall clock time. A time in the gap of a spring forward and an ambiguous time in the fall back both use the offset from before the transition (case dates/002: 2:30 on 2024-03-31 in Paris is 01:30Z).
- `packages/apex/values/src/dates/dates-parse.ts`, `usDay`: The day number of `M/d/yyyy` parts; a two-digit year is the one within 80 years back and 20 ahead, as Java reads it.
- `packages/apex/values/src/dates/dates.ts`, `builtDay`: A month or day out of range carries into the next unit: month 0 is last December, day 0 the month before's last (case dates/071).
- `packages/apex/values/src/dates/dates.ts`, `parseDatetime`: Local wall clock milliseconds of `yyyy-MM-dd HH:mm:ss`.
- `packages/apex/values/src/dates/dates.ts`, `parseDatetime.m`: Spaces before and any text after the seconds are left out, a further digit among it (cases dates/072, tests/Tst_Q90Text).
- `packages/apex/values/src/dates/dates.ts`, `parseDatetime`: Hours past 24 roll into the next day; text that is no date and time is a TypeException (case dates/011).
- `packages/apex/classes/src/system/date-classes.ts`, `register.statics.valueOf`: An Object: a Date is itself, a Datetime its GMT day; any other value is refused with its Java text (case dates/010).
- `packages/apex/classes/src/system/date-classes.ts`, `register.statics.valueOf`: A Long is milliseconds since the epoch, as Datetime.newInstance(Long) (case dates/006).
- `packages/apex/classes/src/system/date-classes.ts`, `statics.newInstance.impl`: Parts past their unit carry, past midnight starts over, and a negative part counts backwards (cases dates/071, tests/Tst_Q90Text). A year outside 1 to 9999 is a Gap: the org answers Date.newInstance(-1, 1, 1) with 0002-01-01.
