# Each org setting is true, false or unread, and is proven by the describe where possible

## Context

Some settings show as fields of Account, others only in Settings metadata, and some have no recording of an org with them on (Gap `org setting <name> = <value> (no recording covers it)`).

## Decision

A whole Account proves a setting either way and a partial one only proves presence. A schema whose settings contradict its describe is refused. A one-way setting needs a variant, and one with no variant opens the project but makes saves a Gap.

## Consequences

Unread must not be treated as false.

## In the code

- `packages/schema/src/settings.ts`, `DESCRIBE_PROVEN`: The settings the describe proves, each by a field of Account that exists with the setting and not without it. A whole Account proves them (they cannot be overridden); a partial one, as a schema built from source has, leaves them unread for a project to state.
- `packages/schema/src/settings.ts`, `provenBy`: What Account's fields prove. An Account that may have more fields than listed proves only what is there.
- `packages/schema/src/settings.ts`, `provenBy`: A stored object without fields has none listed (an empty list is left out of the file).
- `packages/schema/src/store.ts`, `SchemaStore.constructor.settings`: Settings the describe contradicts: the schema is not one org's.
- `packages/project/src/open/settings.ts`, `SWITCHABLE`: The settings a switch changes on any standard schema; the others are one-way, each with a variant of its own (docs/explanation/design/saves.md).
- `packages/project/src/open/settings.ts`, `settingsWithFlags`: The variant schema's settings with the flags' on top. A one-way setting the schema does not have, and no variant has either (`--multi-currency`), does not stop the project from opening: its schema is the variant's, and a save is a Gap naming the setting and the value (docs/explanation/design/saves.md), since no recording of an org with it exists (Gap `org setting <name> = <value> (no recording covers it)`).
