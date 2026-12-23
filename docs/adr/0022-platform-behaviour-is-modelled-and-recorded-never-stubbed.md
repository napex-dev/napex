# Platform behaviour is modelled and checked against a real org, never stubbed

A native class in the `System` namespace does what the org does, or it is a gap. It never returns defaults the way a package stub does. A runtime that quietly returns null for `EventBus.publish` or `Approval.process` gives tests that pass locally and fail in the org, and then Napex is of no use. Every member is checked against a recording from a real org: a scratch org created from the maintainer's Dev Hub (alias `DevHub`), never from an org people work in. Without a recording, the behaviour is a guess.

The same rule covers declarative automation. Napex will run the org's **order of execution**: before-save flows, validation rules, duplicate rules, assignment rules, workflow rules, after-save flows and roll-up summaries, around the trigger events it already runs (docs/adr/0016). Then users can see locally what a save really does. Today these steps are skipped without any notice.

## Scope and order

1. **Now:** the gaps that block the most test methods, plus the documented `System` classes that only compute (no org configuration needed), such as `Url`, `TimeZone`, `Version`, `JSONGenerator` and `JSONParser`. A small, purely computational class is built in full. A large class is built member by member as tests reach it.
2. **Later, in its own design:** the order of execution and its steps (flows, validation, duplicate and assignment rules, workflow rules), `Approval` with multi-step approval processes and their actions, and platform-dependent classes (`BusinessHours`, `Site`, `Network`, `Search`).

Where configuration comes from: setup records (`BusinessHours`, `Holiday`, `Network`, `Site`) come from the mirror (docs/adr/0019). Custom labels, automation and approval process definitions come from the project's source folders, which are what gets deployed. SOSL matches the org exactly in tests (empty unless `Test.setFixedSearchResults` sets results) and searches the in-memory org outside tests.

## Considered options

- **Stub platform classes like managed packages (docs/adr/0007).** This was rejected. A package's behaviour is the user's to fake. The platform's behaviour is known and can be recorded, so a stub would only hide a wrong result.
- **Keep automation as a known limit.** This was rejected. Tests that depend on a validation rule or a flow give wrong results today, and nothing says so.

## Consequences

- Stubs remain only for managed packages (docs/adr/0007).
- Open for the order-of-execution design: whether active automation on an object that Napex does not model yet stops with a gap or prints a warning. Making it a gap will lower the passing count, because some passes today are false.
- `AccessLevel` and `USER_MODE` are accepted and ignored for now, which matches the admin-only verification. `System.runAs` switches the running user (`UserInfo`, the default `OwnerId` and `CreatedById`) but does not enforce sharing.

## Amendment: save checks and the parent save

"Automation comes from the project's source folders" holds for validation rules and duplicate rules too: they run from their source files only, and the mirror holds the names of the org's active ones so that a run can warn about a rule source lacks (docs/adr/0025, which replaced the first version of docs/adr/0024 that read the definitions into the mirror). The parent save a child's roll-up change causes is built with the save checks, so "Not modelled" below no longer stands (docs/adr/0024).

## Amendment: roll-up summary fields are computed on read

A roll-up summary field has no stored value. SOQL computes it when it reads one, in SELECT, WHERE, ORDER BY and aggregates, and through relationships (`Parent__r.Total__c`), from the non-deleted child rows in the run's org store, at the same hook as a formula field (docs/adr/0021). A formula over a roll-up reads the computed value. `Formula.recalculateFormulas` reads a roll-up the SObject holds as it holds it, and the saved record's value when the SObject has an Id and lacks the field.

The definition is in the mirror, in the field's `rollup` key (docs/adr/0008): the child object, the child's lookup to this object, COUNT, SUM, MIN or MAX, the summarized field and the filter items. The describe says only that the field is calculated, so the mirror reads the definition from the Tooling API's `CustomField.Metadata` (`summaryForeignKey`, `summaryOperation`, `summarizedField`, `summaryFilterItems`), as it reads `formulaTreatBlanksAs`, and from source. A roll-up whose metadata cannot be read stays as before and reads null, and the mirror pull lists it in `skipped`. A mirror built before this change has no `rollup` keys: build it again.

What the cases pin (soql/120-129): COUNT and SUM of no rows are 0, MIN and MAX null; a child row with no value in the summarized field is skipped; a deleted child does not count, and undelete brings it back (an undeleted master brings back the children its deletion took with it); a text `equals` filter is exact, not case-insensitive, and ignores spaces at the value's edges; GROUP BY a roll-up is refused as a whole with `field 'X' can not be grouped in a query call`. A filter operation or value shape no case pins (`valueField`, `includes`, `within`, a date filter that is not a plain date) is a gap, not a guess; the text operations `contains`, `notContain` and `startsWith` are read as case-insensitive, unrecorded.

**Not modelled (the order of execution, above).** In the org, a child insert, update, delete or undelete also saves the parent record: its triggers, record-triggered flows and validation rules run, its LastModifiedDate and SystemModstamp move, and a rule that fails on the parent fails the child's DML. Until the order of execution is built, a child change updates what a query reads from the parent and does nothing else to the parent.

**Consequence.** A roll-up read in a trigger on the child, in the same transaction, sees the child's change as soon as the child is stored; in the org it sees it only as far as the order of execution allows. No case pins a read inside the child's own trigger. The scan of the child rows is linear in the store; an index on (child object, lookup Id) is the follow-up if a project's tests are slow.
