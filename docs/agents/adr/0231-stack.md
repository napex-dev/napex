# Call depth and stack traces reproduce what the org prints and limits

## Context

Apex limits the call stack to 1000 and its stack traces name frames and lines in specific ways.

## Decision

The run tracks the latest source location and records the stack where an exception is first raised. Anonymous Apex starts at depth 2, async jobs and triggers run on stacks of their own, and platform-raised errors show `External entry point` or `(System Code)`.

## Consequences

Deep recursion needs a larger JavaScript stack than Node's default, and overflowing it is reported as a Gap.

## In the code

- `packages/apex/interpreter/src/index.ts`, `newRuntime.runAnonymous`: Apex allows 1,000 nested calls; the interpreter needs ~2 MB of JS stack for that.
- `packages/apex/interpreter/src/index.ts`, `runEntry`: Apex allows 1,000 nested calls; the interpreter needs ~2 MB of JS stack for that.
- `packages/apex/interpreter/src/run/run.ts`, `MAX_STACK_DEPTH`: Apex's call-stack limit. Observed in a scratch org (cases core/028-030): an anonymous script starts at depth 2, every user or native method call adds one, and the call that would reach 1001 throws an uncatchable LimitException.
- `packages/apex/interpreter/src/run/run.ts`, `Run.here`: The latest place in the source that could raise or call: an error's location, and a frame's line in stack traces.
- `packages/apex/interpreter/src/run/run.ts`, `Run.onOwnStack`: Raised by the job runner itself, outside any Apex frame of the job: "External entry point".
- `packages/apex/interpreter/src/run/exceptions.ts`, `testFailure.platform`: Raised by the platform with no line and no Apex frame: the org names the platform as the caller (case tests/Tst_Batch).
- `packages/apex/interpreter/src/host/entry.ts`, `withLoc`: Runs code for a node: `here` is the node while it runs. Attaches the location to errors raised without one, and records the call stack of native-raised exceptions for their stack trace (docs/explanation/design/language.md).
- `packages/apex/interpreter/src/calls/construct.ts`, `newUser.origin`: The native part records where `new` ran, whatever constructors run in between (case exceptions/036).
- `packages/apex/interpreter/src/database/dml-statements.ts`, `runAs`: Raised by the platform, not by a line of the test: the org reports no line.
- `packages/apex/interpreter/src/calls/new-instance.ts`, `refused`: Raised in platform code: an uncaught one's stack trace starts with "(System Code)".
- `packages/apex/interpreter/src/calls/members.ts`, `statics`: The org names the frame of static field initializers and static blocks after the class itself (case exceptions/046).
- `packages/apex/interpreter/src/run/run.ts`, `Run.throughPlatform`: A callback the platform runs has a "(System Code)" frame between its own frames and those of its caller, and a refusal of a Continuation call starts with one (case tests/Tst_ContinuationThrown).
- `packages/apex/interpreter/src/calls/stubs.ts`, `typeError`: Raised in platform code: an uncaught one's stack trace starts with "(System Code)" (case tests/Tst_StubCallable).
- `packages/apex/interpreter/src/run/exceptions.ts`, `testFailure.outsideApex`: Assert.fail puts "External entry point" above the Apex frames (tests/Tst_UserDefaults, tests/Tst_StubCalls). System.assertEquals does not, also after Test.createStub ran (tests/Tst_ConnectApiStubbedOutput).
- `packages/apex/interpreter/src/run/transaction.ts`, `jobOf.begin.run`: Raised outside any Apex frame of the job: "External entry point" (Run.onOwnStack).
