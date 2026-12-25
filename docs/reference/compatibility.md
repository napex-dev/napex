# Compatibility

What Napex does as the org does, and what it cannot do yet.

<!-- coverage:summary -->
**1,961 of 1,983** recorded behaviours match the org (98.9%).
<!-- /coverage:summary -->

Each one is a script that ran in a real org. [How that works](../explanation/how-napex-works.md#checked-against-a-real-org).

[Search the features, classes and methods](https://napex.dev/features) to see how Napex handles each. To check your own project, run [`napex gaps`](cli/gaps.md).

## Not built yet

These stop the test with `not implemented`:

- Approval processes.
- Outbound messages and time-dependent workflow actions.
- Fuzzy matching in duplicate rules, and rules that match another object.
- Teams, territories and external users in [record sharing](permissions.md#what-raises-a-gap).
- Multi-currency orgs.
- Some [flow elements, operators and resources](https://napex.dev/features#flows), such as Transform and adding to a number.
- Some [SOQL clauses and functions](https://napex.dev/features#soql-and-sosl), such as `FIELDS(ALL)`, `INCLUDES` and `CALENDAR_MONTH`.

> [!WARNING]
> These are skipped **without a message**: assignment, auto-response and escalation rules, entitlement processes, Process Builder, and flows started by a platform event or a schedule.

> [!NOTE]
> `Blob.toPdf` makes the org's own file for plain text in paragraphs. For other markup the file has the text without its layout, so its size and number of pages differ from the org's.

Two things are not run by design: screen flows, and the hidden code of [managed packages](../how-to/fake-a-managed-package.md).

> [!NOTE]
> Without an `ORDER BY`, the org returns rows and groups in no order you can rely on. Napex always gives the same one: rows as they were inserted, groups by their first row. Add an `ORDER BY` where a test needs an order.

## Known differences

Recorded in an org, and not matched yet. You can [build one](../how-to/contribute.md).

<!-- coverage:open -->
| Case | State | Feature |
| --- | --- | --- |
| `cache/013-capacity-used.apex` | Not built | `getCapacity() of a Platform Cache partition holding values` |
| `coverage/Tst_CovFolds.cls` | Differs |  |
| `coverage/Tst_CovSteps.cls` | Differs |  |
| `dml/501-npsp-standard-duplicate-rules.apex` | Differs |  |
| `dml/557-save-a-record-whose-put-id-is-no-id.apex` | Not built | `a DML statement on a record whose Id was put as a text that is no Id` |
| `formulaeval/020-decimal-repeating-results.apex` | Not built | `FormulaEval: a number result for the return type DECIMAL` |
| `formulaeval/021-decimal-whole-results.apex` | Not built | `FormulaEval: a number result for the return type DECIMAL` |
| `formulaeval/029-long-literals.apex` | Not built | `FormulaEval: a formula the parser refuses (a number literal with more digits than a double holds at line 1, column 12)` |
| `formulaeval/030-long-numbers-as-text.apex` | Not built | `FormulaEval: a formula the parser refuses (a number literal with more digits than a double holds at line 1, column 6)` |
| `formulaeval/031-includes-picklist.apex` | Not built | `FormulaEval formula: Field pick__c is a picklist field. Picklist fields are only supported in certain functions.` |
| `formulaeval/033-quotient-times-divisor.apex` | Not built | `FormulaEval formula: TEXT of a number with more than 15 significant digits` |
| `order/006-plan-probe-enhanced-email-off.apex` | Not built | `org setting enhancedEmail = false (no recording covers it)` |
| `strings/135-null-string-arguments-of-missing-methods.apex` | Not built | `String.indexOfAny(null)` |
| `tests/Tst_ApexClassRows.cls` | Differs |  |
| `uiapi/003-refused-object.uiapi.json` | Not built | `the permissions of the Standard Platform User profile, which the source does not hold` |
| `uiapi/028-save-lead.uiapi.json` | Differs |  |
| `uiapi/032-refused-delete.uiapi.json` | Differs |  |
| `uiapi/033-object-junctions.uiapi.json` | Differs |  |
| `uiapi/105-name-parts.uiapi.json` | Not built | `the message of INVALID_FIELD for the column MiddleName of Contact` |
| `uiapi/126-unknown-field.uiapi.json` | Not built | `the message of INVALID_FIELD for the column Nothing__c of Account` |
| `uiapi/130-unknown-relationship.uiapi.json` | Not built | `the message of INVALID_FIELD for the column Nothing.Name of Account` |
| `workflow/007-two-rules-set-one-field.apex` | Not built | `workflow rules: two rules that set Sb_Wf__c.Note__c to different values` |
<!-- /coverage:open -->
