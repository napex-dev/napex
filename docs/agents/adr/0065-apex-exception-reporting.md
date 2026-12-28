# ApexException carries how the org reports and catches each exception

## Context

The org differs between exceptions in what can be caught, which lines and frames a test result shows, and how trigger chains wrap failures.

## Decision

These differences are flags and data on ApexException that the code raising the exception sets. A NotImplementedError is never catchable by Apex code.

## Consequences

A Gap can never pass as a wrong answer. New reporting differences belong on the exception, not in the catch sites.

## In the code

- `packages/apex/model/src/errors.ts`, `TriggerChain`: How a DmlException relates to a failed chain of triggers (case triggers/023). `depth` is the save the trigger depth refused: the trigger that made it wraps it as any failure. A refusal is the wrapped one: every trigger frame above reports it unchanged, and the outermost save fails with it.
- `packages/apex/model/src/errors.ts`, `ApexException.loc`: Where it was thrown; the runtime fills in the current statement when omitted. `null` means the org reports no line, as for exceptions raised in platform code ("External entry point").
- `packages/apex/model/src/errors.ts`, `ApexException.object`: The Apex exception object. Set by `throw` in Apex code; for exceptions raised by native code the runtime creates it when a catch clause needs it (docs/explanation/design/language.md). Native code never sets it.
- `packages/apex/model/src/errors.ts`, `ApexException.uncatchable`: True for an exception no catch clause can catch and that skips finally blocks. The org does this for LimitException and AssertException (by type), and for the FinalExceptions of changing a read-only record or collection (cases metadata/007, 009-013, collections/009, 031, sobjects/051), not for every FinalException.
- `packages/apex/model/src/errors.ts`, `ApexException.data`: State for the exception class's `raised` hook beyond the message, such as a DmlException's failed rows. Native code sets it when it raises.
- `packages/apex/model/src/errors.ts`, `ApexException.systemCode`: Raised inside platform code: the org's stack trace starts with a "(System Code)" frame above the Apex frames (Test.startTest twice, case tests/Tst_Future). Native code sets it when it raises.
- `packages/apex/model/src/errors.ts`, `ApexException.bareInTestResult`: A test result reports the bare message, with no type and no stack ("Methods defined as TestMethod do not support Web service callouts", case tests/Tst_WebServiceMock).
- `packages/apex/model/src/errors.ts`, `ApexException.triggerChain`: Set on the DmlException of a save that a chain of nested triggers failed: the trigger frames above it pass it on unwrapped (case triggers/023).
- `packages/apex/model/src/errors.ts`, `ApexException.externalEntryOnly`: A test result reports "External entry point" and no Apex frame: raised by the platform before the Apex constructor body ran (ApexPages.Message(null, ...), case tests/Tst_ApexPagesMessageDetail).
- `packages/apex/model/src/errors.ts`, `ApexException.noApexFrame`: The org gives the exception no Apex frame, caught or not: getLineNumber() is -1 and the stack trace is "External entry point", inside a trigger too (a duplicate queueable signature in a test, case tests/Tst_UndoneSignature; outside one it has a line, case async/030).
- `packages/apex/model/src/errors.ts`, `ApexException.externalEntry`: Report "External entry point" above the Apex frames in test results (Assert.fail, tests/Tst_UserDefaults).
- `packages/apex/model/src/gap.ts`, `NotImplementedError`: A feature the runtime does not support yet. Never catchable by Apex code: it always stops the run, so a gap can never pass as a wrong answer.
