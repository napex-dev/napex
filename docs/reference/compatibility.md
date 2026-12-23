# Compatibility

What Napex does as the org does, and what it cannot do yet.

<!-- coverage:summary -->
**1,639 of 1,649** recorded behaviours match the org (99.4%).
<!-- /coverage:summary -->

Each one is a script that ran in a real org. [How that works](../explanation/how-napex-works.md#checked-against-a-real-org).

To check your own project, run [`napex gaps`](cli/gaps.md).

## Not built yet

These stop the test with `not implemented`:

- Approval processes.
- Outbound messages and time-dependent workflow actions.
- Fuzzy matching in duplicate rules, and rules that match another object.
- Teams, territories and external users in [record sharing](permissions.md#what-raises-a-gap).
- Multi-currency orgs.

> [!WARNING]
> These are skipped **without a message**: assignment, auto-response and escalation rules, entitlement processes, and Process Builder.

> [!NOTE]
> `Blob.toPdf` makes the org's own file for plain text in paragraphs. For other markup the file has the text without its layout, so its size and number of pages differ from the org's.

Two things are not run by design: screen flows, and the hidden code of [managed packages](../how-to/fake-a-managed-package.md).

## Known differences

Recorded in an org, and not matched yet. You can [build one](../how-to/contribute.md).

<!-- coverage:open -->
| Case | State | Feature |
| --- | --- | --- |
| `cache/013-capacity-used.apex` | Not built | `getCapacity() of a Platform Cache partition holding values` |
| `coverage/Tst_CovFolds.cls` | Differs |  |
| `coverage/Tst_CovSteps.cls` | Differs |  |
| `dml/367-text-too-long-and-the-before-triggers.apex` | Differs |  |
| `dml/501-npsp-standard-duplicate-rules.apex` | Differs |  |
| `formulaeval/020-decimal-repeating-results.apex` | Not built | `FormulaEval: a number result for the return type DECIMAL` |
| `formulaeval/021-decimal-whole-results.apex` | Not built | `FormulaEval: a number result for the return type DECIMAL` |
| `order/006-plan-probe-enhanced-email-off.apex` | Not built | `org setting enhancedEmail = false (no recording covers it)` |
| `tests/Tst_ApexClassRows.cls` | Differs |  |
| `workflow/007-two-rules-set-one-field.apex` | Not built | `workflow rules: two rules that set Sb_Wf__c.Note__c to different values` |
<!-- /coverage:open -->
