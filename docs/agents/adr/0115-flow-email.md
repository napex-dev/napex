# Send Email and Email Alert refuse and render as the org does and do not count against the Apex email limit

## Context

The email actions have their own error texts and ignore some Flow Builder inputs.

## Decision

A stored template is rendered as Messaging.renderStoredEmailTemplate does, render failures and empty recipient lists fail the save with the org's codes, and unrecorded combinations raise a Gap (Gap `Send Email with a template that fails to render (<message>)`).

## Consequences

Counting these sends in Limits.getEmailInvocations, or checking for an address when a template is used, would differ from the org.

## In the code

- `packages/flow/src/elements/email-action.ts`, `compileInput`: An input's value: the Flow Builder's `inputConfiguratorMode` beside the value is no part of it; `recipientAddresses` is a list of `collectionElements`, each a value.
- `packages/flow/src/elements/email-action.ts`, `threadingOff`: `addThreadingTokenToBody` named with no value (the box left off) or false changes nothing (case dml/311); true adds a token to the body, which no recording shows (Gap `Send Email with the input addThreadingTokenToBody`).
- `packages/flow/src/elements/email-action.ts`, `renderTemplate`: The stored template of `emailTemplateId` rendered for `recipientId` and `relatedRecordId` as Messaging.renderStoredEmailTemplate does (cases tests/Tst_RenderTemplate, dml/262): the send then needs no address. A template that fails to render, or an id that is blank, is a refusal (case tests/Tst_RenderTemplateFlowErrors); any other failure to render is a gap.
- `packages/flow/src/elements/email-action.ts`, `renderTemplate`: A template id that is blank because the template does not exist (case tests/Tst_RenderTemplateFlowErrors).
- `packages/flow/src/elements/email-action.ts`, `renderTemplate.render`: A template that fails to render fails the save with the code EMAIL_TEMPLATE_PROCESSING_ERROR and the text after the render's own code (case tests/Tst_RenderTemplateFlowErrors).
- `packages/flow/src/elements/email-action.ts`, `compileSendEmail`: Send Email. The org sends it without adding to `Limits.getEmailInvocations` (case dml/210): nothing here counts against the Apex limit. Recipients are `emailAddresses` or the `recipientAddresses` collection (case dml/256). The sender is the current user by default or by `senderType` CurrentUser; an org-wide address that exists in the org sends too. An org-wide address the org lacks, and a recipient collection with no address, fail the interview with the org's errors (case dml/257). A sender of any other kind, and an email with no address input and no `recipientId`, are gaps.
- `packages/flow/src/elements/email-action.ts`, `compileSendEmail.refuse`: An email the org refuses (case dml/257) fails the interview with the status code and text. What a fault connector reads from it is unrecorded: a gap (Gap `Send Email that fails (<code>) on a path with a fault connector`).
- `packages/flow/src/elements/email-action.ts`, `compileSendEmail.run`: The text True turns the template on as the checkbox does (case tests/Tst_FlowEmailTemplateString).
- `packages/flow/src/elements/email-action.ts`, `compileSendEmail.run`: A recipient collection with no address in it is the org's "0 recipients"; no address input and no `recipientId` is unrecorded (Gap `Send Email without an address`).
- `packages/flow/src/elements/email-action.ts`, `compileEmailAlert`: Email Alert: `actionName` is `<Object>.<Alert>`. The alert and its template must be in the project's source; one that is not is a gap naming the flow and element. Like Send Email it adds nothing to the Apex email invocations (case dml/211).
- `packages/flow/src/elements/email-action.ts`, `compileSendEmail.log`: With `logEmailOnSend` the send leaves records (cases dml/998, 999; from a template dml/1161, 1164, where a refused recipient or a template that fails to render fails the save). Without it, `recipientId` alone is no recipient: the org answers "0 recipients", whatever the Id is of (cases dml/999, 1159). It sends from the current user or from an org-wide address (cases tests/Tst_FlowEmailLogOrgWide, Tst_FlowEmailLogOrgWideRefused); the default workflow user is a gap.
