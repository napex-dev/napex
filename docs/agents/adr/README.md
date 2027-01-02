# Decision records

What the code cannot say itself: one decision per record, with the places it holds under "In the code". `grep -rn <symbol or file> docs/agents/adr` finds the records of the code you are about to change. Numbers start at 0061, because 0001 to 0060 were the records that `docs/explanation/design/` replaced.

An issue number in a record written before development moved to this repository, right after version 0.4.0, refers to the archived private one.

| # | Decision |
| --- | --- |
| [0061](0061-access.md) | The nearest sharing declaration on the call stack decides record access |
| [0062](0062-access-and-mixed-dml.md) | Permission sets are expanded in one place, and setup objects are kept apart from data objects as in the org |
| [0063](0063-access-modes.md) | A call's access mode and the running user's permissions are answered by one access view |
| [0064](0064-apex-ast-contract.md) | The Apex AST is our own, and its fields follow fixed conventions |
| [0065](0065-apex-exception-reporting.md) | ApexException carries how the org reports and catches each exception |
| [0066](0066-apex-parse-cache.md) | Whole-file parses are cached as JSON, keyed by everything the parse depends on |
| [0067](0067-apex-query-ast-contract.md) | Inline SOQL and SOSL are carried as structured queries that record what the org would refuse |
| [0068](0068-apex-query-mapping-matches-org.md) | Query mapping reproduces the org where the grammar disagrees with it |
| [0069](0069-apex-source-mapping.md) | Mapping keeps Apex's source-level behaviour where the parse tree suggests otherwise |
| [0070](0070-async.md) | Async jobs are queued and run later, each on copies and its own stack |
| [0071](0071-async-jobs.md) | Async jobs queue in the run and leave the job rows, limits and transaction behaviour the org shows |
| [0072](0072-auto-number.md) | Auto numbers are given only when their full text can be known |
| [0073](0073-blob-topdf-layout.md) | Blob.toPdf reproduces the org's file for plain text and marks any other file as not the org's |
| [0074](0074-callouts.md) | Callout limits and blocks are tracked per transaction-like context |
| [0075](0075-callouts-run-only-against-mocks.md) | A callout is answered only by a mock, with the org's checks in the org's order |
| [0076](0076-case-layout.md) | A suite of cases shares one set of classes and triggers, deployed to the org and loaded locally the same way |
| [0077](0077-case-schema.md) | A case runs against the standard schema, the conformance org's source and the org data that only that org has |
| [0078](0078-casts.md) | Casts and instanceof follow the org's conversion rules |
| [0079](0079-census.md) | A census run goes on past Gaps with assumed values and never counts such a method as a pass |
| [0080](0080-check-detection.md) | napex check reports missing items only under names a retrieve can return |
| [0081](0081-check-writes.md) | napex check writes only what was asked for and never replaces a project file |
| [0082](0082-checker-soundness.md) | The checker reports only what it is sure of |
| [0083](0083-checker-state.md) | Checker results are kept beside the shared AST and cached per session |
| [0084](0084-cli-flags.md) | A .napexrc holds a project setup, not what a single run asks for |
| [0085](0085-cli-output.md) | Exit codes and output streams carry a fixed meaning |
| [0086](0086-cli-startup.md) | The CLI is started with its own Node flags, and its launcher takes care of signals and exit status |
| [0087](0087-collection-semantics.md) | List, Set and Map reproduce Apex equality, order and mutation rules, not JavaScript's |
| [0088](0088-comparing-outcomes.md) | A run is compared with a recording only on what the org can be expected to reproduce |
| [0089](0089-compile-error-or-gap.md) | A missing native member is a compile error only when the registry is known to be complete |
| [0090](0090-compile-rules.md) | Org compile rules are reproduced as recorded, including their exceptions |
| [0091](0091-coverage.md) | Coverage never claims more than was run |
| [0092](0092-coverage-lines.md) | Coverage probes reproduce which lines the org counts and covers |
| [0093](0093-cron-schedule.md) | System.schedule reads Quartz expressions only as far as recordings and Quartz rules support |
| [0094](0094-custom-metadata-records.md) | Custom metadata records are built from source to look like what getAll, getInstance and SOQL return in the org |
| [0095](0095-custom-settings.md) | Custom setting lookups follow the org owner chain and object identity |
| [0096](0096-dates.md) | Dates, times and time zones follow the org's Java behaviour |
| [0097](0097-deletion-and-recycle-bin.md) | Delete, empty and undelete follow the org recycle bin, including what goes with a record |
| [0098](0098-describe.md) | Describes come from the org's schema and answer only what the schema and recordings support |
| [0099](0099-dml-api.md) | Database methods and DML statements share one save path and reproduce the org's overload quirks |
| [0100](0100-docs-cache.md) | The docs index lives in a shared user cache under a versioned format |
| [0101](0101-docs-reading.md) | The guides are read from the layout and fonts of their PDFs |
| [0102](0102-duplicate-rules.md) | Duplicate rules are evaluated only for the matching they were recorded to do |
| [0103](0103-email.md) | Email sends and template rendering reproduce only the recorded records and merge fields |
| [0104](0104-email-send-model.md) | Email is never delivered, but is validated, counted and recorded as the org does |
| [0105](0105-evaluation-order.md) | Operands, initializers and constructors run in the order the org runs them |
| [0106](0106-events-are-published.md) | Platform events are published to a queue and never stored as records |
| [0107](0107-evidence.md) | Results follow conformance recordings, and unrecordable behaviour is pinned by unit tests |
| [0108](0108-exceptions.md) | Limit and assert exceptions cannot be caught and skip finally blocks |
| [0109](0109-exceptions-follow-the-org.md) | Exceptions reproduce the org's names, messages and error details |
| [0110](0110-flow-batched-interviews.md) | The interviews of one save advance together, and a batch element does its work once for all of them |
| [0111](0111-flow-comparisons.md) | Flow conditions use the org's own rules for null, blank, text case and empty collections |
| [0112](0112-flow-compiled-once.md) | A flow definition compiles once into closures that hold no run state |
| [0113](0113-flow-custom-error.md) | A Custom Error keeps its messages on the interview and the flow goes on |
| [0114](0114-flow-definitions.md) | A flow is parsed once per file into a read-only definition shared by every run |
| [0115](0115-flow-email.md) | Send Email and Email Alert refuse and render as the org does and do not count against the Apex email limit |
| [0116](0116-flow-faults.md) | A failed element is a fault of each interview it belongs to, worded as the org words it |
| [0117](0117-flow-formulas-and-queries.md) | A flow formula is translated into the engine's formula, and a batch of flow queries is counted as one |
| [0118](0118-flow-formulas-and-text.md) | Flow formulas and templates read values through the formula engine and write numbers as the org does |
| [0119](0119-flow-from-apex.md) | Flows started from Apex follow what the org accepts, not what a run would need |
| [0120](0120-flow-gaps-and-census.md) | A flow construct with no recorded behaviour raises a Gap only where its value or effect is needed |
| [0121](0121-flow-loop-and-async.md) | Only the paths and positions the org runs in a test are kept |
| [0122](0122-flow-record-values.md) | Flow reads and writes of record values follow the org, not Apex |
| [0123](0123-flow-seam.md) | Saves and Flow interviews meet only through ports in the Apex model |
| [0124](0124-formula-evaluation.md) | One formula engine serves formula fields, validation rules and FormulaEval, with the org's blank, scale and date rules |
| [0125](0125-formula-evaluation-limits.md) | Formula parsing and evaluation are bounded so hostile input cannot exhaust the host |
| [0126](0126-formula-evaluator-api.md) | Formula functions reach the evaluator only through the function context |
| [0127](0127-formula-exact-decimals.md) | Formula addition, subtraction, multiplication and remainder compute on exact decimals |
| [0128](0128-formula-null-semantics.md) | Blank values behave differently in text, numeric and temporal formula contexts |
| [0129](0129-formula-operator-precedence.md) | Formula operator precedence follows Salesforce, not mathematical convention |
| [0130](0130-formula-rounding.md) | CEILING and FLOOR differ from MCEILING and MFLOOR for negative numbers |
| [0131](0131-formula-schema-typing.md) | An optional describe-compatible schema types field values before the formula sees them |
| [0132](0132-formula-temporal-values.md) | Formula dates are UTC Date objects, times are milliseconds since GMT midnight, and the user's time zone is injected |
| [0133](0133-formula-text-functions.md) | Formula text functions guard HTML output and keep characters whole |
| [0134](0134-governor-limit-counting.md) | Limits count what the org was recorded to count, per limit context |
| [0135](0135-json-reading-follows-jackson.md) | JSON reading reproduces Jackson's positions, laziness and error messages |
| [0136](0136-json-serialization-shape.md) | JSON is written with the org's member names, ordering and omissions |
| [0137](0137-json-typed-deserialization.md) | JSON.deserialize accepts and refuses values the way the org does |
| [0138](0138-junit.md) | A JUnit file always describes the latest run |
| [0139](0139-lazy-reads-and-caches.md) | Files and schemas are read on first use and cached only where staleness can be detected |
| [0140](0140-lead-conversion-and-merge.md) | Lead conversion and merge save through the order of execution in the org's order |
| [0141](0141-live-preview.md) | A live org keeps its state between transactions and carries it across code reloads |
| [0142](0142-lookups-and-related-records.md) | Lookups and relationships are enforced only where the run can tell what the org would answer |
| [0143](0143-maintainer-scripts.md) | Generated data is built by maintainer scripts that only read, and is committed |
| [0144](0144-managed-signatures.md) | Managed package signatures come from the Tooling API's SymbolTable, and their gaps are handled on reading |
| [0145](0145-measurements.md) | The published demo and numbers come from recorded real runs |
| [0146](0146-schema-completeness.md) | A schema claims a type name does not exist only when it lists every name |
| [0147](0147-schema-contents.md) | A schema holds object describes and metadata, and of records only the setup rows a test sees without SeeAllData |
| [0148](0148-name-resolution.md) | A package's code sees its own names bare and first |
| [0149](0149-names.md) | Names, including a script's own variables, resolve in Apex's order of shadowing and lifetime |
| [0150](0150-native-api-org-behaviour.md) | Native APIs reproduce the org's particular answers, with stand-ins where its values cannot be known |
| [0151](0151-native-context.md) | NativeContext is the only view native code has of a run |
| [0152](0152-new-record-defaults.md) | A new record gets the same defaults from newSObject as from an insert, filled before flows and triggers |
| [0153](0153-numbers-follow-java.md) | Numbers behave like the Java types underneath Apex |
| [0154](0154-org-connection.md) | The org's access token goes only into requests, and a refused session is retried once with fresh credentials |
| [0155](0155-org-describe-gaps.md) | The org reader fills what the REST describe does not say from the Tooling API |
| [0156](0156-org-schema-unknowns.md) | What the org schema does not know stays unknown and is never assumed |
| [0157](0157-org-settings.md) | Each org setting is true, false or unread, and is proven by the describe where possible |
| [0158](0158-org-shape-from-source.md) | What an org assigns and source cannot say is made up stably from names |
| [0159](0159-org-tables-from-describe.md) | Fixed org lists are copied from a scratch org into the source |
| [0160](0160-overload-resolution.md) | Overloads are chosen from declared types by rules shared by checker and runtime |
| [0161](0161-overloads.md) | The checker chooses overloads at compile time and run time only decides overrides or the undecided |
| [0162](0162-packaging.md) | Napex ships as one package built from the repository layout |
| [0163](0163-parent-save-and-rollups.md) | A child change that moves a roll-up saves the parent through the normal save |
| [0164](0164-permissions.md) | Object and field permissions are checked once, before the order of execution, and depend on the access mode and API version |
| [0165](0165-platform-accounts-contacts-files.md) | Records the platform creates alongside an Account, Contact or ContentVersion are saved by their own plans |
| [0166](0166-platform-activities-and-email.md) | The platform layer fills Task, Event and Email fields at the phase where the org fills them |
| [0167](0167-platform-cache.md) | Platform Cache behaves as the 0 MB and platform-cache recordings show, and evicts what the org surely evicts |
| [0168](0168-platform-checks.md) | The platform layer's case tables and plan probes are checked by the repository, and plan behaviour is tested only through cases |
| [0169](0169-platform-classes.md) | Small platform namespaces implement the recorded cases and refuse the rest |
| [0170](0170-platform-sales.md) | Opportunity, campaign and line item behaviour is modelled as differences from the standard save plan |
| [0171](0171-platform-setup-and-settings.md) | Setup records and hierarchy custom settings are filled and refused by their own save plans |
| [0172](0172-platform-sharing.md) | Share rows are maintained by the platform layer after the write |
| [0173](0173-native-class-contract.md) | Native classes are declared to the runtime and checker through NativeClassDef and shared run-state keys |
| [0174](0174-portable-deterministic.md) | The harness gives the same result on every checkout and operating system |
| [0175](0175-preview.md) | napex preview prints the URL first and then keeps serving |
| [0176](0176-preview-browser-tests-share-one-server-per-worker.md) | Browser tests share one preview per worker and reset its data |
| [0177](0177-preview-builds-its-own-lightning-components.md) | Napex writes its own input field, record picker and quick action panel |
| [0178](0178-preview-caches-compiles-and-versions-module-urls.md) | Compiled modules are cached and every change gets a new URL |
| [0179](0179-preview-frame-keeps-component-state.md) | The frame applies changes to a running component and reloads only when it must |
| [0180](0180-preview-interface-keeps-what-the-developer-typed.md) | The interface does not overwrite input the developer is still editing |
| [0181](0181-preview-mocks-never-fall-through-to-real-apex.md) | A state that cannot be read never runs the real Apex in a mock's place |
| [0182](0182-preview-reports-gaps-instead-of-guessing.md) | What the preview cannot answer is shown as a Gap |
| [0183](0183-preview-runs-the-org-in-a-stoppable-worker.md) | The live org runs in a worker thread that the host can stop and replace |
| [0184](0184-preview-server-refuses-what-it-should-not-serve.md) | The preview server limits what it reads, accepts and redistributes |
| [0185](0185-preview-serves-published-components.md) | The preview serves Salesforce's published base components and patches around them as little as possible |
| [0186](0186-preview-state-files-live-outside-the-package.md) | Preview states are JSON files at the project root |
| [0187](0187-preview-survives-any-save.md) | No state of the project's files may end the preview |
| [0188](0188-preview-takes-locale-and-context-from-the-org-rules.md) | Locale and record context are derived the way the org and base components read them |
| [0189](0189-preview-wires-behave-like-lightning.md) | Preview wires share calls and emit as Lightning Data Service does |
| [0190](0190-profile-permissions.md) | Object and field permissions follow what the org was recorded to grant, including the built-in profiles |
| [0191](0191-project.md) | What the project, schema and seed say is all a run knows; what is missing is a Gap, not a guess |
| [0192](0192-project-opening.md) | A project opens from sfdx-project.json and layered flags without writing into the project |
| [0193](0193-queries.md) | Query-like results that are computed or cursored follow the org's limits and refusals |
| [0194](0194-query-shape.md) | SOQL and SOSL reach their engines parsed, with what depends on the call already fixed |
| [0195](0195-reachability.md) | A run loads what its source names, and the rest when it first needs it |
| [0196](0196-record-store-layers.md) | The record store is a shared frozen seed layer under a versioned run layer, and stored records are never changed in place |
| [0197](0197-record-triggered-flows.md) | Record-triggered flows run in system mode, and a save nested in another of the same record runs no after-save flow |
| [0198](0198-recording-safety.md) | The recorder runs only in a scratch org that it has verified and leaves it as the next case needs it |
| [0199](0199-regex-hitend.md) | hitEnd, requireEnd and a region's edges come from a backtracking pass of our own |
| [0200](0200-regex-translation.md) | Java regular expressions are translated to JavaScript, and what cannot be matched faithfully is a gap |
| [0201](0201-release.md) | A release is one pushed version tag |
| [0202](0202-repo-gates.md) | Repository checks use lists of known exceptions that only shrink |
| [0203](0203-rollups.md) | Roll-up summary values are computed from child rows when read |
| [0204](0204-rollups-and-rules.md) | Roll-up shapes and rule filters are derived from source as the describe would give them |
| [0205](0205-run-services.md) | A run has its own clock, job queue and optional Gap census |
| [0206](0206-runtime-environment.md) | User, organization and platform values are fixed local stand-ins that follow the recorded org |
| [0207](0207-save-attempts-and-rollback.md) | A save runs as attempts that are rolled back and repeated without the failed rows |
| [0208](0208-save-checks.md) | Save checks run in the order and with the exemptions the recordings pin |
| [0209](0209-save-metadata.md) | Describes carry the save rules as metadata, with filter logic parsed in one place |
| [0210](0210-save-one-entry-attempts.md) | Every save goes through one entry that checks the call once and saves rows in undoable attempts |
| [0211](0211-save-plans-and-platform-records.md) | The save plan is chosen once per object and verb, and records the platform creates are saved with plans of their own |
| [0212](0212-save-plans-per-object.md) | Every object runs the standard plan, and platform behaviour is written as named differences from it |
| [0213](0213-saved-field-values.md) | Text, picklist and record type values are normalised on the trigger copy the way the org saves them |
| [0214](0214-saves.md) | Saves, triggers and DML statements follow the org's order and entry points |
| [0215](0215-seed-and-setup-data.md) | Seed CSV files and setup records read from an org are read as the org existing data |
| [0216](0216-serialization.md) | Values are written and read in the shapes the org or the component boundary uses |
| [0217](0217-setup-records.md) | The setup records of a run are built to look like a new org's, from built-ins, source and flags |
| [0218](0218-sharing.md) | Record visibility is computed from default access, ownership, the role hierarchy, share rows and rules |
| [0219](0219-sharing-and-access.md) | Permissions are checked according to how the code and the query ask |
| [0220](0220-sharing-work.md) | Compiled code and class knowledge are shared between runs and hold nothing of any one run |
| [0221](0221-sobject-methods.md) | SObject methods distinguish a field that is set, set to null, and only queried |
| [0222](0222-sobject-state.md) | SObject state records what was set, queried and locked, and field access follows from it |
| [0223](0223-soql.md) | SOQL restrictions and errors are reproduced per inline or dynamic form |
| [0224](0224-soql-comparison-order.md) | SOQL comparison and ordering follow the org, not JavaScript or Apex equality |
| [0225](0225-soql-row-shape.md) | A query builds rows and refuses queries in the shape and order the org does |
| [0226](0226-sorting.md) | List.sort follows the org order and its order of compare calls |
| [0227](0227-sosl-search.md) | SOSL returns what a test fixed, and outside a test only the recorded shape |
| [0228](0228-source-layering.md) | Source layers as deploying the folders in order would, with one rule per schema attribute |
| [0229](0229-source-metadata-reading.md) | Source metadata is read the way a deploy of it would be read by the org |
| [0230](0230-source-partial-schema.md) | The schema built from source adds what the platform adds and source never states |
| [0231](0231-stack.md) | Call depth and stack traces reproduce what the org prints and limits |
| [0232](0232-standard-schema.md) | The standard schema is a committed, deterministic artifact stripped of one org's own values |
| [0233](0233-live-org-preview.md) | The live org preview models separate transactions and warns where it answers without a recording |
| [0234](0234-stored-values.md) | The store fills and normalizes field values as the org would on save |
| [0235](0235-string-behaviour.md) | String methods reproduce Java and org edge behaviour that cases record |
| [0236](0236-structure.md) | The design follows what an org does, and native classes are registered, not built in |
| [0237](0237-test-harness.md) | CLI tests run isolated from the machine and mostly in one warm process |
| [0238](0238-test-mocks-and-rest.md) | REST context objects and web service mocks carry only what tests can set up |
| [0239](0239-test-workers.md) | Each test class runs on a fresh runtime, and workers share only read-only inputs |
| [0240](0240-tests.md) | Each test method runs in its own transaction from what @TestSetup left |
| [0241](0241-transaction-state.md) | Run state lives for one transaction, and only committed states are carried to the next |
| [0242](0242-trigger-execution.md) | Triggers see copies of the rows, and a chain of triggers is limited to 16 levels |
| [0243](0243-ui-api-shapes.md) | UI API answers follow the published representations and test data, and respect the user's access |
| [0244](0244-value-model.md) | Runtime values keep the org's representation of numbers, Ids, dates and objects |
| [0245](0245-values.md) | Value semantics follow recorded org behaviour, not JavaScript or Java defaults |
| [0246](0246-visualforce-and-site.md) | Visualforce, site and controller calls answer as they do with no page or site running |
| [0247](0247-workflow-rules.md) | Workflow rules run after the after triggers, and their field updates re-fire only the update triggers |
| [0248](0248-recording-or-gap.md) | New behaviour has a recording or stops with a Gap |
| [0249](0249-ui-api-cases.md) | A UI API case is asked of the REST resource, and its user is made by sf |
| [0250](0250-formula-numbers-blanks-types.md) | Formulas round, compare and refuse as the org does, and stop where a double cannot |
| [0251](0251-test-load-data.md) | Test.loadData saves through the order of execution as an entry of its own |
| [0252](0252-approximated-heap.md) | The heap is approximated from sizes measured in an org |
| [0253](0253-test-timeout.md) | A run looks at the clock itself to stop a test that never ends |
| [0254](0254-query-loop-batches.md) | A for loop over a query reads its rows in the org's batches |
| [0255](0255-business-hours.md) | Business hours are counted in wall time, from rows |
