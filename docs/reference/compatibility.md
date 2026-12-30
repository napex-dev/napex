# Compatibility

What Napex does as the org does, and what it cannot do yet.

<!-- coverage:summary -->
**2,636 of 2,826** recorded behaviours match the org (93.3%).
<!-- /coverage:summary -->

Each one is a script that ran in a real org. [How that works](../explanation/how-napex-works.md#checked-against-a-real-org).

[Search the features, classes and methods](https://napex.dev/features) to see how Napex handles each. To check your own project, run [`napex gaps`](cli/gaps.md).

## Not built yet

These stop the test with `not implemented`:

- Approval processes.
- A save that would start an active assignment, auto-response or escalation rule, entitlement process or Process Builder process. A save that does not meet its conditions goes on. As in an org, Apex starts assignment and auto-response rules only when `Database.DmlOptions` asks for them.
- Outbound messages and time-dependent workflow actions.
- Reading and saving named credentials through `ConnectApi`. Most of the open cases below are recordings made ahead of this feature.
- Fuzzy matching in duplicate rules, and rules that match another object.
- Teams, territories and external users in [record sharing](permissions.md#what-raises-a-gap).
- Multi-currency orgs.
- Some [flow elements, operators and resources](https://napex.dev/features#flows), such as Transform and removing items from a collection. Of the standard actions only Send Email, email alerts and Send Custom Notification run. Send Email takes CC and BCC addresses as text, not yet as a collection, and line breaks. A logged email takes a rich text body, and a template when it has a recipient, with one typed address beside it, with or without `useEmailTemplate`. The text of its HTML is read as an org reads it where it holds only tags, attributes, comments and entities that an org was asked about; any other markup, such as a `<script>`, a `>` inside an attribute or a comment, or an entity not recorded, stops the test, and so does the HTML body of a page that starts with a doctype. It can be related to a record of any object that allows activities, and is refused as in an org for another, for a deleted record and for a Lead recipient. It stops the test with more than one typed address, CC address or BCC address, whose order an org does not keep. A custom notification is checked as in an org and nothing is sent; an Id of a notification type that the flow holds as a constant needs that type in a `CustomNotificationType.csv` of the seed folder, and a target page reference, a group or an opportunity as a recipient and some pairs of wrong inputs stop the test. A record variable, the item of a loop and what Get Records found can be added to a record collection, but `$Record` and other elements’ outputs cannot yet. Outputs that a subflow or an Apex action stores automatically read as those of its last call, and empty before the first. Of an Apex action these are texts, numbers, checkboxes, dates, records and lists of records or texts, and the fields of such a record; an output of an Apex class, a list of another type or a DateTime stops the test, and so does a record or a list of one in a text template. Create Records of a record or a list that an action stored writes the Ids into it. Update Records and Delete Records of a stored output stop the test, and so does Create Records of a subflow’s output that the flow names anywhere else, an unset checkbox of such a record, and a currency, a date/time or a number of 1000 or more of theirs in a text template. Add and Subtract run on a number, a currency or a date, but not yet on a field of `$Record`. A lookup assigned on a record variable that holds no record yet starts one, which holds what was assigned; Create Records leaves an empty lookup out, refuses an empty record type or master, and stops the test on an empty owner. A number, a date or a checkbox written to a text field or a text variable becomes the org's text for users of the locales `en_US`, `en_GB`, `en_CA`, `en_IN`, `da_DK`, `de_DE`, `de_CH`, `fr_FR` and `ja_JP`. Names of months are recorded in English, Danish, German and French, and another language stops the test where the text has one. So does AM or PM in a pair of locale and language that is not recorded, a parent field of a saved record whose lookup is known to be empty, and an empty date, number, checkbox or record field given to a text variable of a subflow. A value written with the input mode Custom or Resource is read as the value, and another input mode stops the test. A text constant runs as the input of an Apex action or of Send Email, and as the value of a field that is assigned, written or filtered on. It stops the test elsewhere, when it is empty and the action requires the input, when it has a line break and the field is not a text area, and when it has space around it and is written before a save. A constant of another type runs as a default, and a number constant in Starts With and Ends With. A number from a constant or an action's output, a number given to a picklist variable, a time before 1900, and a save of a Time field that a flow gave another type stop the test as well. Create Records of a record variable or a collection gives the Ids to the flow’s own copies, so what Apex passed in stays without an Id. With a fault path, it stops the test where the org refuses a collection of more than one record. A Create Records of a collection or record variable that is empty or never set goes on and costs one DML statement and one row. A Delete Records of one fails with no DML, for every record of a save that reaches the element. Delete Records of `$Record` runs in an after-save flow and stops the test in any other. The name of a Create Records element reads as the Id of its record. After the element took its fault path, reading it fails as in an org, but stops the test in a record-triggered flow and in Contains, Starts With and Ends With, which crash an org. A Get Records can hand fields of the first record to single variables one by one: a text, picklist, email, phone, URL, Id or lookup field to a text variable, a whole-number or currency field to a number variable, a currency field to a currency variable and a checkbox to a Boolean variable. A decimal number, percent, date, date/time, time or multi-select field handed over this way stops the test. A write to a field of a loop item reaches neither the collection nor the records Apex passed in, and an output record collection is a new list of the same records. A Loop that puts each item in a variable of the flow runs for a record variable the flow does not also assign as a whole, and stops otherwise, and so does a text template that names a currency variable. A parent field of `$Record__Prior` is read from the record the old lookup names. It stops the test in a save that makes the record, after a save that saves that parent too and through a polymorphic lookup, and a text template stops on a number of 1000 or more of a parent record. A flow formula reads a text variable, with or without a value, a number variable in a number or text formula, a date variable in a date/time formula, and the current item of a loop over texts in a text formula. A variable of another type, one in another formula, the loop item outside its loop, and BEGINS over a text with no value stop the test. In entry conditions, Starts With, Ends With, In and Not In run only with a literal text, and only on some field types: In and Not In stop on a number, checkbox, multi-select or lookup field. In record filters, In and Not In work on text, decimal number, currency, date, date/time, checkbox, picklist, lookup and record Id fields, and Contains, Starts With and Ends With on text, picklist, email, phone and URL fields, and In and Contains on multi-select picklists. On a multi-select picklist, Contains stops the test where a value the picklist does not define makes the answer depend on past records. Whole-number fields such as `NumberOfEmployees`, percent and time fields, and what crashes an org, such as a collection of dates passed in from Apex, stop the test too. Update Records on the parent or the children of `$Record` runs in an after-save flow with field values. With conditions, Update Records of `$Record` runs in an after-save flow with Equal To, Not Equal To and Is Null, and stops the test where a condition tests a field the flow updated on it before; of a parent it runs before a delete, with Equal To on a checkbox. It stops the test on a lookup to more than one object, and where one save writes two different values to one parent that has a trigger or a record-triggered flow that runs. A date or date/time written into a flow condition or entry condition stops the test. A fault path runs on Create, Update and Delete Records, and the rows of a failed statement that did save stay saved; Delete Records by filters, and two records with one Id in a save, stop the test. Of the running user a flow reads `$User.Id`, the 15-character Id as in an org, and in a formula `$Profile.Name`. Their other fields, both of these in an entry formula, `$Permission` and `$Organization` stop the test.
- Some [SOQL clauses and functions](https://napex.dev/features#soql-and-sosl), such as `FIELDS(ALL)`, `INCLUDES` and `CALENDAR_MONTH`.

> [!NOTE]
> `Blob.toPdf` makes the org's own file for plain text in paragraphs. For other markup the file has the text without its layout, so its size and number of pages differ from the org's.

Three things are not run by design: screen flows, flows started by a schedule, and the hidden code of [managed packages](../how-to/fake-a-managed-package.md).

> [!NOTE]
> Without an `ORDER BY`, the org returns rows and groups in no order you can rely on. Napex always gives the same one: rows as they were inserted, groups by their first row. Add an `ORDER BY` where a test needs an order.

## Known differences

Recorded in an org, and not matched yet. You can [build one](../how-to/contribute.md).

<!-- coverage:open -->
| Case | State | Feature |
| --- | --- | --- |
| `async/005-held-finalizer-context.apex` | Not built | `a finalizer in a component preview` |
| `cache/013-capacity-used.apex` | Not built | `getCapacity() of a Platform Cache partition holding values` |
| `cache/016-item-over-the-limit.apex` | Not built | `a Platform Cache value of about 100 KB compressed or more, which the org may refuse` |
| `compile/105-connectapi-output-property-types.compile.cls` | Differs |  |
| `compile/106-connectapi-input-property-types.compile.cls` | Differs |  |
| `compile/107-connectapi-constructors-and-members.compile.cls` | Differs |  |
| `compile/108-connectapi-exceptions.compile.cls` | Differs |  |
| `compile/109-connectapi-extending-and-returning.compile.cls` | Differs |  |
| `compile/110-connectapi-named-credentials-by-api-version.compile.cls` | Differs |  |
| `compile/111-connectapi-exception-parents.compile.cls` | Differs |  |
| `compile/112-connectapi-output-property-versions.compile.cls` | Differs |  |
| `compile/113-connectapi-input-property-versions.compile.cls` | Differs |  |
| `compile/114-named-credentials-test-setter.compile.cls` | Differs |  |
| `compile/163-trigger-context-retries.compile.cls` | Differs |  |
| `compile/164-missing-native-interface-method-and-field-value.compile.cls` | Differs |  |
| `compile/241-a-mixed-id-and-string-not-yet-refused.compile.cls` | Differs |  |
| `compile/243-native-results-not-yet-refused.compile.cls` | Differs |  |
| `compile/245-native-interfaces-as-first-values-not-yet-refused.compile.cls` | Differs |  |
| `compile/247-ternary-of-incompatible-types-not-yet-refused.compile.cls` | Differs |  |
| `compile/248-a-ternary-of-object-assigned-not-yet-refused.compile.cls` | Differs |  |
| `connectapi/008-serialize-inputs.apex` | Not built | `JSON of a ConnectApi.CredentialValueInput` |
| `connectapi/009-deserialize.apex` | Not built | `JSON.deserialize of an object into ConnectApi.CredentialValueInput` |
| `connectapi/011-exceptions.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/012-deserialize-each-input-type.apex` | Not built | `JSON.deserialize of an object into ConnectApi.CredentialInput` |
| `connectapi/101-named-credential-full.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/102-named-credential-bare.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/103-named-credential-off.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/104-named-credential-order.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/105-external-credential-custom.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/106-external-credential-basic.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/107-external-credential-oauth.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/108-external-credential-user.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/109-external-credential-aws.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/110-external-credential-bare.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/111-external-credential-order.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/112-external-credential-list.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/113-ids.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/114-ids-across-transactions.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/115-unknown-names.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/116-name-forms.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/117-legacy-named-credential.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/118-soql-named-credential.apex` | Differs |  |
| `connectapi/119-soql-setup-entity-access.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/120-user-external-credential.apex` | Differs |  |
| `connectapi/121-profile-principal-access.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/122-read-limits.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/123-read-after-dml.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/124-changed-output.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/125-name-echo.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/201-create-custom-credential-and-named-credential.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/202-create-other-protocols.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/203-create-named-required-and-all-inputs.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/204-create-external-required-inputs.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/205-create-named-required-inputs.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/206-create-bad-values.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/207-create-duplicates.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/208-create-refused-combinations.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/209-update-external-replaces.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/210-update-named-replaces.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/211-update-names-protocols-and-types.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/212-delete-in-use.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/213-writes-seen-in-the-same-transaction.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/214-rollback-and-exceptions.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/215-writes-and-limits.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/216-more-than-150-writes.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/217-writes-mixed-with-dml-and-callouts.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/218-writes-from-async-jobs-and-triggers.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/219-custom-principals-sts-and-boundaries.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/220-rollback-of-a-delete-and-repeated-sequence-numbers.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/221-writes-and-reads-in-a-future-method.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/301-custom-value-lifecycle.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/302-basic-value.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/303-oauth-client-value.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/304-aws-value.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/305-aws-sts-value.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/306-basic-keys.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/307-oauth-keys.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/308-aws-keys.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/309-aws-sts-keys.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/310-create-arguments.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/311-update-arguments.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/312-read-delete-arguments.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/313-value-edges.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/314-basic-encryption.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/315-create-twice-update-first.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/316-update-merge-and-revision.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/317-delete-leaves.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/318-status-two-principals.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/319-per-user-custom.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/320-per-user-basic.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/321-rollback-and-uncaught.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/322-limits-and-callout.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/323-access-without-and-with.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/324-setup-entity-access.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/325-remove-principal.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/326-delete-external-credential.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/328-mixed-writes.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/329-variant-argument.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/330-revision-and-ids.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/331-empty-map-stored.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/332-per-user-with-access.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/333-remove-principal-with-value.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/334-per-user-principal-name.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/335-setup-entity-access-update.apex` | Differs |  |
| `connectapi/401-provider-required-and-all.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/402-provider-bad-input.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/403-provider-flows.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/404-provider-parameters.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/405-provider-unknown-and-in-use.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/406-provider-credentials.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/407-provider-credential-names.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/408-provider-credentials-update.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/409-external-credential-names-provider.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/410-authorization-url.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/411-authorization-url-refusals.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/412-provider-same-transaction-and-limits.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/413-provider-rollback.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/414-provider-uncaught.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/415-provider-writes-and-dml.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/416-authorization-url-after-dml.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/417-provider-parameter-order.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/501-refresh-oauth-principal-never-signed-in.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/502-refresh-bad-input.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/503-refresh-protocols-without-tokens.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/504-refresh-and-uncommitted-work.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/505-rollback-around-a-refresh.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `connectapi/506-refresh-deployed-credential-without-client.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `coverage/Tst_CovFolds.cls` | Differs |  |
| `coverage/Tst_CovSteps.cls` | Differs |  |
| `dml/1000-flow-send-email-log-address-order.apex` | Not built | `Send Email that logs several addresses` |
| `dml/501-npsp-standard-duplicate-rules.apex` | Differs |  |
| `dml/557-save-a-record-whose-put-id-is-no-id.apex` | Not built | `a DML statement on a record whose Id was put as a text that is no Id` |
| `formulaeval/020-decimal-repeating-results.apex` | Not built | `FormulaEval: a number result for the return type DECIMAL` |
| `formulaeval/021-decimal-whole-results.apex` | Not built | `FormulaEval: a number result for the return type DECIMAL` |
| `formulaeval/029-long-literals.apex` | Not built | `FormulaEval: a formula the parser refuses (a number literal with more digits than a double holds at line 1, column 12)` |
| `formulaeval/030-long-numbers-as-text.apex` | Not built | `FormulaEval: a formula the parser refuses (a number literal with more digits than a double holds at line 1, column 6)` |
| `formulaeval/031-includes-picklist.apex` | Not built | `FormulaEval formula: Field pick__c is a picklist field. Picklist fields are only supported in certain functions.` |
| `formulaeval/033-quotient-times-divisor.apex` | Not built | `FormulaEval formula: TEXT of a number with more than 15 significant digits` |
| `http/006-named-callout-refusals.apex` | Not built | `a callout outside a test` |
| `http/007-named-callout-own-principal.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `http/008-named-callout-after-connectapi.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `http/009-named-callout-granted-principals.apex` | Not built | `a callout: a component preview never sends one, so name an HttpCalloutMock class of the project to answer it (--callout-mock <Class>), or mock the Apex method that makes it` |
| `http/010-named-callout-created-status.apex` | Not built | `type ConnectApi.NamedCredentials` |
| `json/131-serialize-describe-user-children.apex` | Differs |  |
| `namespaced/004-type-names.apex` | Not built | `System.hashCode of the Type Sb_NsColor` |
| `numbers/287-sobject-field-holding-a-nan-decimal.apex` | Not built | `an SObject field set to a Decimal that holds NaN` |
| `order/006-plan-probe-enhanced-email-off.apex` | Not built | `org setting enhancedEmail = false (no recording covers it)` |
| `order/054-assignment-rule-by-dml-options.apex` | Not built | `assignment rule Sb_Case_Assign on Case` |
| `order/055-escalation-rule-match.apex` | Not built | `escalation rule Sb_Case_Escalate on Case` |
| `packaged/Tst_PackageFieldAccessAdmin.cls` | Not built | `the running user's field permissions on npe03__Recurring_Donation__c.npe03__Installment_Period__c after they changed in the same transaction or runAs block` |
| `regex/161-case-insensitive-astral-splits.apex` | Not built | `the Java regular expression /(?i)(.)\1/ (case-insensitive matching of emoji and other characters above U+FFFF)` |
| `strings/218-equality-of-sharp-s.apex` | Not built | `System.equals of texts equal in capitals only` |
| `tests/Tst_ApexClassRows.cls` | Differs |  |
| `tests/Tst_CacheSizes.cls` | Not built | `getCapacity() of a Platform Cache partition holding values` |
| `tests/Tst_ConnectApiCredArgs.cls` | Not built | `type ConnectApi.NamedCredentials` |
| `tests/Tst_ConnectApiCredLimits.cls` | Not built | `type ConnectApi.NamedCredentials` |
| `tests/Tst_ConnectApiCredMock.cls` | Not built | `type ConnectApi.NamedCredentials` |
| `tests/Tst_ConnectApiCredNulls.cls` | Not built | `type ConnectApi.NamedCredentials` |
| `tests/Tst_ConnectApiCredReached.cls` | Not built | `type ConnectApi.NamedCredentials` |
| `tests/Tst_ConnectApiCredReads.cls` | Not built | `type ConnectApi.NamedCredentials` |
| `tests/Tst_ConnectApiCredRunAs.cls` | Not built | `type ConnectApi.NamedCredentials` |
| `tests/Tst_ConnectApiCredSeeAll.cls` | Not built | `type ConnectApi.NamedCredentials` |
| `tests/Tst_ConnectApiCredSeeOne.cls` | Not built | `type ConnectApi.NamedCredentials` |
| `tests/Tst_ConnectApiCredSetup.cls` | Not built | `type ConnectApi.NamedCredentials` |
| `tests/Tst_ConnectApiCredTxn.cls` | Not built | `type ConnectApi.NamedCredentials` |
| `tests/Tst_ConnectApiCredUsers.cls` | Not built | `type ConnectApi.NamedCredentials` |
| `tests/Tst_ConnectApiCredWrites.cls` | Not built | `type ConnectApi.NamedCredentials` |
| `tests/Tst_ConnectApiDeserializeOutputs.cls` | Not built | `JSON.deserialize of an object into ConnectApi.CredentialValue` |
| `tests/Tst_ConnectApiEscaping.cls` | Not built | `JSON of a ConnectApi.Credential with values` |
| `tests/Tst_ConnectApiIdpUrl.cls` | Not built | `type ConnectApi.NamedCredentials` |
| `tests/Tst_ConnectApiReads.cls` | Not built | `type ConnectApi.NamedCredentials` |
| `tests/Tst_ConnectApiRefresh.cls` | Not built | `type ConnectApi.NamedCredentials` |
| `tests/Tst_ConnectApiSerializeOutputs.cls` | Not built | `JSON of a ConnectApi.Credential with values` |
| `tests/Tst_FileLinkUnseen.cls` | Not built | `a ContentDocumentLink to a record the user may not read, in user mode` |
| `tests/Tst_LoadDataLeadCase.cls` | Not built | `Test.loadData of Case` |
| `tests/Tst_NamedCalloutTxn.cls` | Not built | `type ConnectApi.NamedCredentials` |
| `tests/Tst_OwnFieldGrant.cls` | Not built | `the running user's field permissions on Sb_Parent__c.Tier__c after they changed in the same transaction or runAs block` |
| `tests/Tst_OwnFieldRevoke.cls` | Not built | `the running user's field permissions on Sb_Parent__c.Tier__c after they changed in the same transaction or runAs block` |
| `types/241-name-and-hash-of-platform-types.apex` | Not built | `System.hashCode of the Type SObjectType` |
| `types/280-a-failed-cast-to-a-class-of-static-methods.apex` | Not built | `the message of a failed cast that names System.ApexPages` |
| `uiapi/003-refused-object.uiapi.json` | Not built | `the permissions of the Standard Platform User profile, which the source does not hold` |
| `uiapi/028-save-lead.uiapi.json` | Differs |  |
| `uiapi/032-refused-delete.uiapi.json` | Differs |  |
| `uiapi/033-object-junctions.uiapi.json` | Differs |  |
| `uiapi/105-name-parts.uiapi.json` | Not built | `the message of INVALID_FIELD for the column MiddleName of Contact` |
| `uiapi/126-unknown-field.uiapi.json` | Not built | `the message of INVALID_FIELD for the column Nothing__c of Account` |
| `uiapi/130-unknown-relationship.uiapi.json` | Not built | `the message of INVALID_FIELD for the column Nothing.Name of Account` |
| `workflow/007-two-rules-set-one-field.apex` | Not built | `workflow rules: two rules that set Sb_Wf__c.Note__c to different values` |
| `workflow/016-process-on-a-save.apex` | Not built | `Process Builder process Sb_Wf_Process on Sb_Wf__c` |
| `workflow/018-create-only-process-on-insert.apex` | Not built | `Process Builder process Sb_Wf_Process_New on Sb_Wf__c` |
<!-- /coverage:open -->
