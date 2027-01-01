import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { components } from './lightning.ts';

type State = 'runs' | 'partly' | 'missing' | 'never';
interface Topic { name: string; state: State; text: string; words?: string; more?: [label: string, href: string]; seen?: string }

const ACCESS: Topic['more'] = ['Read the docs', '/reference/permissions'];
const ORG: Topic['more'] = ['Describe your org', '/reference/configuration#your-org'];
const PACKAGES: Topic['more'] = ['Fake a managed package', '/how-to/fake-a-managed-package'];
const FLOWS: Topic['more'] = ['See the limits', '/reference/flow-limits'];
const PREVIEW: Topic['more'] = ['Read the docs', '/reference/preview'];
const DATA: Topic['more'] = ['Seed data', '/reference/configuration#seed-data'];

type Group = 'Features' | 'Flows' | 'SOQL and SOSL' | 'Lightning web components';

const AREAS: { name: string; group: Group; more?: Topic['more']; topics: Topic[] }[] = [
  { name: 'Permissions and sharing', group: 'Features', more: ACCESS, topics: [
    { name: 'Permission sets', state: 'runs', words: 'permset assignment', text: 'Read from your source. Assign one in a test with `PermissionSetAssignment`, or to the default user with `--assign-perms`.', seen: 'tests/Tst_PermissionSetKinds.cls' },
    { name: 'Permission set groups', state: 'runs', words: 'psg', text: 'A user gets everything the member permission sets give, less what a muting permission set takes away. Assign a group in a test, or with `--assign-psg`.', seen: 'tests/Tst_PermissionSetKinds.cls' },
    { name: 'Muting permission sets', state: 'runs', words: 'mute muted psg', text: 'Takes object, field and custom permissions away from what a user gets through the group. A permission the user also holds another way stays. Muting a user permission has no effect in a test, as in an org.', seen: 'tests/Tst_MutedAccess.cls' },
    { name: 'Profiles', state: 'partly', words: 'standard user minimum access system administrator read only', text: 'Your own come from source. System Administrator, Standard User, Minimum Access, Contract Manager, Marketing User and Solution Manager are built in. An org made since Spring ’21 has no Read Only profile, so neither does Napex unless your source defines it.', seen: 'tests/Tst_CustomProfile.cls' },
    { name: 'Object and field permissions', state: 'runs', words: 'fls crud field level security stripInaccessible', text: 'Checked for a user in `System.runAs`. The default user is an administrator and is never refused, so test a refusal with `runAs`.', seen: 'tests/Tst_FieldAccess.cls' },
    { name: 'User mode and system mode', state: 'runs', words: 'with user_mode system_mode as user accesslevel', text: '`WITH USER_MODE`, `as user` and `AccessLevel.USER_MODE` check permissions and sharing. `WITH SYSTEM_MODE` checks no permissions.', seen: 'tests/Tst_UserModeAccess.cls' },
    { name: 'Custom permissions', state: 'runs', words: 'featuremanagement checkpermission', text: 'Read from your source. `FeatureManagement.checkPermission` answers from the permission sets and profile the user holds.', seen: 'tests/Tst_CustomPermissions.cls' },
    { name: 'Organization-wide defaults', state: 'runs', words: 'owd sharing model private public read', text: 'Taken from `<sharingModel>` in your source. A standard object without one gets the default of a new Developer Edition org.', seen: 'tests/Tst_Sharing.cls' },
    { name: 'Role hierarchy', state: 'runs', words: 'roles subordinates', text: 'A role above the owner sees the record. Roles come from your source, or from a test that inserts them.', seen: 'tests/Tst_StdImplicit.cls' },
    { name: 'Sharing rules', state: 'runs', words: 'owner based criteria based', text: 'Owner-based rules give access. Criteria-based rules give nothing in a test, because the org does the same.', seen: 'tests/Tst_SharingRules.cls' },
    { name: 'Manual and Apex sharing', state: 'runs', words: 'share object rows apex managed sharing reason', text: 'Insert a share row, such as `Invoice__Share`, and the user sees the record. Owner rows are made and moved for you.', seen: 'tests/Tst_ShareRows.cls' },
    { name: 'With sharing and without sharing', state: 'runs', words: 'inherited sharing keyword', text: 'The nearest class on the call stack that says it decides. Inside `runAs`, `without sharing` does not open a record, as in an org.', seen: 'tests/Tst_SharingWith.cls' },
    { name: 'Account, opportunity and case teams', state: 'missing', words: 'team members', text: 'Access given through a team stops the test with `not implemented`.' },
    { name: 'Territories', state: 'missing', words: 'territory management', text: 'Access given through a territory stops the test with `not implemented`.' },
    { name: 'External users', state: 'missing', words: 'experience cloud community portal guest external sharing model', text: 'Record access of external users stops the test with `not implemented`.' },
  ] },
  { name: 'Saving records', group: 'Features', topics: [
    { name: 'Apex triggers', state: 'runs', words: 'trigger before after insert update delete undelete', text: 'All trigger events run. A partial save runs the triggers again for the rows that are left, as in an org.', seen: 'triggers/001-insert-fires-before-and-after.apex' },
    { name: 'Order of execution', state: 'partly', words: 'save order', text: 'Triggers, checks, workflow rules, flows and parent saves run in the order Salesforce documents. A save that would start an assignment rule, an escalation rule, an entitlement process or a process stops with `not implemented`.', seen: 'triggers/025-before-save-flow-sets-field-before-trigger.apex' },
    { name: 'Validation rules', state: 'runs', words: 'formula error message', text: 'Read from your source, with the error message, field and code an org gives.', seen: 'dml/142-validation-rules.apex' },
    { name: 'Required and unique fields', state: 'runs', words: 'external id duplicate value', text: 'Refused with the same status code and message as in an org.', seen: 'dml/139-unique-field-on-insert-and-update.apex' },
    { name: 'Lookup filters', state: 'runs', words: 'filtered lookup', text: 'Read from your source, and checked when a record is saved.', seen: 'dml/480-lookup-filter.apex' },
    { name: 'Duplicate rules', state: 'partly', words: 'matching rules fuzzy', text: 'Exact matching works, for both block and alert. Fuzzy matching, and matching against another object, stop with `not implemented`.', seen: 'dml/145-duplicate-rule-block.apex' },
    { name: 'Roll-up summary fields', state: 'runs', words: 'rollup count sum min max', text: 'Calculated from the child records when read. A change to a child also saves its parent, with the triggers of the parent.', seen: 'soql/121-rollup-after-child-insert.apex' },
    { name: 'Formula fields', state: 'runs', words: 'calculated cross object', text: 'Calculated when read, across relationships too.', seen: 'soql/067-formula-fields-in-select.apex' },
    { name: 'Record types', state: 'runs', words: 'recordtype default recordtypeid seed csv', text: 'Read from your source, with their picklist defaults and the default record type of the user. A `RecordType.csv` in your seed data gives them the Ids of your org.', seen: 'describe/111-get-record-type-infos.apex' },
    { name: 'Auto-number fields', state: 'runs', words: 'autonumber', text: 'Numbered as records are inserted, in the display format of the field.', seen: 'tests/Tst_AutoNumber.cls' },
    { name: 'Workflow rules', state: 'partly', words: 'field update task email alert', text: 'Field updates, tasks and email alerts run. Outbound messages and time-dependent actions stop with `not implemented`.', seen: 'workflow/001-evaluation-modes.apex' },
    { name: 'Outbound messages', state: 'missing', words: 'soap workflow', text: 'A workflow rule that sends one stops the test with `not implemented`.' },
    { name: 'Lead conversion', state: 'runs', words: 'convertlead convert leads', text: '`Database.convertLead` creates or reuses the account, contact and opportunity, with your field mapping and automation.', seen: 'dml/354-convert-lead.apex' },
    { name: 'Merge records', state: 'runs', words: 'merging duplicates', text: 'Merges leads, contacts and accounts, moves the related records and runs the triggers.', seen: 'dml/304-merge.apex' },
    { name: 'Recycle bin', state: 'runs', words: 'undelete delete cascade emptyrecyclebin', text: 'Deletes cascade to child records, and `undelete` brings them back.', seen: 'soql/129-rollup-after-undelete.apex' },
    { name: 'Savepoints and rollback', state: 'runs', words: 'setsavepoint transaction', text: 'Takes back records and queued jobs. Limits already used stay used, as in an org.', seen: 'dml/028-rollback-keeps-later-savepoint-invalid.apex' },
    { name: 'Mixed DML', state: 'runs', words: 'setup objects mixed_dml_operation', text: 'Saving a setup object and a normal record in one transaction gives `MIXED_DML_OPERATION`.', seen: 'tests/Tst_MixedDmlObjects.cls' },
    { name: 'Field history tracking', state: 'runs', words: 'accounthistory', text: 'A test finds no history rows, because an org writes them only after the transaction is committed.', seen: 'dml/558-field-history.apex' },
    { name: 'Approval processes', state: 'missing', words: 'approval lock submit', text: '`Approval.process`, `Approval.lock` and the rest stop with `not implemented`.' },
    { name: 'Assignment rules', state: 'missing', words: 'lead case assignment auto-response', text: 'A save stops with `not implemented` when its `Database.DmlOptions` ask for an assignment or auto-response rule and the record meets it. Other saves leave the owner as your code set it, as in an org.' },
    { name: 'Escalation rules and entitlements', state: 'missing', words: 'entitlement process milestones case', text: 'A save that would start one stops with `not implemented`.' },
    { name: 'Process Builder', state: 'missing', words: 'processes', text: 'A save stops with `not implemented` when a process would act on the record. Other saves go on.' },
  ] },
  { name: 'Data and metadata', group: 'Features', topics: [
    { name: 'Custom metadata types', state: 'runs', words: 'mdt cmdt', text: 'Records come from your source, by query or by `getInstance` and `getAll`. As in an org, a query counts towards the SOQL limit only when it selects a long text area.', seen: 'metadata/003-getinstance-name.apex' },
    { name: 'Custom settings', state: 'runs', words: 'hierarchy list getinstance getorgdefaults', text: 'Hierarchy and list settings, with the organization, profile and user levels.', seen: 'settings/003-hier-user-precedence.apex' },
    { name: 'Custom labels and translations', state: 'runs', words: 'system.label translation workbench tolabel', text: 'Read from your source, translated into the language of the user. Standard objects and fields have their labels in all 18 languages of an org. `System.Label.get` and `translationExists` read a label by its name. A translated label asked for in another language stops the test.', seen: 'tests/Tst_TranslatedLabels.cls' },
    { name: 'Field sets', state: 'runs', words: 'fieldset', text: 'Read from your source, with `getFields` and the rest.', seen: 'describe/102-field-sets.apex' },
    { name: 'Files', state: 'runs', words: 'contentversion contentdocument contentdocumentlink file sharing upload', text: 'Insert a `ContentVersion` and its `ContentDocument` follows. A user reaches a file as its owner, through a `ContentDocumentLink`, or through a record they see.', seen: 'tests/Tst_FileAccess.cls' },
    { name: 'Existing org data', state: 'runs', words: 'seealldata seed csv', text: 'Tests with `SeeAllData=true` read CSV files you export. Your files never change.', more: DATA },
    { name: 'Person accounts', state: 'runs', words: 'ispersonaccount', text: 'Turn them on with `--person-accounts`.', more: ORG, seen: 'person/001-person-account-insert-with-last-name.apex' },
    { name: 'Middle names and suffixes', state: 'runs', words: 'middlename suffix person name contact lead user', text: 'Turn them on with `--middle-names` and `--name-suffixes`. `Name` joins the parts as an org does.', more: ORG, seen: 'sobjects/207-contact-name-parts.apex' },
    { name: 'Contacts to multiple accounts', state: 'runs', words: 'accountcontactrelation', text: 'Turn it on with `--contacts-to-multiple-accounts`. It cannot be combined with person accounts.', more: ORG, seen: 'contacts/001-plan-probe-account-contact-relation.apex' },
    { name: 'Multi-currency', state: 'missing', words: 'multiple currencies currencyisocode', text: 'Saving a record in a multi-currency org stops with `not implemented`.', more: ORG },
  ] },
  { name: 'Async and events', group: 'Features', topics: [
    { name: 'Queueable Apex', state: 'runs', words: 'enqueuejob finalizer chain async queueableduplicatesignature asyncoptions', text: 'Runs at `Test.stopTest`, with finalizers and duplicate signatures. A chain of more than 200 jobs stops the test.', seen: 'tests/Tst_Queueable.cls' },
    { name: 'Batch Apex', state: 'runs', words: 'executebatch batchable async', text: 'Runs at `Test.stopTest`, with one `execute`. More records than the batch size is the same error as in an org.', seen: 'tests/Tst_Batch.cls' },
    { name: 'Scheduled Apex', state: 'runs', words: 'schedulable cron system.schedule async', text: 'A scheduled job runs once at `Test.stopTest`. A job written as an inner class does not run, as in an org.', seen: 'tests/Tst_ScheduleTopLevel.cls' },
    { name: 'Future methods', state: 'runs', words: '@future async', text: 'Run at `Test.stopTest`.', seen: 'tests/Tst_Future.cls' },
    { name: 'Platform events', state: 'runs', words: 'eventbus publish subscribe trigger triggercontext setresumecheckpoint retryableexception', text: 'Published events reach their triggers at `Test.stopTest`, or when you call `Test.getEventBus().deliver()`. A trigger can set a resume checkpoint.', seen: 'events/Tst_EventBus.cls' },
    { name: 'Change Data Capture', state: 'missing', words: 'cdc change events', text: 'A save publishes no change event. A test can build one and hand it to your code.' },
    { name: 'Governor limits', state: 'partly', words: 'limitexception too many soql queries 101 dml rows', text: 'Too many queries, DML statements or DML rows stops the test with a `LimitException`. Each job, batch transaction, finalizer and event delivery has its own counts, as in an org. The heap size is approximate, and a test over that limit gets a warning, or an exception with `--heap strict`. Going over other limits can stop with `not implemented`.', seen: 'tests/Tst_Limits.cls' },
  ] },
  { name: 'Callouts and email', group: 'Features', topics: [
    { name: 'HTTP callouts', state: 'runs', words: 'rest http httpcalloutmock integration named credential', text: 'Answered by your `HttpCalloutMock`. Nothing is sent. Endpoints with a named credential work too.', seen: 'tests/Tst_Http.cls' },
    { name: 'SOAP callouts', state: 'runs', words: 'web service webservicemock wsdl', text: 'Answered by your `WebServiceMock`. Nothing is sent.', seen: 'tests/Tst_WebServiceMock.cls' },
    { name: 'Continuations in Apex tests', state: 'runs', words: 'continuation long running callout setcontinuationresponse invokecontinuationmethod', text: 'Set the response with `Test.setContinuationResponse` and run the callback with `Test.invokeContinuationMethod`. Nothing is sent.', seen: 'tests/Tst_ContinuationInvoke.cls' },
    { name: 'Named credentials in ConnectApi', state: 'partly', words: 'connectapi external credential namedcredentials', text: 'The input and output types, enums and exceptions work. The methods that read or save credentials stop the test.', seen: 'tests/Tst_ConnectApiNewOutputs.cls' },
    { name: 'Crypto', state: 'partly', words: 'crypto sign verify hmac encrypt decrypt aes gcm rsa ecdsa digest', text: 'Digests, MACs, RSA and ECDSA signatures, AES-CBC and AES256-GCM. `verify` with a certificate, AES256-GCM with a managed IV and JWE stop the test.', seen: 'crypto/012-encrypt-gcm.apex' },
    { name: 'Apex REST services', state: 'runs', words: 'restresource restcontext endpoint', text: 'Test an `@RestResource` class by setting `RestContext`.', seen: 'tests/Tst_Rest.cls' },
    { name: 'Email', state: 'runs', words: 'sendemail messaging singleemailmessage template emailfileattachment attachment org wide address', text: '`Messaging.sendEmail` checks and counts the email as an org does, with its file attachments. Nothing is sent.', seen: 'tests/Tst_Email.cls' },
    { name: 'Platform Cache', state: 'runs', words: 'org session partition', text: 'Org and session cache work in memory, with expiry. A full partition evicts the values used longest ago.', seen: 'tests/Tst_Cache.cls' },
  ] },
  { name: 'Tools and testing', group: 'Features', topics: [
    { name: 'Code coverage', state: 'runs', words: 'percent lines 75%', text: 'Line coverage, counted as the org counts it. Run `napex test --coverage`.', more: ['napex test', '/reference/cli/test'] },
    { name: 'Missing metadata check', state: 'runs', words: 'napex check deploy errors', text: '`napex check` lists objects, fields and labels your code uses that your source does not have.', more: ['napex check', '/reference/cli/check'] },
    { name: 'Gap check', state: 'runs', words: 'napex gaps not implemented unsupported whole project flow steps count', text: '`napex gaps` lists what your project uses that Napex cannot run yet, and counts the flows with every step built. A Gap that depends on a value only shows in a run.', more: ['napex gaps', '/reference/cli/gaps'] },
    { name: 'Continuous integration', state: 'runs', words: 'ci github actions pipeline', text: 'Run your tests on every pull request, with no org and no login.', more: ['Run in CI', '/how-to/run-in-ci'] },
    { name: 'Managed packages', state: 'partly', words: 'namespace installed package', text: 'Their code is hidden, so every method returns `null` until you write a fake.', more: PACKAGES },
    { name: 'Stub API', state: 'runs', words: 'createstub stubprovider mocking', text: '`Test.createStub` works, so mocking libraries built on it can run.', seen: 'tests/Tst_StubCalls.cls' },
    { name: 'Run as another user', state: 'runs', words: 'system.runas', text: '`System.runAs` switches the user, with the permissions and sharing of that user.', seen: 'tests/Tst_RunAs.cls' },
    { name: 'Visualforce controllers', state: 'runs', words: 'standardcontroller pagereference apexpages component cookie getheaders', text: 'Controllers, `PageReference` with its headers and cookies, and page messages work in tests. So do some components built in Apex, such as `Component.Apex.PageBlock`, and your own.', seen: 'tests/Tst_StandardController.cls' },
  ] },
  { name: 'Flow types', group: 'Flows', topics: [
    { name: 'Record-triggered flows', state: 'runs', words: 'before save after save delete flow trigger order', text: 'Before-save, after-save and before-delete flows run with every save. Without a trigger order they run by name, where an org uses the activation date.', seen: 'triggers/040-flow-trigger-types.apex' },
    { name: 'Autolaunched flows', state: 'runs', words: 'flow.interview start from apex invocable.action input output variables', text: 'Start one from Apex with `Flow.Interview`, and read its output variables.', seen: 'core/035-flow-interview-autolaunched.apex' },
    { name: 'Platform event-triggered flows', state: 'partly', words: 'flow eventbus publish subscribe', text: 'Run when a test delivers the event, after its triggers, as the user who published it or the default workflow user. More than 450 events in one delivery stop the test.', seen: 'events/Tst_EventFlow.cls' },
    { name: 'Schedule-triggered flows', state: 'missing', words: 'scheduled flow daily weekly batch', text: 'Nothing starts one on its schedule, and there is no message.' },
    { name: 'Screen flows', state: 'never', words: 'flow screens', text: 'Not run, by design. Napex has no screens for them.' },
  ] },
  { name: 'Flow elements', group: 'Flows', more: FLOWS, topics: [
    { name: 'Get Records', state: 'partly', words: 'flow element lookup query filter sort recordlookups', text: 'Finds the first record or all of them, with filters, custom logic, a sort field and chosen fields, or hands fields of the first record to single variables. Every filter operator runs, but some not on every field type. A filter that fails in an org fails here too, and a fault path catches it. Fields of the found record are read through its lookups too.', seen: 'dml/260-flow-get-records-custom-logic.apex' },
    { name: 'Create Records', state: 'partly', words: 'flow element insert recordcreates', text: 'Creates one record or a collection, with one DML statement for all the records of a save. The name of the element reads as the Id of the new record. A fault path works, but stops the test where the org refuses a collection of more than one record.', seen: 'dml/200-flow-bulk-get-and-create-share-one-query-and-dml.apex' },
    { name: 'Update Records', state: 'partly', words: 'flow element recordupdates', text: 'Updates the triggering record, its parent or its children, the records of a variable, or those that match filters, with a fault path. Conditions on the triggering record work after a save, and stop the test before one.', seen: 'dml/239-flow-update-records-with-filters.apex' },
    { name: 'Delete Records', state: 'partly', words: 'flow element recorddeletes', text: 'Deletes the records of a variable, or the record that triggered an after-save flow, with or without a fault path. Deleting by filters stops the test, and so does deleting `$Record` in any other flow.', seen: 'dml/174-flow-update-and-delete-records.apex' },
    { name: 'Flow decisions', state: 'partly', words: 'decision element outcome condition operator ischanged isblank isempty contains starts with ends with date datetime today currentdate compare', text: 'Compares text, numbers, checkboxes, dates and date/times, with Contains, Starts With, Ends With, is null, is blank, is empty, is changed and custom logic. A date or date/time written into the condition itself stops the test.', seen: 'dml/1014-flow-decision-contains-and-condition-logic.apex' },
    { name: 'Flow assignments', state: 'partly', words: 'assignment element add subtract counter collection records add at start count', text: 'Sets variables and record fields, adds to text, numbers, dates and collections, subtracts from numbers and dates, and counts a collection. A number, a date or a checkbox given to a text becomes the text an org writes, by the locale of the user. Adding to a field of `$Record` and removing items from a collection stop the test.', seen: 'core/223-flow-add-and-subtract.apex' },
    { name: 'Flow loops', state: 'partly', words: 'loop element for each iterate collection', text: 'Goes through a collection in either direction, and may put each item in a record variable. Any other variable stops the test.', seen: 'dml/171-flow-decision-and-loop.apex' },
    { name: 'Subflows', state: 'partly', words: 'subflow element call another flow', text: 'Runs another flow of your source and hands its outputs back to variables, or keeps them under the element’s name. A fault inside the subflow stops the test.', seen: 'dml/160-record-triggered-flow-calls-subflow.apex' },
    { name: 'Custom Error', state: 'runs', words: 'flow element customerrors refuse save message', text: 'Refuses the save, with your message on the record or on a field.', seen: 'dml/363-custom-error-from-a-flow.apex' },
    { name: 'Apex actions in flows', state: 'runs', words: 'flow invocablemethod invocablevariable actioncalls', text: 'Calls your `@InvocableMethod` once for all the records of a save, as in an org.', seen: 'dml/202-flow-bulk-apex-action-one-invocable-call.apex' },
    { name: 'Stored outputs of Apex actions', state: 'partly', words: 'flow apex action storeoutputautomatically output record collection date', text: 'A flow reads what an action stores automatically: texts, numbers, checkboxes, dates, records and lists of records or texts, and creates the records it got. An output of an Apex class or a DateTime stops the test.' },
    { name: 'Send Email and email alerts in flows', state: 'partly', words: 'flow action emailsimple emailalert template', text: 'Checked as in an org, and nothing is sent. Logging the email makes its Task and EmailMessage, with a rich text body or from a template. A fault path reads why an email is refused. More than one typed address, CC or BCC on a logged email stops the test.', seen: 'dml/256-flow-send-email-inputs.apex' },
    { name: 'Custom notifications in flows', state: 'partly', words: 'flow action send custom notification customnotificationaction', text: 'Send Custom Notification is checked as in an org, with and without a fault path, and nothing is sent. A target page reference, and a recipient that is a group or an opportunity, stop the test.' },
    { name: 'Other flow actions', state: 'missing', words: 'flow post to chatter submit for approval quick action', text: 'Post to Chatter, Submit for Approval and other standard actions stop the test when the flow reaches them.' },
    { name: 'Other flow elements', state: 'missing', words: 'flow transform collection sort filter wait roll back records', text: 'Transform, Collection Sort, Collection Filter, Wait and Roll Back Records stop the test when the flow reaches them.' },
  ] },
  { name: 'Flow paths and resources', group: 'Flows', more: FLOWS, topics: [
    { name: 'Flow entry conditions', state: 'partly', words: 'start filter formula ischanged only when updated to meet criteria record-triggered', text: 'Conditions, custom logic, formulas and "only when updated to meet the conditions" work. Starts With, Ends With, In and Not In take a literal text, on some field types.', seen: 'triggers/041-flow-entry-conditions.apex' },
    { name: 'Asynchronous and scheduled paths', state: 'runs', words: 'run asynchronously flow scheduled path', text: 'They do not run in a test, because an org does not run them there either.', seen: 'tests/Tst_FlowAsync.cls' },
    { name: 'Fault paths', state: 'partly', words: 'flow fault connector error handling $flow.faultmessage', text: 'Work for Create, Update and Delete Records, Apex actions and a Get Records whose filter fails, with the text of the org in `$Flow.FaultMessage`. A failed row does not undo the other rows of its statement. Without a fault path, a failed save or Apex action fails as in an org.', seen: 'dml/182-flow-fault-connector-reads-fault-message.apex' },
    { name: 'Flow formulas and text templates', state: 'partly', words: 'flow resource formula merge field texttemplate', text: 'Formulas read the triggering record, its parents, other formulas, the record a Get Records found, and text, number and date variables. A number formula is rounded at its own scale. Text templates read variables too. A variable of another type in a formula, and a currency variable in a text template, stop the test.', seen: 'dml/246-flow-formula-reads-get-records-field.apex' },
    { name: 'Flow variables and constants', state: 'partly', words: 'flow resource variable constant default value collection', text: 'Variables hold text, numbers, checkboxes, dates, records and collections, with a default. A text constant can be the input of an action and the value of a field. A default for a collection, and a constant in most other places, stop the test.', seen: 'core/192-flow-add-to-default-and-collection.apex' },
    { name: 'Flow global variables', state: 'partly', words: 'flow $record $record__prior $label $userrole $user $profile $permission $setup $api $custommetadata $organization', text: '`$Record`, `$Record__Prior` and its parents, `$Label`, `$UserRole`, `$User.Id`, `$Flow.CurrentDate` and `$Flow.CurrentDateTime` work, and `$Setup` and `$Profile.Name` in formulas. The other fields of `$User` and `$Profile`, `$Permission`, `$Organization` and `$CustomMetadata` stop the test.', seen: 'dml/259-flow-label-global.apex' },
  ] },
  { name: 'SOQL fields', group: 'SOQL and SOSL', topics: [
    { name: 'Fields and aliases', state: 'runs', words: 'soql select query object alias from', text: 'Any field of the object, and aliases in `FROM`. An unknown field or object is the same error as in an org.', seen: 'soql/236-from-alias-in-clauses.apex' },
    { name: 'Parent fields', state: 'runs', words: 'soql relationship lookup dot notation', text: 'Read, filter and sort through lookups, as in `Account.Owner.Name`.', seen: 'soql/008-parent-field.apex' },
    { name: 'Child subqueries', state: 'runs', words: 'soql relationship nested inner query', text: 'Return the child records, with their own filter, order and limit.', seen: 'soql/328-subquery-valid-relationships.apex' },
    { name: 'TYPEOF', state: 'runs', words: 'soql polymorphic what who owner', text: 'Picks fields by the type of the related record.', seen: 'soql/137-typeof-else.apex' },
    { name: 'toLabel and FORMAT', state: 'partly', words: 'soql translate picklist currency locale convertcurrency', text: '`toLabel` gives the translated label. `FORMAT` works in the `en_US` locale only. `convertCurrency` stops the test.', seen: 'soql/101-to-label-in-soql.apex' },
    { name: 'FIELDS keyword', state: 'missing', words: 'soql fields(all) fields(standard) fields(custom) select star', text: '`FIELDS(ALL)`, `FIELDS(STANDARD)` and `FIELDS(CUSTOM)` stop the test.' },
  ] },
  { name: 'SOQL filters', group: 'SOQL and SOSL', topics: [
    { name: 'WHERE conditions', state: 'runs', words: 'soql filter and or not like in null comparison operator', text: 'Comparisons, `LIKE`, `IN`, `NOT IN`, `AND`, `OR` and `NOT`, with the rules an org has for null and letter case.', seen: 'soql/021-and-or-not.apex' },
    { name: 'Bind variables', state: 'runs', words: 'soql colon variable', text: 'Values, lists and sets, in inline and dynamic queries.', seen: 'soql/012-bind-variables.apex' },
    { name: 'Semi-joins and anti-joins', state: 'runs', words: 'soql in select subquery not in where', text: '`IN` and `NOT IN` with a query inside.', seen: 'soql/063-with-semi-join.apex' },
    { name: 'Date literals', state: 'partly', words: 'soql today yesterday last_n_days this_week this_month this_quarter this_year fiscal', text: '`TODAY`, `THIS_WEEK`, `THIS_QUARTER`, `LAST_YEAR`, `LAST_N_DAYS:n` and others work. `LAST_N_YEARS:n` and fiscal periods, such as `THIS_FISCAL_YEAR`, stop the test.', seen: 'soql/159-this-week-this-month.apex' },
    { name: 'Date functions', state: 'partly', words: 'soql calendar_year calendar_month day_only hour_in_day fiscal_year converttimezone group by month', text: '`CALENDAR_YEAR` and `FISCAL_YEAR` work in every clause, with a fiscal year that starts in January. `CALENDAR_MONTH`, `DAY_ONLY`, `HOUR_IN_DAY` and the others stop the test.', seen: 'soql/130-calendar-year-alias.apex' },
    { name: 'Multi-select picklist filters', state: 'missing', words: 'soql includes excludes multipicklist', text: '`INCLUDES` and `EXCLUDES` stop the test.' },
    { name: 'Distance and location', state: 'missing', words: 'soql geolocation distance', text: '`DISTANCE` and `GEOLOCATION` stop the test.' },
    { name: 'Data categories', state: 'missing', words: 'soql with data category knowledge', text: '`WITH DATA CATEGORY` stops the test.' },
  ] },
  { name: 'SOQL sorting and totals', group: 'SOQL and SOSL', topics: [
    { name: 'Order, limit and offset', state: 'runs', words: 'soql order by nulls first last limit offset sort', text: 'Text, numbers and picklists sort as in an org. Without `ORDER BY`, rows come in the order they were inserted.', seen: 'soql/018-order-by-nulls.apex' },
    { name: 'Aggregate functions', state: 'partly', words: 'soql count sum avg min max count_distinct aggregateresult', text: '`COUNT`, `COUNT_DISTINCT`, `SUM`, `AVG`, `MIN` and `MAX`. `MIN` and `MAX` of a picklist follow its own order. Comparing one with text in `HAVING` stops the test.', seen: 'soql/049-aggregate-functions.apex' },
    { name: 'GROUP BY and HAVING', state: 'runs', words: 'soql group aggregate', text: 'Groups by fields and parent fields, with filters on the totals.', seen: 'soql/054-aggregate-parent-group.apex' },
    { name: 'ROLLUP and CUBE', state: 'runs', words: 'soql group by rollup cube grouping subtotal', text: 'Give subtotals, with `GROUPING` to tell them apart.', seen: 'soql/211-group-by-rollup-with-grouping.apex' },
  ] },
  { name: 'Running SOQL and SOSL', group: 'SOQL and SOSL', topics: [
    { name: 'Dynamic SOQL', state: 'runs', words: 'database.query querywithbinds countquery string', text: '`Database.query` and `Database.queryWithBinds`, with the errors of an org.', seen: 'soql/041-query-with-binds.apex' },
    { name: 'Permissions in queries', state: 'runs', words: 'soql with user_mode system_mode security_enforced fls', text: '`WITH USER_MODE` and `WITH SYSTEM_MODE` work, inline and dynamic. `WITH SECURITY_ENFORCED` is refused where an org refuses it.', seen: 'soql/062-with-user-mode-inline.apex' },
    { name: 'Deleted records', state: 'runs', words: 'soql all rows isdeleted recycle bin', text: '`ALL ROWS` finds deleted records too.', seen: 'soql/391-child-subquery-all-rows.apex' },
    { name: 'Record locking', state: 'runs', words: 'soql for update lock', text: '`FOR UPDATE` is accepted.', seen: 'soql/047-query-for-update-security.apex' },
    { name: 'Query locators', state: 'runs', words: 'database.getquerylocator batch iterator', text: 'Work in a batch class and with an iterator.', seen: 'soql/153-query-locator-iterator.apex' },
    { name: 'Apex cursors', state: 'runs', words: 'pagination cursor getcursor accesslevel', text: '`Database.getCursor` and pagination cursors work, with their limits, in user mode or system mode.', seen: 'soql/151-cursor.apex' },
    { name: 'SOSL', state: 'runs', words: 'search find setfixedsearchresults', text: 'A search in a test finds nothing until you call `Test.setFixedSearchResults`, as in an org.', seen: 'tests/Tst_Sosl.cls' },
    { name: 'Scope, view and tracking clauses', state: 'missing', words: 'soql using scope for view for reference update tracking viewstat', text: '`USING SCOPE`, `FOR VIEW`, `FOR REFERENCE` and `UPDATE TRACKING` stop the test.' },
  ] },
  { name: 'Component preview', group: 'Lightning web components', more: PREVIEW, topics: [
    { name: 'Lightning web component preview', state: 'runs', words: 'lwc component browser', text: 'See your components in a browser, calling your real Apex. Nothing is deployed.' },
    { name: 'Apex in components', state: 'runs', words: 'lwc wire imperative auraenabled cacheable refreshapex', text: 'Wired and imperative calls run your real Apex. `refreshApex` works.' },
    { name: 'Lightning base components', state: 'partly', words: 'lwc standard components lightning-button lightning-datatable slds', text: `${components.runs.length} of ${components.all} run, most of them Salesforce's own published code. One that is not built shows as a box with its name.`, more: ['See the components', '/features#components'] },
    { name: 'Lightning UI API', state: 'runs', words: 'lwc uiapi uirecordapi uiobjectinfoapi getrecord getobjectinfo getpicklistvalues lightning data service lds wire adapter', text: 'Records, object info and picklist values, read and saved as the chosen user with their permissions, sharing, triggers and flows.', more: ['See the functions', '/features#modules'], seen: 'uiapi/001-read-record.uiapi.json' },
    { name: 'Record forms', state: 'partly', words: 'lwc lightning-record-form lightning-record-edit-form lightning-record-view-form lightning-input-field layout', text: 'View, edit and create records. Rich text and location fields are not built yet. A form that uses a page layout needs that layout in your source.' },
    { name: 'Record picker', state: 'partly', words: 'lwc lightning-record-picker lookup', text: 'Searches your data as the chosen user. Most filters work. Recent Items does not.' },
    { name: 'GraphQL wire adapter', state: 'missing', words: 'lwc lightning/graphql uigraphqlapi gql query', text: 'A GraphQL query gets no answer from your data. You can mock its result in the preview.' },
    { name: 'Related lists and list views', state: 'missing', words: 'lwc uirelatedlistapi uilistsapi getrelatedlistrecords getlistinfobyname', text: 'The wires get no answer from your data. You can mock their results in the preview.' },
    { name: 'Toasts and modals', state: 'runs', words: 'lwc showtoastevent lightningmodal alert confirm prompt dialog quick action', text: 'Toasts, `LightningModal`, alert, confirm, prompt and quick actions open as they do in an org.' },
    { name: 'Lightning navigation', state: 'partly', words: 'lwc navigationmixin currentpagereference page reference', text: 'Opens your other components. Any other page is named in the log and not opened.' },
    { name: 'Lightning message service', state: 'runs', words: 'lwc lms message channel publish subscribe', text: 'Components on the same page can publish and subscribe.' },
    { name: 'Flow screen components', state: 'partly', words: 'lwc lightning/flowsupport flowattributechangeevent flownavigationnextevent screen flow', text: 'The component shows on its own page. Its flow events are written to the log, and no flow runs.' },
    { name: 'Labels, static resources and user', state: 'runs', words: 'lwc @salesforce/label @salesforce/resourceurl @salesforce/user @salesforce/schema @salesforce/custompermission @salesforce/i18n custom labels', text: 'The `@salesforce` imports are read from your source and the chosen user.' },
    { name: 'Mocks in the preview', state: 'runs', words: 'lwc mock state loading error fake data', text: 'Replace the result of any Apex call or wire, and save it as a named state.' },
    { name: 'Streaming in components', state: 'missing', words: 'lwc empapi platform events subscribe cometd', text: '`lightning/empApi` is not built yet.' },
    { name: 'Console tabs in components', state: 'missing', words: 'lwc workspace api platformworkspaceapi service console opentab', text: '`lightning/platformWorkspaceApi` is not built yet.' },
    { name: 'Apex continuations', state: 'missing', words: 'lwc continuation long running callout apexcontinuation', text: '`@salesforce/apexContinuation` is not built yet.' },
  ] },
];

const known = readFileSync(join(process.cwd(), '../docs/reference/compatibility.md'), 'utf8');
for (const { name, seen } of AREAS.flatMap((area) => area.topics)) {
  if (!seen) continue;
  if (!existsSync(join(process.cwd(), '../packages/conformance/cases', seen))) throw new Error(`src/lib/platform.ts bases "${name}" on ${seen}, which is no conformance case`);
  if (known.includes(`\`${seen}\``)) throw new Error(`src/lib/platform.ts bases "${name}" on ${seen}, which does not match the org`);
}

export const slug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
export const LABELS: Record<State, string> = { runs: 'Runs locally', partly: 'Partly', missing: 'Not built yet', never: 'Not run' };
export const areas = AREAS.map((area) => ({ ...area, id: slug(area.name), topics: area.topics.map((topic) => ({ ...topic, id: slug(topic.name) })) }));
export const groups = [...new Set(areas.map(({ group }) => group))].map((name) => ({ name, id: slug(name), areas: areas.filter(({ group }) => group === name) }));
export const topics = areas.flatMap((area) => area.topics);
