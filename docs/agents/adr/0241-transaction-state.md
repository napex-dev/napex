# Run state lives for one transaction, and only committed states are carried to the next

## Context

Apex resets static state between transactions. The preview runs one transaction after another on one interpreter and on another thread.

## Decision

Static storage and enum constants are held per run, and native classes keep run state through the context, set only after init returns. Seed Ids are known to the run whether or not it sees the records. A host carries states on only after success, so not asking is the rollback. A job clears statics and run states but keeps enum constants, and a stop is signalled through shared memory and is not an ApexException.

## Consequences

State kept anywhere longer-lived would leak between tests. No catch or finally block sees a stop.

## In the code

- `packages/apex/model/src/enum-constant.ts`, `EnumConstant`: The native state of an enum constant. Enum constants are objects, one per constant per transaction.
- `packages/apex/interpreter/src/run/run.ts`, `RunSettings.existingIds`: The 15-character Ids of every seed record, seen by the run or not (ProgramPort.orgHolds).
- `packages/apex/interpreter/src/run/run.ts`, `Run.staticsOf`: Static field and auto-property storage per class, by declared name. Lives for one transaction.
- `packages/apex/interpreter/src/run/run.ts`, `Run.state`: Set after init returns: an init that itself asks for a state must not be overwritten.
- `packages/apex/interpreter/src/run/stop.ts`, `flag`: Memory shared with the host, which writes there the number of the work to stop. Unset outside a preview.
- `packages/apex/interpreter/src/run/transaction.ts`, `CarriedStates`: The states one transaction leaves for the next: the org's records, for one. Opaque to a host.
- `packages/apex/interpreter/src/run/transaction.ts`, `QueuedJob.begin`: Starts the job's transaction over what is committed now: fresh statics, limits and run states, but the carried ones. `run` runs the job in it. A job's transaction ends before the next one starts.
- `packages/apex/interpreter/src/run/transaction.ts`, `Transaction.states`: The states to carry on. Ask after the transaction succeeded: not asking is the rollback.
- `packages/apex/interpreter/src/run/transaction.ts`, `transaction.jobOf.begin`: The same interpreter, so what the job closed over stays valid. Enum constants are kept: a job's copy holds them.
- `packages/apex/interpreter/src/run/transaction.ts`, `api.auraMethod.fits`: Packages ship overloads: the one whose parameters are exactly the names passed, if there is one such.
