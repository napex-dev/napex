# Duplicate rules are evaluated only for the matching they were recorded to do

## Context

Matching rules can be fuzzy, filtered and combined with logic, and the org refuses or allows a save depending on the rule's action and options.

## Decision

Only exact matching is evaluated, a fuzzy method is named as a Gap before any item is compared, and filters follow recorded comparison rules.

## Consequences

Short-circuit evaluation must not hide an unsupported part of a rule. Rows in the same DML call do not see each other.

## In the code

- `packages/apex/classes/src/database/duplicate-results.ts`, `matchedRecord`: The record a match names, as a query for it returns it: its Id (case dml/145), and from FindDuplicates its Name too (case soql/247).
- `packages/org/src/saving/duplicates/duplicate-search.ts`, `matchRecordQuery`: A Contact the standard rule matches: the fields of its list that hold a value, with the account and owner but not their lookup fields (case soql/318).
- `packages/apex/classes/src/database/duplicate-results.ts`, `matching`: A matching rule that found nothing names itself by an Id of the org's, which differs per org.
- `packages/apex/classes/src/database/duplicate-results.ts`, `register.instance.getEntityType`: The standard Contact rule names Contact even where it found nothing (case soql/318).
- `packages/apex/classes/src/database/duplicate-results.ts`, `register.instance.getMatchConfidence`: An exact match, the one method run here, has confidence 100 (case soql/247).
- `packages/org/src/saving/duplicates/duplicate-rules.ts`, `exactKey`: A value as exact matching compares it: text without regard to case or the spaces around it (`C-1` matches `c-1` and ` C-1 `; cases dml/145, 149).
- `packages/org/src/saving/duplicates/duplicate-rules.ts`, `itemMatches`: Whether one item of a matching rule finds the two records alike. A blank matches a blank only where the item allows it.
- `packages/org/src/saving/duplicates/duplicate-rules.ts`, `combined`: Whether `count` items hold together, as a test of what each item says. Without a filter logic every item must hold, and the first that does not ends the check; with one, every item it names is evaluated.
- `packages/org/src/saving/duplicates/duplicate-rules.ts`, `matchesOf`: The stored records a matching rule finds for the row, in the order they were stored. Rows of the same DML call do not see each other (case dml/145).
- `packages/org/src/saving/duplicates/duplicate-rules.ts`, `matchesOf.fuzzy`: A fuzzy method is not evaluated; it is named before any item is compared, so a short-circuit cannot pass over it. A record to compare with exists (`hasRecords`), so these gaps do not wait for the loop.
- `packages/org/src/saving/duplicates/duplicate-rules.ts`, `matchesOf`: The org refuses to deploy NOT in a matching rule's logic; a duplicate rule's filter takes it (case dml/357).
- `packages/org/src/saving/duplicates/duplicate-rules.ts`, `textCondition`: One condition on a text value, compared without regard to case. A blank is empty text: `LeadSource equals Web` fails on it and `notEqual Web` holds (cases dml/254, 306).
- `packages/org/src/saving/duplicates/duplicate-rules.ts`, `orderCondition`: One condition on a number or a date: the four comparisons, false on a blank (case dml/306). Equality on them is not recorded (Gap `duplicate rule <object>.<rule>: equals on the non-text field <field>`).
- `packages/org/src/saving/duplicates/duplicate-rules.ts`, `meetsFilter`: Whether the saved record meets the rule's conditions, combined by its filter logic or all of them; a record that does not is not checked, whatever is stored (cases dml/253, 254, 306).
- `packages/org/src/saving/duplicates/duplicate-rules.ts`, `found`: With no other record to compare with, nothing can match, whatever the rule is.
- `packages/org/src/saving/duplicates/duplicate-rules.ts`, `duplicateErrors`: An update that leaves every matched field as it was is not checked: a stored duplicate can be renamed (case dml/149).
- `packages/org/src/saving/duplicates/duplicate-rules.ts`, `duplicateErrors`: A blocking rule refuses whatever DuplicateRuleHeader.allowSave says (case dml/145). A rule that allows the save with an alert refuses it too, unless allowSave is true; one that only reports lets it through (case dml/149).
- `packages/org/src/saving/duplicates/duplicate-rules.ts`, `changesMatchedField.raw`: A change of case alone is a change: the rule then finds the other record (case dml/149).
