# Saves and Flow interviews meet only through ports in the Apex model

## Context

The Flow runner needs DML, queries and the formula engine, which the org's parts own, and a save, `Flow.Interview` and `Invocable.Action` need the runner.

## Decision

The runner implements FlowRunnerPort and reads the running program through FlowHost, which it declares. The standard library fills the host, and project connects the two and passes the runner to the runtime. Invocable actions are called in bulk, one request per interview.

## Consequences

The runtime and the save import no flow code, and the runner is tested with a fake host. A flow's DML is one partial statement, its queries count against limits, and a failed row is returned rather than thrown.

## In the code

- `packages/apex/model/src/flows.ts`, `RecordFlowRow.record`: `$Record`: the trigger copy of the row. A before-save flow writes to it, and what it writes is what the save stores.
- `packages/apex/model/src/flows.ts`, `RecordFlowFailure`: A row the flows failed: the save of that row fails with the errors of each flow in turn, the one of a fault no fault path handled (case dml/180) or the messages of the Custom Error elements its interview reached (cases dml/364, 366).
- `packages/flow/src/running/host.ts`, `FlowSaving.save`: One partial DML statement, which returns the rows that failed; each row of an update or a delete has its Id.
- `packages/flow/src/running/host.ts`, `FlowQuerying.queryMany`: Queries of one object that differ in their filters only (the Get Records of interviews of one save): counted as the one query the org makes for all of them; each query's own rows.
- `packages/flow/src/running/host.ts`, `FlowFormulas.clock`: `$Flow.CurrentDate` (a Date: today in the running user's time zone) and `$Flow.CurrentDateTime` (now).
- `packages/flow/src/running/host.ts`, `FlowFormulas.userRoleField`: `$UserRole.<field>`: the field of the running user's role (the `runAs` user's inside a block), null when the user has no role.
- `packages/apex/model/src/contract.ts`, `FlowRunnerPort`: The Flow runner as the runtime, the standard library and the order of execution reach it.
- `packages/apex/model/src/contract.ts`, `FlowRunnerPort.invokeFlow`: Runs a new interview of the flow of this name, as `Invocable.Action` does: with the inputs an Apex `Map<String, Object>` holds, and a fault no fault path handles returned, not thrown. Undefined when the project has no flow of the name.
- `packages/apex/model/src/contract.ts`, `FlowRunnerPort.runRecordFlows`: Runs each named flow for every row, one flow after the other, and the interviews of a flow in step. A gap is thrown when reached. A row whose interview faulted, or that a Custom Error refused, is returned with the errors of every flow: it still runs the flows after.
- `packages/apex/model/src/flows.ts`, `InvocableAction.call`: One call of the method with one request per interview, each holding its inputs by name (an input left out is null). Returns one result per request, each holding its outputs by name. An exception of the method is thrown as it is.
- `packages/apex/model/src/flows.ts`, `InterviewState.inputs`: The values the caller gave, by lowercase name: one for a name the flow does not declare as input is ignored.
