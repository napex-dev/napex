# Each test method is a run of its own, seeded from @TestSetup

`napex test <Class[.method,...]>` runs a loaded `@IsTest` class's test methods: methods with `@IsTest` or the `testMethod` modifier, in name order. Each method runs in a new `Interpreter`, so its statics, enum constants and plugin run state (docs/adr/0011) start fresh, as a test method in the org is a transaction of its own. An uncaught exception fails the method; the result carries the org's `Type: message` and the stack trace, innermost frame first.

`@TestSetup` methods run once, in an interpreter of their own. A plugin whose run state should reach the test methods passes `carry` to `NativeContext.runState`: a function that copies the state. Each test method starts with a fresh copy of every carried state; anything without `carry` starts empty. The `database` plugin carries the org store's records and Id counters, not its savepoints. Statics set in setup do not reach the methods.

What the org does, from test cases `tests/Tst_*.cls` (recorded with `sf apex run test`):

- **Isolation.** A method sees no records another method made, and no org data. Statics start at their initial values in every method.
- **Setup.** Each method sees what `@TestSetup` inserted, and changes to it do not reach the next method.
- **Setup failure.** When setup throws, every test method fails with setup's exception and stack trace (`Class.Tst_SetupFails.makeData: line 5, column 1`).
- **Failures.** `System.AssertException: Assertion Failed: msg: Expected: 2, Actual: 1`; a user exception prints its qualified name (`Tst_Outcomes.BoomException: boom`). Stack trace lines are `Class.<Class>.<method>: line N, column 1`, joined with newlines.
- **Asserts cannot be caught.** `System.AssertException`, even one made with `new`, skips every catch clause and every finally block, like `LimitException` (cases exceptions/037, 038). So a test cannot catch its own failed assert.

A **test case** in the conformance suite is a `.cls` file outside a `classes/` folder. Recording deploys its folder and runs the class with `sf apex run test --synchronous`; the recording keeps each method's outcome, message and stack trace. Each method's Ids are masked on their own. Debug output is not recorded for test cases.

## Considered options

- **Reset one interpreter between methods.** Every piece of per-transaction state (statics, enum constants, run states, the call stack) would need a reset, and a missed one leaks between methods. A new interpreter costs nothing measurable.
- **Run @TestSetup before every method.** Simple, but setup cost multiplies by the method count and the gate is two seconds per class. It would also give each method new Ids, where the org's methods see setup's records with the same Ids.
- **A clone hook on the plugin, not on runState.** The state's owner knows how to copy it at the moment it creates it; a per-key `carry` needs no registry of its own.

## Consequences

- `@IsTest(SeeAllData=true)` on the class or method is reported as a gap: Napex has no org data to show.
- Debug output of each method is kept (`--verbose`), but not compared with the org.
- `Test.startTest`/`stopTest`, async work, limits and triggers are not yet part of a run; they come next in Phase 4.
- The org runs test methods in an order it does not promise; Napex runs them in name order, which cannot change a result because methods share nothing.
