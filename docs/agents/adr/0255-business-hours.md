# Business hours are counted in wall time, from rows

## Context

BusinessHours is an object and, in the namespace System, a class with five static methods. What they count depends on hours and holidays that no row links: a query of Holiday does not say which business hours it closes.

## Decision

The calculation belongs to the org part and knows only hours, a time zone and holidays. The class is an adapter that holds each method's order of checks. Hours and holidays are read from their rows at each call, so a Holiday a test changes counts at once (case dates/131).

## Consequences

- A day is open from its start to just before its end in the time zone of the hours. Hours that are not active count as others do (cases dates/121-123).
- In the hour a change from summer time repeats, `diff` takes the earlier instant and the others the later one (cases dates/124, 128).
- Hours that are open all week with no holiday are plain elapsed time (case dates/128).
- The link from a holiday to its business hours is known for those in source. A seeded Holiday without it is a Gap, and one a test inserts closes none.
- A Holiday no org was asked about is a Gap when its hours are counted, and stops no code that leaves them alone (Gaps `business hours closed by a Holiday that is not all day and lacks a start or an end`, `business hours closed by a Holiday that does not end after it starts`, `a <type> Holiday whose recurrence fields do not fit its type`).
- The start date of a recurring Holiday with a start time is a Date that carries the time: its key has a fraction of a day (case dates/133).

## In the code

- `packages/org/src/records/business-hours/calculation.ts`, `instantOf`: A time zone that changes by other than one hour is not recorded (Gap `business hours over a time change of <minutes> minutes, in <zone>`).
- `packages/org/src/records/business-hours/calculation.ts`, `openSpans`: The search for open time ends after 400 years (Gap `business hours counted over more than 400 years`).
- `packages/org/src/records/business-hours/hours-of-run.ts`, `hoursClosedBy`: The link comes from the seed record, because no field of Holiday holds it.
- `packages/org/src/records/business-hours/recurrence.ts`, `fitting`: One rule for a saved Holiday and one that was there: an unfit recurrence would silently fall on no day.
- `packages/org/src/records/store/holiday-hours.ts`, `setupHoliday`: The first day of a recurring Holiday is reckoned when the setup records are read. A Gap met there is held as the value of both dates, and raised by whatever reads them.
- `packages/org/src/records/store/holiday-hours.ts`, `closedHoursColumn`: The names travel as JSON in a column no describe has, because every step between source and seed copies rows of scalars. Only this file writes and reads the JSON.
- `packages/org/src/records/store/holiday-hours.ts`, `startWithTime`: The fraction that a timed start date carries.
- `packages/org/src/saving/checks/refused-calls.ts`, `refusedCall`: BusinessHours takes no DML: one record throws, and so does a list, unless the save is partial, when each row fails (cases dates/127, 134).
- `packages/org/src/saving/objects/holidays.ts`, `erase`: A deleted Holiday is purged, because the org keeps none in a recycle bin (case order/060).
- `packages/apex/type-checker/src/types/typing.ts`, `classOfObjectName`: The bare name is the class only as the target of a static call, and the object everywhere else (cases compile/318, 319).
