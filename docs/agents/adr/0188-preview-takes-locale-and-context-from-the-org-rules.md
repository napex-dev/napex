# Locale and record context are derived the way the org and base components read them

## Context

Intl, CLDR and the base components do not count or name things the same way, and a record page passes more than the URL does.

## Decision

The preview converts Intl values to what the base components expect, keeps published defaults for keys it does not set, and fills in the object of a record Id.

## Consequences

Changing these conversions shifts dates, week starts or wire parameters without an error.

## In the code

- `packages/lightning/preview/src/modules/locale.ts`, `i18nOf`: A key left out keeps the published en-US default.
- `packages/lightning/preview/src/modules/locale.ts`, `i18nOf.week`: Intl counts the week's days from Monday as 1, the base components from Sunday as 1.
- `packages/lightning/preview/src/modules/locale.ts`, `i18nOf.pattern`: CLDR patterns, as the base date and time components read them.
- `packages/lightning/preview/src/session/prepare.ts`, `prepare`: The record's object is what a record page would pass with its Id.
- `packages/lightning/preview/src/modules/props.ts`, `propsOf`: A getter and its setter are one property, decorated on either.
- `packages/lightning/preview/src/modules/virtual.ts`, `virtualModule`: The language names months and days; it is the user's own setting, apart from the locale.
