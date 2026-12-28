# System.schedule reads Quartz expressions only as far as recordings and Quartz rules support

## Context

The org accepts more cron shapes than have been recorded, and next fire times depend on the scheduling user's time zone.

## Decision

Expressions are checked and evaluated in the scheduler's time zone; shapes that are not read give a Gap. The search horizon covers a 29 February job.

## Consequences

A scheduled job's CronTrigger row stays waiting in a test. New field syntax needs a recording.

## In the code

- `packages/org/src/jobs/job-rows.ts`, `SCHEDULED_APEX`: CronJobDetail JobType of a scheduled Apex job (case tests/Tst_B3_AsyncJobRows scheduleRow).
- `packages/org/src/jobs/job-rows.ts`, `cronRecord`: A year already past (case tests/Tst_CronYear pastYear): the org refuses the schedule.
- `packages/org/src/jobs/cron-expression.ts`, `checkCron`: Checks a cron expression as far as the recorded cases go (tests/Tst_Schedule, Tst_CronInvalid); anything else is a gap.
- `packages/org/src/jobs/cron.ts`, `values`: The values of a field within \[min, max\]: `*`, `?`, a number, a name, a range `a-b`, a step `a/n` or `*\/n`, and lists of them. Null for what is not read: `L`, `W`, `#` and anything malformed.
- `packages/org/src/jobs/cron.ts`, `HORIZON_DAYS`: How far ahead a match is looked for: a yearly job on 29 February needs 8 years.
- `packages/org/src/jobs/cron.ts`, `nextFireTime`: The first instant after `after` the expression fires, read in the time zone `tz` of the user who schedules it (02:30 is 10:30Z for a Los Angeles user in winter, 17:30Z for Tokyo). Fields can be `*`, `?`, numbers, names, ranges, steps and lists, and the day of month can be `L`, the last day. Null where the shape is not read (`W`, `#`, `5L`, a malformed expression) or nothing matches within eight years.
- `packages/org/src/jobs/cron.ts`, `nextFireTime.f`: Fields past the seventh are ignored (case tests/Tst_CronInvalid tooManyFields).
- `packages/org/src/jobs/cron.ts`, `nextFireTime.search`: Quartz wants one of the two day fields to be `?`; when both are given, either one matching fires.
- `packages/org/src/jobs/cron.ts`, `nextFireTime`: Years listed by number are looked at one at a time from this year on, however far off (cases tests/Tst_CronYear: 2090, 2099, 2100).
