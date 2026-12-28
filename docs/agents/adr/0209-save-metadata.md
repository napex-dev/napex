# Describes carry the save rules as metadata, with filter logic parsed in one place

## Context

Validation, duplicate, matching, workflow and sharing rules come from source and are run or read by the save.

## Decision

The describe holds them in the order the org reports. One parser reads the numbered filter logic of flows, duplicate and matching rules and workflow rules; what an item means stays with each caller.

## Consequences

Parts that no recording covers are dropped with a mark or raise a Gap. Criteria-based sharing rules are read and give nothing in a test, as recorded (Gap `workflow rules: <what>`).

## In the code

- `packages/apex/model/src/filter-logic.ts`, `FilterLogic`: A parsed filter logic, evaluated as often as needed by giving it what its parts mean. Every item it names is asked for, left to right, before the results combine; a caller that short-circuits gives closures as its results.
- `packages/apex/model/src/filter-logic.ts`, `parseFilterLogic`: The logic over `items` numbered items (from 1): NOT binds tightest, then AND, then OR, and brackets group. Undefined when it cannot be read as that in full (a missing bracket, another word or sign, an item number out of range, anything left over): the caller raises its Gap. NOT is recorded for a flow's conditions and Get Records (case dml/356), a duplicate rule's filter (dml/357) and a workflow rule (workflow/015); the org deploys no matching rule with it. What NOT of a query condition means is the query engine's (case soql/215).
- `packages/apex/model/src/sobject-schema.ts`, `SObjectDescribe.validationRules`: The object's active validation rules from the source folders, in the order the org reports their errors (docs/explanation/design/saves.md).
- `packages/apex/model/src/sobject-schema.ts`, `SharingRule`: A sharing rule of an object: an owner-based rule gives the records owned by `from` to `to` at the access level; a criteria-based one is read and not applied (docs/explanation/design/access.md).
- `packages/apex/model/src/sobject-schema.ts`, `DuplicateRule.filter`: Conditions on the saved record (duplicateRuleFilter), in the order the rule numbers them, combined by `filterLogic` or all of them (cases dml/253, 306).
- `packages/apex/model/src/sobject-schema.ts`, `Rollup.groupable`: A field the platform keeps as a roll-up, which SOQL groups by as it does a stored field.
