# Formula dates are UTC Date objects, times are milliseconds since GMT midnight, and the user's time zone is injected

## Context

A Date carries both dates and datetimes, and JS Date helpers roll over or remap some input.

## Decision

Dates are built with setUTCFullYear so years 0-99 stay literal, and parsing is strict. The calendar date of a datetime comes from the localDate option, while TIMEVALUE of a datetime gives the GMT time of day. Adding to a date drops the fraction of a day, and adding to a datetime rounds to the second.

## Consequences

Date.UTC must not be used for user input. Years below 1000 are formatted with four digits so they parse back.

## In the code

- `packages/formula/src/__tests__/date-time.test.ts`: Date.UTC maps years 0-99 onto 1900-1999, so these must not go through it
- `packages/formula/src/evaluator/coercion.ts`, `utcDate`: A UTC date from calendar components. `Date.UTC` maps years 0-99 onto 1900-1999, so the year goes through `setUTCFullYear`, which takes it literally. Out-of-range components roll over as usual.
- `packages/formula/src/evaluator/coercion.ts`, `strictUtcDate`: Like `utcDate` with a 1-based month, but returns null unless the components name a real date and time in years 1-9999, so nothing is silently rolled over into a different day.
- `packages/formula/src/evaluator/context.ts`, `SfTime`: 0–86400000 (ms since midnight, GMT)
- `packages/formula/src/evaluator/context.ts`, `EvaluationOptions.localDate`: The running user's calendar date of an instant, as a Date at UTC midnight. TODAY() and DATEVALUE(datetime) give dates in the user's time zone; without this, the UTC date.
- `packages/formula/src/evaluator/operators.ts`, `addDaysToDate.wholeDays`: Date (not DateTime): truncate fractional part
- `packages/formula/src/evaluator/operators.ts`, `addDaysToDate.ms`: DateTime: round fractional part to nearest second
- `packages/formula/src/functions/date-time.ts`, `addMonthsToDate`: Set day to 1 first to avoid overflow, then set month, then clamp day
- `packages/formula/src/functions/date-time.ts`, `registerDateTimeFunctions`: A Datetime's date in the user's time zone: 23:30 GMT is the next day in Paris (Napex case soql/072)
- `packages/formula/src/functions/date-time.ts`, `registerDateTimeFunctions`: A Datetime's time of day in GMT (Napex case soql/072)
- `packages/formula/src/functions/text-helpers.ts`, `formatDateValue.y`: Four digits, so years below 1000 read back through DATEVALUE and DATETIMEVALUE
