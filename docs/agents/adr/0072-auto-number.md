# Auto numbers are given only when their full text can be known

## Context

Display formats of standard objects are not in any describe, and it is not recorded which time zone date tokens use (Gaps `<field>: its date tokens while GMT and the org's time zone are on different dates`, `<field>, whose display format is not known`).

## Decision

Recorded standard formats are listed by hand, and a number with date tokens gets a value only when GMT and the org zone agree on the date. A record left without a value stands for a Gap.

## Consequences

Do not pick a time zone or invent a format to fill the value. Stored numbers survive every later save.

## In the code

- `packages/org/src/records/store/auto-number.ts`, `Clock`: The time zones a date token may be read in. Recorded: not the running user's. Whether it is GMT or the org's default zone is not, so a number with date tokens has a value only while both are on the same date.
- `packages/org/src/records/store/auto-number.ts`, `STANDARD_FORMATS`: The formats of standard objects' auto numbers, which no describe says: each as recorded (case dml/469), with the number a new org starts from.
- `packages/org/src/records/store/auto-number.ts`, `STANDARD_FORMATS.DuplicateRecordSet.Name`: Case dml/502 shows the shape; where an org's numbering starts is its own.
- `packages/org/src/records/store/auto-number.ts`, `highestAutoNumber`: The split alternates literal text and tokens; every run of zeros holds the same number.
- `packages/org/src/records/store/auto-number.ts`, `keepAutoNumbers`: Puts the stored record's auto numbers back in the fields about to replace its own: they keep their values through every save (case dml/377).
- `packages/org/src/records/store/auto-number.ts`, `unmadeFields`: The auto number fields a record the run stored has no value for, with each one's Gap. A seed record's blanks are its own.
