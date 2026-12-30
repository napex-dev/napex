# Email sends and template rendering reproduce only the recorded records and merge fields

## Context

A send related to a record leaves a Task and an EmailMessage, and templates have two merge syntaxes with different prefix rules.

## Decision

Activity rows and merge output follow the recorded cases, and checks for whatId are split between the activity module and the send. Template kinds and values that are not recorded are Gaps (Gaps `sendEmail with a template`, `sendEmail with a Lead as targetObjectId`).

## Consequences

A merge field of a missing record is blank in the recorded cases, while an unknown prefix is an error or a Gap depending on the syntax.

## In the code

- `packages/org/src/saving/email/email-activity.ts`, `whatProblem`: The refusal of a whatId, or null when the record is one a send may relate to. A User with saveAsActivity is refused in send-email.ts; a send that does not save the activity is a Gap.
- `packages/org/src/saving/email/stored-template.ts`, `merge.out`: Recipient is the who; any other prefix is the object of the what, and is unrecognized without it (case tests/Tst_RenderTemplate).
- `packages/org/src/saving/email/stored-template.ts`, `renderStoredTemplate`: The subject and bodies of a stored template with its merge fields filled from `whoId` and `whatId`. A custom template without a plain text body renders for a logged send only. A merge field of a record that is null or lacks the field is blank. Visualforce and HTML (letterhead) templates are a Gap.
- `packages/org/src/saving/email/email-activity.ts`, `senderOf`: The org keeps a user's email in lower case, so the sender's address is lower-cased here; Napex does not lower-case User.Email itself (case tests/Tst_SentEmailFrom). An email from an org-wide address keeps that row's Address as FromAddress and ValidatedFromAddress and its DisplayName as FromName (case messaging/154). The recorded address is in lower case, so whether the org lowers another one is not known: an address with capitals, or a row without an address or a name, is a Gap when read.
- `packages/org/src/saving/email/log-email.ts`, `logEmail`: A flow's logged send (cases dml/998, 999). The org checks the template Id, then the org-wide address, then whether the template renders, then the recipient and the related record (case tests/Tst_FlowEmailLogOrgWideRefused). The org lists several addresses in no order that follows the input (case dml/1000), so more than one typed address, CC address or BCC address is a Gap.
- `packages/org/src/saving/email/email-activity.ts`, `insertUnstamped`: The store's plain insert reads every field, and a sender field the run does not know raises its Gap when read; the Id is therefore set apart.
- `packages/org/src/saving/email/stored-template.ts`, `accountMerge`: In a text or custom template, `Account` is the Account of the what, else the Contact's own, and a Lead's `Account.Name` is its Company. A Contact's `{!Lead.Company}` is that Account's Name. Lightning templates take no such path (case dml/1165).
- `packages/org/src/saving/email/stored-template.ts`, `renderingUser`: A classic `{!User.x}` is a field of the running user, whoever the `whoId` is; in a Send Email that is logged it is a Gap (case sobjects/212).
- `packages/org/src/saving/email/email-activity.ts`, `orgWideIdOf`: A flow names its org-wide sender by its address, and the org matches it with its case, logged or not (case tests/Tst_FlowEmailLogOrgWideRefused). The recorded address is in lower case, so one held with capitals and named in another case is a Gap.
- `packages/org/src/saving/email/log-email.ts`, `contentOf`: A logged email from a template trims the spaces that end its Subject (case dml/1165).
- `packages/org/src/saving/email/html-body.ts`, `textOfHtml`: In the text the org reads out of an HTML body, `<br>` breaks a line and `<br/>` does not, and `</p><p>` adds none. Only the recorded tags and entities are read; any other form leaves the text unread, a Gap when a test reads it (cases dml/1161, 1166).
- `packages/org/src/saving/email/html-body.ts`, `trackedHtml`: The HtmlBody ends in the tracking image a scratch org adds, wrapped in `<html>` unless the HTML is a document already. Its ids are fixed ones of Napex, as record ids are its own (cases dml/1161, 1165).
