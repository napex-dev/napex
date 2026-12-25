import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { components } from './lightning.ts';

type State = 'runs' | 'partly' | 'missing' | 'never';
interface Topic { name: string; state: State; text: string; words?: string; more?: [label: string, href: string]; seen?: string }

const ACCESS: Topic['more'] = ['Read the docs', '/reference/permissions'];
const ORG: Topic['more'] = ['Describe your org', '/reference/configuration#your-org'];
const PACKAGES: Topic['more'] = ['Fake a managed package', '/how-to/fake-a-managed-package'];
const PREVIEW: Topic['more'] = ['Read the docs', '/reference/preview'];
const DATA: Topic['more'] = ['Seed data', '/reference/configuration#seed-data'];

const AREAS: { name: string; more?: Topic['more']; topics: Topic[] }[] = [
  { name: 'Permissions and sharing', more: ACCESS, topics: [
    { name: 'Permission sets', state: 'runs', words: 'permset assignment', text: 'Read from your source. Assign one in a test with `PermissionSetAssignment`, or to the default user with `--assign-perms`.', seen: 'tests/Tst_PermissionSetKinds.cls' },
    { name: 'Permission set groups', state: 'runs', words: 'psg', text: 'A user gets everything the member permission sets give, less what a muting permission set takes away. Assign a group in a test, or with `--assign-psg`.', seen: 'tests/Tst_PermissionSetKinds.cls' },
    { name: 'Muting permission sets', state: 'runs', words: 'mute muted psg', text: 'Takes object, field and custom permissions away from what a user gets through the group. A permission the user also holds another way stays. Muting a user permission has no effect in a test, as in an org.', seen: 'tests/Tst_MutedAccess.cls' },
    { name: 'Profiles', state: 'partly', words: 'standard user minimum access system administrator read only', text: 'Your own come from source. System Administrator, Standard User, Minimum Access, Contract Manager, Marketing User and Solution Manager are built in. The Read Only profile stops with `not implemented`.', seen: 'tests/Tst_CustomProfile.cls' },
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
  { name: 'Saving records', topics: [
    { name: 'Apex triggers', state: 'runs', words: 'trigger before after insert update delete undelete', text: 'All trigger events run. A partial save runs the triggers again for the rows that are left, as in an org.', seen: 'triggers/001-insert-fires-before-and-after.apex' },
    { name: 'Order of execution', state: 'partly', words: 'save order', text: 'Triggers, checks, workflow rules, flows and parent saves run in the order Salesforce documents. Assignment, escalation and entitlement steps are skipped.', seen: 'triggers/025-before-save-flow-sets-field-before-trigger.apex' },
    { name: 'Validation rules', state: 'runs', words: 'formula error message', text: 'Read from your source, with the error message, field and code an org gives.', seen: 'dml/142-validation-rules.apex' },
    { name: 'Required and unique fields', state: 'runs', words: 'external id duplicate value', text: 'Refused with the same status code and message as in an org.', seen: 'dml/139-unique-field-on-insert-and-update.apex' },
    { name: 'Lookup filters', state: 'runs', words: 'filtered lookup', text: 'Read from your source, and checked when a record is saved.', seen: 'dml/480-lookup-filter.apex' },
    { name: 'Duplicate rules', state: 'partly', words: 'matching rules fuzzy', text: 'Exact matching works, for both block and alert. Fuzzy matching, and matching against another object, stop with `not implemented`.', seen: 'dml/145-duplicate-rule-block.apex' },
    { name: 'Roll-up summary fields', state: 'runs', words: 'rollup count sum min max', text: 'Calculated from the child records when read. A change to a child also saves its parent, with the triggers of the parent.', seen: 'soql/121-rollup-after-child-insert.apex' },
    { name: 'Formula fields', state: 'runs', words: 'calculated cross object', text: 'Calculated when read, across relationships too.', seen: 'soql/067-formula-fields-in-select.apex' },
    { name: 'Record types', state: 'runs', words: 'recordtype default', text: 'Read from your source, with their picklist defaults and the default record type of the user.', seen: 'describe/111-get-record-type-infos.apex' },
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
    { name: 'Assignment rules', state: 'missing', words: 'lead case assignment auto-response', text: 'Assignment and auto-response rules are skipped without a message, so the owner stays as your code set it.' },
    { name: 'Escalation rules and entitlements', state: 'missing', words: 'entitlement process milestones case', text: 'Skipped without a message.' },
    { name: 'Process Builder', state: 'missing', words: 'processes', text: 'Skipped without a message.' },
  ] },
  { name: 'Flows', topics: [
    { name: 'Record-triggered flows', state: 'runs', words: 'before save after save delete flow trigger order', text: 'Before-save, after-save and before-delete flows run with every save. Without a trigger order they run by name, where an org uses the activation date.', seen: 'triggers/040-flow-trigger-types.apex' },
    { name: 'Autolaunched flows and subflows', state: 'runs', words: 'flow.interview invocable', text: 'Start one from Apex with `Flow.Interview`, or call it from another flow.', seen: 'dml/160-record-triggered-flow-calls-subflow.apex' },
    { name: 'Flow elements', state: 'partly', words: 'get records create update delete decision loop assignment custom error action transform collection sort filter wait', text: 'Get, Create, Update and Delete Records, Decision, Assignment, Loop, Subflow, Custom Error, Apex actions, Send Email and email alerts run. Any other element stops the test when the flow reaches it.', seen: 'dml/202-flow-bulk-apex-action-one-invocable-call.apex' },
    { name: 'Asynchronous and scheduled paths', state: 'runs', words: 'run asynchronously flow scheduled path', text: 'They do not run in a test, because an org does not run them there either.', seen: 'tests/Tst_FlowAsync.cls' },
    { name: 'Screen flows', state: 'never', words: 'flow screens', text: 'Not run, by design. Napex has no screens for them.' },
  ] },
  { name: 'Queries and data', topics: [
    { name: 'SOQL', state: 'runs', words: 'query subquery relationship aggregate group by dynamic typeof', text: 'Relationships, subqueries, aggregates and dynamic queries run in memory. Without `ORDER BY`, rows come in the order they were inserted.', seen: 'soql/137-typeof-else.apex' },
    { name: 'SOSL', state: 'runs', words: 'search find setfixedsearchresults', text: 'A search in a test finds nothing until you call `Test.setFixedSearchResults`, as in an org.', seen: 'tests/Tst_Sosl.cls' },
    { name: 'Apex cursors', state: 'runs', words: 'pagination cursor', text: '`Database.getCursor` and pagination cursors work, with their limits.', seen: 'soql/151-cursor.apex' },
    { name: 'Custom metadata types', state: 'runs', words: 'mdt cmdt', text: 'Records come from your source, by query or by `getInstance` and `getAll`.', seen: 'metadata/003-getinstance-name.apex' },
    { name: 'Custom settings', state: 'runs', words: 'hierarchy list getinstance getorgdefaults', text: 'Hierarchy and list settings, with the organization, profile and user levels.', seen: 'settings/003-hier-user-precedence.apex' },
    { name: 'Custom labels and translations', state: 'runs', words: 'system.label translation workbench tolabel', text: 'Read from your source, translated into the language of the user.', seen: 'tests/Tst_TranslatedLabels.cls' },
    { name: 'Field sets', state: 'runs', words: 'fieldset', text: 'Read from your source, with `getFields` and the rest.', seen: 'describe/102-field-sets.apex' },
    { name: 'Existing org data', state: 'runs', words: 'seealldata seed csv', text: 'Tests with `SeeAllData=true` read CSV files you export. Your files never change.', more: DATA },
    { name: 'Person accounts', state: 'runs', words: 'ispersonaccount', text: 'Turn them on with `--person-accounts`.', more: ORG, seen: 'person/001-person-account-insert-with-last-name.apex' },
    { name: 'Contacts to multiple accounts', state: 'runs', words: 'accountcontactrelation', text: 'Turn it on with `--contacts-to-multiple-accounts`. It cannot be combined with person accounts.', more: ORG, seen: 'contacts/001-plan-probe-account-contact-relation.apex' },
    { name: 'Multi-currency', state: 'missing', words: 'multiple currencies currencyisocode', text: 'Saving a record in a multi-currency org stops with `not implemented`.', more: ORG },
  ] },
  { name: 'Async and events', topics: [
    { name: 'Queueable Apex', state: 'runs', words: 'enqueuejob finalizer chain async', text: 'Runs at `Test.stopTest`, with finalizers.', seen: 'tests/Tst_Queueable.cls' },
    { name: 'Batch Apex', state: 'runs', words: 'executebatch batchable async', text: 'Runs at `Test.stopTest`, with one `execute`. More records than the batch size is the same error as in an org.', seen: 'tests/Tst_Batch.cls' },
    { name: 'Scheduled Apex', state: 'runs', words: 'schedulable cron system.schedule async', text: 'A scheduled job runs once at `Test.stopTest`. A job written as an inner class does not run, as in an org.', seen: 'tests/Tst_ScheduleTopLevel.cls' },
    { name: 'Future methods', state: 'runs', words: '@future async', text: 'Run at `Test.stopTest`.', seen: 'tests/Tst_Future.cls' },
    { name: 'Platform events', state: 'runs', words: 'eventbus publish subscribe trigger', text: 'Published events reach their triggers at `Test.stopTest`, or when you call `Test.getEventBus().deliver()`.', seen: 'events/Tst_EventBus.cls' },
    { name: 'Change Data Capture', state: 'missing', words: 'cdc change events', text: 'A save publishes no change event. A test can build one and hand it to your code.' },
    { name: 'Governor limits', state: 'partly', words: 'limitexception too many soql queries 101 dml rows', text: 'Too many queries, DML statements or DML rows stops the test with a `LimitException`. Going over other limits can stop with `not implemented`.', seen: 'tests/Tst_Limits.cls' },
  ] },
  { name: 'Callouts and email', topics: [
    { name: 'HTTP callouts', state: 'runs', words: 'rest http httpcalloutmock integration named credential', text: 'Answered by your `HttpCalloutMock`. Nothing is sent. Endpoints with a named credential work too.', seen: 'tests/Tst_Http.cls' },
    { name: 'SOAP callouts', state: 'runs', words: 'web service webservicemock wsdl', text: 'Answered by your `WebServiceMock`. Nothing is sent.', seen: 'tests/Tst_WebServiceMock.cls' },
    { name: 'Apex REST services', state: 'runs', words: 'restresource restcontext endpoint', text: 'Test an `@RestResource` class by setting `RestContext`.', seen: 'tests/Tst_Rest.cls' },
    { name: 'Email', state: 'runs', words: 'sendemail messaging singleemailmessage template', text: '`Messaging.sendEmail` checks and counts the email as an org does. Nothing is sent.', seen: 'tests/Tst_Email.cls' },
    { name: 'Platform Cache', state: 'runs', words: 'org session partition', text: 'Org and session cache work in memory, with expiry.', seen: 'tests/Tst_Cache.cls' },
  ] },
  { name: 'Component preview', more: PREVIEW, topics: [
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
  { name: 'Tools and testing', topics: [
    { name: 'Code coverage', state: 'runs', words: 'percent lines 75%', text: 'Line coverage, counted as the org counts it. Run `napex test --coverage`.', more: ['napex test', '/reference/cli/test'] },
    { name: 'Missing metadata check', state: 'runs', words: 'napex check deploy errors', text: '`napex check` lists objects, fields and labels your code uses that your source does not have.', more: ['napex check', '/reference/cli/check'] },
    { name: 'Gap check', state: 'runs', words: 'napex gaps not implemented unsupported whole project', text: '`napex gaps` lists everything your project uses that Napex cannot run yet.', more: ['napex gaps', '/reference/cli/gaps'] },
    { name: 'Continuous integration', state: 'runs', words: 'ci github actions pipeline', text: 'Run your tests on every pull request, with no org and no login.', more: ['Run in CI', '/how-to/run-in-ci'] },
    { name: 'Managed packages', state: 'partly', words: 'namespace installed package', text: 'Their code is hidden, so every method returns `null` until you write a fake.', more: PACKAGES },
    { name: 'Stub API', state: 'runs', words: 'createstub stubprovider mocking', text: '`Test.createStub` works, so mocking libraries built on it can run.', seen: 'tests/Tst_StubCalls.cls' },
    { name: 'Run as another user', state: 'runs', words: 'system.runas', text: '`System.runAs` switches the user, with the permissions and sharing of that user.', seen: 'tests/Tst_RunAs.cls' },
    { name: 'Visualforce controllers', state: 'runs', words: 'standardcontroller pagereference apexpages', text: 'Controllers, `PageReference` and page messages work in tests.', seen: 'tests/Tst_StandardController.cls' },
  ] },
];

const known = readFileSync(join(process.cwd(), '../docs/reference/compatibility.md'), 'utf8');
for (const { name, seen } of AREAS.flatMap((area) => area.topics)) {
  if (!seen) continue;
  if (!existsSync(join(process.cwd(), '../packages/conformance/cases', seen))) throw new Error(`src/lib/platform.ts bases "${name}" on ${seen}, which is no conformance case`);
  if (known.includes(`\`${seen}\``)) throw new Error(`src/lib/platform.ts bases "${name}" on ${seen}, which does not match the org`);
}

const slug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
export const LABELS: Record<State, string> = { runs: 'Runs locally', partly: 'Partly', missing: 'Not built yet', never: 'Not run' };
export const areas = AREAS.map((area) => ({ ...area, id: slug(area.name), topics: area.topics.map((topic) => ({ ...topic, id: slug(topic.name) })) }));
export const topics = areas.flatMap((area) => area.topics);
