# Fixed org lists are copied from a scratch org into the source

## Context

Org limits, permissionable standard fields and the Quiddity values cannot be derived from a project's metadata.

## Decision

They are kept as tables in the order and with the values the org reports. Limit usage is reported as 0, including the counted limits a run cannot measure.

## Consequences

The tables are updated from an org, not by hand-reasoning, and a standard object missing from the permissionable list is a Gap.

## In the code

- `packages/apex/classes/src/system/org-limits.ts`: OrgLimits.getAll, OrgLimits.getMap and System.OrgLimit (cases limits/013, 014, 017): the org-wide limits, by name. The names, their order and the limits are a scratch org's, recorded; a value is what the org reports at the start of a transaction. 72 of the 75 are 0 in every recording. DailyApiRequests changes with every call, and PermissionSets and ContentPublicationLimit count the org's data, which a run does not have: those report 0 usage, the way docs/explanation/design/principles.md reports 0 for the machine values (case limits/017 records what holds: never negative, never above the limit).
- `packages/org/src/access/permissions/permissionable-fields.ts`, `STANDARD`: The standard fields an org describes as permissionable, by standard object, read from the conformance org's describe.
- `packages/org/src/access/permissions/permissionable-fields.ts`, `takesFieldPermissions`: A custom field takes permissions unless it is a master-detail or required (a checkbox is never required in that sense); a standard one is as the org lists it.
- `packages/apex/classes/src/system/quiddity.ts`, `QUIDDITIES`: The org's order, ordinal 0 first.
