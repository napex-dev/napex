# Sending from an org-wide email address comes from a one-off sandbox send

`Messaging.sendEmail` with an `OrgWideEmailAddress` Id that exists among the visible setup rows (docs/adr/0019) succeeds and counts as an email invocation, in tests too. Its `SendEmailResult` prints as `Messaging.SendEmailResult[getErrors=();isSuccess=true;]`. A non-existent Id keeps the error recorded in the scratch org (cases/messaging/005).

**Source.** This is not from the conformance recorder, which only runs in the scratch org, and it has no case under `packages/conformance`. It is from one real send in a sandbox: anonymous Apex queried an existing address (IsAllowAllProfiles true, Purpose UserSelection), built a message with one To address, subject, plain body, `setOrgWideEmailAddressId` and `setSaveAsActivity(false)`. `getSenderDisplayName()` and `getReplyTo()` stayed null, `Limits.getEmailInvocations()` went 0 to 1 (limit 10), and the result had no errors. The unit test in `packages/runtime/test/email.test.ts` pins it.

Not evidenced, so still a NotImplementedError: an org-wide Id together with `setSenderDisplayName` (the org rejects it in reality), templates, a result with errors printed by `String.valueOf`.
