# Email is never delivered, but is validated, counted and recorded as the org does

## Context

Tests observe send results, errors, invocation limits and the activity records a send leaves.

## Decision

Messages are checked in the org's order, counted per limit context and reported as sent, with a Task and EmailMessage for messages related to a record. Unrecorded inputs are Gaps (Gap `sendEmail with the address <address>`).

## Consequences

Counting happens only for calls that did not throw before sending.

## In the code

- `packages/apex/classes/src/messaging/messaging.ts`: Email: Messaging.SingleEmailMessage, Messaging.sendEmail and the Limits that count it (cases messaging/*, tests/Tst_Email). Nothing is delivered. A message that the org would send is counted and reported as sent; what the org does with templates or attachments is a gap until recorded.
- `packages/apex/classes/src/messaging/messaging.ts`, `stringList`: The elements of a List\<String> argument; a null element is kept (case messaging/007).
- `packages/apex/classes/src/messaging/messaging.ts`, `flag`: A Boolean argument; the org's NullPointerException for null was recorded for saveAsActivity only (case messaging/007).
- `packages/org/src/saving/email/send-email.ts`, `targetProblem`: A message addressed by targetObjectId (cases messaging/121-123, tests/Tst_EmailTarget): the target must exist and be a User or a Contact; a User needs a body and saveAsActivity false; a Contact needs an address. Null is a message that is fine to send.
- `packages/org/src/saving/email/send-email.ts`, `problem`: A User Id stands for the user's address (messaging/150); other Ids are not recorded (Gap `sendEmail to the Id <id>`).
- `packages/org/src/saving/email/send-email.ts`, `problem.owa`: An address among the visible OrgWideEmailAddress rows sends and counts like any send (docs/explanation/design/principles.md).
- `packages/org/src/saving/email/send-email.ts`, `sendEmail.n`: A call that threw before sending is not counted (case messaging/003); the eleventh that did is a LimitException (messaging/006, tests/Tst_Email).
- `packages/apex/classes/src/messaging/messaging.ts`, `register.instance.setToAddresses`: setToAddresses(null) and setSubject(null) leave the field null (case messaging/001); the list is copied.
- `packages/apex/classes/src/messaging/messaging.ts`, `register.instance.toString`: Recorded in a one-off sandbox send (docs/explanation/design/principles.md); a result with errors is not recorded (Gap `String.valueOf of a SendEmailResult with errors`).
- `packages/org/src/saving/email/send-email.ts`, `reserveEmailCapacity`: What is reserved adds up and must stay within the single emails the org has left; a negative number gives some back (cases messaging/004, 125).
- `packages/org/src/saving/email/file-attachments.ts`, `fileRefusals`: Each refused file is one error, listed with the address errors and before the whatId is checked; a missing recipient or body is reported alone (cases messaging/011, 012). The content types that pass or fail are the recorded shapes, any other is a Gap.
- `packages/org/src/saving/email/file-attachments.ts`, `activityFileNames`: The Task lists the file names (case messaging/010). Only a list already in name order was recorded, and an unnamed file only on a send that hit the daily limit, so both are Gaps.
