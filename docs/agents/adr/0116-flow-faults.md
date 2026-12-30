# A failed element is a fault of each interview it belongs to, worded as the org words it

## Context

The org gives different texts to a fault connector, to an unhandled failure and to Apex that started the interview.

## Decision

Rows that failed fault their own interviews and the others are saved again. An unhandled fault from Apex carries one generic FlowException text, and an interview that failed still gives its outputs. Where a text is not recorded, or carries the org's random error number where it must be exact, a Gap is raised (Gaps `a failed save: <code>`, `Invocable.Action of a flow whose Apex action fails`).

## Consequences

The leading space and other oddities of the messages are recorded behaviour. Error numbers are invented and cases mask them.

## In the code

- `packages/flow/src/elements/email-action.ts`, `refusal`: The work of an email the org refused: the interview's fault is the one it made (a batch so that the scheduler fails or routes it like any element's).
- `packages/flow/src/running/fault.ts`, `UNHANDLED_FAULT`: What the org tells Apex when an interview fails with no fault path: the cause stays in the org's logs (cases core/039, core/040). The recorded message starts with a space. In a test Apex reads the cause itself, `Fault.unhandled` (case tests/Tst_FlowInterviewFault).
- `packages/flow/src/running/fault.ts`, `isFault`: Whether an Apex exception thrown inside an element is a fault of the flow: one no catch clause could catch (a limit, an assertion) ends the run instead.
- `packages/flow/src/running/fault.ts`, `Fault.unhandled`: The cause as the org reports it when nothing handles the fault: the message with its link taken out, and an error number after an Apex error or a refused email, though not in a test (cases tests/Tst_S88Refusals, tests/Tst_FlowEmailLogOrgWideRefused).
- `packages/flow/src/running/fault.ts`, `apexFault`: The fault of an exception an Apex action's method threw (cases dml/180, 182). The org numbers the error it reports with random digits, and in a test reports no number (case tests/Tst_S88Refusals), so the digits are drawn anew for each fault and no code can depend on them.
- `packages/flow/src/running/interview.ts`, `startInterview`: A fault no fault connector handles fails the start with the org's one generic text, whatever the cause (cases core/040, dml/183).
- `packages/flow/src/running/interview.ts`, `startInterview`: An interview that failed has started all the same: its outputs read back as they stood (case core/040).
- `packages/flow/src/running/record-run.ts`, `runRecordFlows`: One flow at a time, an interview per row, the interviews of a flow in step. A row whose interview faulted with no fault connector is failed with the org's status code and message for it (case dml/180), one a Custom Error refused with its messages; an interview that has both has its fault only (case dml/364). A failed row still runs the flows after, and has the errors of them all in the order the flows ran (case dml/366).
- `packages/flow/src/elements/records/record-update-triggering.ts`, `compileTriggeringUpdate.onFault`: A failed save goes the fault connector's way, with the text of case dml/307. What the org says of one nothing handles is unrecorded: that failed save is a gap (Gap `a failed save: <code>`).
- `packages/flow/src/running/fault.ts`, `recordFailure`: Some refusals of a logged email reach the save under the status CANNOT_EXECUTE_FLOW_TRIGGER, with no status of their own before the text (`bare`, case dml/999).
- `packages/flow/src/running/fault.ts`, `queryFault`: A query the org refuses. A fault path and an Apex test read the query around the place that is wrong, cut as in a compile error (`query-excerpt.ts`); a save with no fault path gets the general text, in a test without an error number (cases dml/1211, tests/Tst_FlowFilterFault). The texts are worked out when read, since most of them are never shown and some are gaps.
- `packages/flow/src/running/interview.ts`, `startInterview`: Raised in platform code: an uncaught fault's stack trace in a test starts with "(System Code)" (case tests/Tst_FlowFilterFault).
- `packages/flow/src/elements/records/record-lookup.ts`, `requestOf.selected`: The column in the text counts the fields the query selects: Id, those of queriedFields and those of the filters. Without queriedFields the org selects what the flow reads later, so a flow that reads the record is a gap.
