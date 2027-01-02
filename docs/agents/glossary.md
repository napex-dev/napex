# Glossary

The words Napex uses. Napex itself is a local runtime that runs Apex and its tests against an in-memory copy of an org, checked against recordings from real orgs.

## Language

**Part**:
A folder or package named for what an org does, such as saving or querying. Imports between parts go down only (`scripts/import-order.json`).
_Avoid_: module, layer, component, service

**Entry**:
A part's `index.ts`: all that code outside the part may import of it.
_Avoid_: barrel, public API, facade

**Port**:
What a lower part declares it needs from above, such as running a flow during a save. `project` connects the real one.
_Avoid_: interface, hook, callback, dependency

**Org**:
The simulated org: what an org does with records, in the folder `org` and its parts.

**Jobs**:
The Queueable, batch, scheduled and future work of a transaction. It holds the queue and its job rows; `batch` is how a batch runs.

**Saving**:
What happens to rows from a DML statement to the stored record: the order of execution and its `workflow` rules, the `objects` with save plans of their own, the save `checks`, `duplicates`, roll-ups to `parents`, the `recycle-bin`, `platform-events`, sent `email` and `lead-conversion`.

**Querying**:
SOQL and the rows the org computes for it. `soql` holds the language.

**Access**:
What the running user may do: `permissions` say which objects and fields, `sharing` says which records.

**Formulas**:
The values the org computes from a record: formula fields, default values, roll-ups and flow formulas.

**Records**:
The lowest part of `org`: the stored rows of a run (`records/store`, the **org store**), and the rest of an **org run** (`records/run`): jobs, the running user, limits, callouts, Platform Cache, trigger context and savepoints.

**Apex classes**:
What Apex code can call, in folders by subject: `database`, `schema`, `sobjects`, `messaging`, `json`, `http`, `visualforce`, `xml`, `encoding`, `cache`, `flows`, `metadata` and `system`.

**Apex values**:
The values of the language and their classes: `strings`, `dates`, `numbers`, `regex`, `collections`, `json` text and `pdf` files.

**Conformance case**:
A small anonymous Apex script whose outcome in a real scratch org is recorded and must be matched locally.
_Avoid_: fixture, golden test

**Recording**:
The outcome a scratch org produced for a conformance case: whether it compiled, the debug lines, and the uncaught exception. The answers in `packages/conformance/flow-answers/` are the recordings of the flow hunt, one for each question.
_Avoid_: snapshot, expected output

**Ask**:
Many small questions put to a scratch org in a few calls, each with its own answer and Napex's beside it. It writes no recording until its questions are kept as a case.
_Avoid_: probe, query

**Hunt**:
A search for every difference between Napex and an org in one rule: questions generated from a map of its inputs, answered by the org in one go and compared. What it finds is fixed by rule and proven on questions held out until then.
_Avoid_: fuzzing, sweep

**Docs index**:
Salesforce's guides converted to Markdown, with an index of every class, member and topic, built into the user cache by `napex docs build` and read by `napex docs` (docs/explanation/design/principles.md).
_Avoid_: knowledge base, semantic layer

**Yardstick**:
A real codebase whose test suite is used as an acceptance bar: a test method counts once it passes both locally and in an org.
_Avoid_: benchmark, sample test

**Gap**:
A language feature or library member the runtime cannot run yet. Running one stops with `not implemented: <feature>`.
_Avoid_: missing feature, TODO

**Left out**:
An automation the user named with `--leave-out`, so no save or event starts it. A test that would have started it is marked.
_Avoid_: skipped, disabled, ignored

**Setup problem**:
Something a test needs that its project lacks, such as a package that is not loaded. The project's owner can fix it, so it counts apart from a Gap.
_Avoid_: config error, missing data

**Shortcut**:
Code known to give a wrong or incomplete answer. A code fix settles it, not a recording.
_Avoid_: excuse, hack, workaround

**Filter logic**:
The text over numbered conditions that says how they combine, `1 AND (2 OR 3)`, as flows, duplicate and matching rules and workflow rules write it. One parser reads it; what a condition means belongs to the feature.
_Avoid_: boolean filter, custom logic

**Approximated limit**:
A limit whose use Napex works out from sizes measured in an org, near the org's number but not equal to it: the heap. The named exception to "Recording or Gap"; its flag says whether going over it throws, warns or is not counted.
_Avoid_: estimated limit, machine value, soft limit

**Machine value**:
A value that only the org's own hardware counts: CPU time. A local run reports `0` and does not approximate it; a recording pins only what the org promises about it (never negative, never above its limit, never decreasing).
_Avoid_: estimate, approximation, measured value

**Native class**:
An Apex class whose methods are written in TypeScript, such as `System` or `List`.
_Avoid_: builtin, system class

**User class**:
An Apex class whose source the runtime interprets.
_Avoid_: custom class

**Apex model**:
What every part shares: the shape of Apex values, objects and parsed queries, and the contract a native class is written against (`packages/apex/model`).
_Avoid_: plugin API

**Package signatures**:
A managed package's global API (classes, constructors, methods, properties, no bodies), read from the SymbolTable of an org where the package is installed and saved as `<Namespace>.signatures.json`.
_Avoid_: package metadata, interface file

**Package stub**:
The native classes built from package signatures. Every method returns null; every constructor does nothing (docs/explanation/design/project.md).
_Avoid_: mock, fake (a fake is what the user writes)

**Fake**:
Apex the user writes under a managed package's namespace to control what the package does. A fake class overrides the stub's members it declares; the rest stay stubbed.
_Avoid_: mock, stub

**Standard schema**:
The describe of every standard object and field Salesforce ships, for one API version and org variant, recorded from a scratch org and shipped with Napex. It holds no customer's metadata (docs/explanation/design/project.md).
_Avoid_: mirror, base schema, org schema

**Project schema**:
The schema a run sees: the standard schema with the project's source objects, fields, picklists, record types and custom metadata records on top. Source is what gets deployed, so a source definition always wins (docs/explanation/design/project.md).
_Avoid_: mirror, local org

**Source folder**:
A folder of metadata the project deploys. Several source folders mean what deploying them in order to one org means: different components add up, and of one component in two folders the later folder's version is the one the org has, active or not; profiles merge, as deploying them does (docs/explanation/design/project.md). A library's namespace is part of a component's identity, so a library's component never replaces the project's (docs/explanation/design/project.md).
_Avoid_: layer, overlay, source root

**Source tree**:
A source folder as its readers see it: walked once, `node_modules` and dot folders left out, links followed except back into a folder they are inside, its files asked for by metadata kind and read when asked (docs/explanation/design/project.md).
_Avoid_: walker, file list

**Org type names**:
The type names a run accepts besides its user classes: the platform's Apex types and the project schema's SObjects. A written type name none of these answer to is "Invalid type", even when the org has a class of that name that is not in source (docs/explanation/design/language.md, docs/explanation/design/project.md).
_Avoid_: type universe, known types

**SObject value**:
A record in memory, such as `new Account(Name = 'x')`. It is an object of its SObject type that carries the object's describe from the project schema and the fields that were set, in the order first set. All SObject values share the native class `SObject` (docs/explanation/design/language.md).
_Avoid_: record (until it is inserted), row

**Missing metadata**:
What the project's source references that neither source nor the standard schema has: an object, field, class, label, custom permission, flow or picklist value. `napex check` reports it; fetching it from an org puts it into source (docs/explanation/design/project.md).
_Avoid_: missing dependency, unresolved reference

**Project run**:
A project and its seed data assembled into what every runtime of it takes; a runtime is made from it for one test class or script, with what that root names loaded and the rest loaded when it is first needed (docs/explanation/design/project.md).
_Avoid_: session (the CLI's run of several classes), environment

**Synthetic org**:
The made-up org a unit test runs on: the objects and answers the test states, and nothing else (docs/explanation/design/project.md).
_Avoid_: mock org, fake org

**Held set**:
A permission set a user has: the profile's own, an assigned one, or a member of an assigned permission set group, less what the group's muting sets take away (docs/explanation/design/access.md).
_Avoid_: effective permissions, assigned set

**Access view**:
The one answer to what the running user may do: held sets, object and field permissions, custom permissions and record visibility, as the rows are at that operation (docs/explanation/design/access.md).
_Avoid_: access check, permission service

**Org run**:
Everything an org holds during one run: its records, limits, jobs, running user, access mode and the rest, one field a kind, each with what an undo takes back of it and what the next transaction keeps (`OrgRun`).
_Avoid_: run state, org context

**Org store**:
The records a run has saved with DML, by Id: their saved fields, and whether they are deleted. Each run starts with an empty one, or a test method with a copy of what @TestSetup saved; savepoints are copies of it (docs/explanation/design/data.md, docs/explanation/design/tests.md). SOQL reads it. Seed data is a layer shared by every run built from it, and a snapshot copies only what the run changed (docs/explanation/design/data.md).
_Avoid_: database, fake org

**Cache partition**:
A named slice of Platform Cache, with an org part and a session part. A partition exists only when the project's source defines it, and each part works only when the source allocates it capacity. Every run starts with every partition empty; a test method sees what its class's `@TestSetup` put and nothing another run put (cases tests/Tst_Cache).
_Avoid_: cache, platform cache store

**Test run**:
Running a test class's test methods (`@IsTest` or `testMethod`), each in an interpreter of its own, after the class's `@TestSetup` (docs/explanation/design/tests.md). One method's outcome is Pass or Fail, with the org's message and stack trace.
_Avoid_: test suite, test execution

**Covering test**:
A test class whose own source names a class, or the object of a trigger. It is not every test the change can break: a test that only reaches the class through another is not one. It says nothing about lines executed, which is Salesforce's code coverage (docs/explanation/design/tests.md).
_Avoid_: affected test, related test, coverage

**Code coverage**:
How many of the lines that count a test run ran, in classes and triggers that are not tests. Which lines count is what the org counts, taken from recordings (docs/explanation/design/coverage.md). It is not Napex's own coverage of Apex, which [Compatibility](../reference/compatibility.md) measures.
_Avoid_: test coverage, covering (that is about naming a class)

**Line that counts**:
A source line the org includes in code coverage, covered or not. A comment, a brace or a signature line may not count (docs/explanation/design/coverage.md).
_Avoid_: executable line, statement

**Carried state**:
Run state a native class copies from `@TestSetup` into each test method, by passing `carry` to `runState`: the org run, for one, which carries its records, its Platform Cache and whether DML is pending for a callout (docs/explanation/design/tests.md).
_Avoid_: shared state, setup snapshot

**Seed data**:
The org's existing records as the user exports them: a folder of `<SObject>.csv` files, added to the default org's setup records Napex ships. Setup objects are seen by every test; other objects only by anonymous Apex, component previews and `SeeAllData=true` tests (docs/explanation/design/data.md, docs/explanation/design/project.md, docs/explanation/design/preview.md).
_Avoid_: fixtures, test data, org data dump

**Component preview**:
A Lightning web component running live in a browser as it would in the org, its Apex and record calls answered by Napex over the seed data. It is for seeing and using the component; it does not replace Jest tests (docs/explanation/design/preview.md).
_Avoid_: LWC bridge, Jest bridge, storybook

**Mocked call**:
A component's call in a preview that is given a stated answer (a result, an error, or none yet) instead of running its Apex. Every other call is real.
_Avoid_: fake (Apex the user writes for a managed package), stub

**Preview state**:
A named set of mocked calls for one component, such as `empty`, `error` or `loading`.
_Avoid_: scenario, story, fixture

**Chosen overload**:
The declaration the type checker settled a call of a user method or constructor on. The interpreter runs it, or the override of its signature; a call without one is undecided and chosen from the run-time values (docs/explanation/design/language.md).
_Avoid_: resolved method, binding

**Test case**:
A conformance case that is a test class (a `.cls` file outside a `classes/` folder), recorded by running it in the scratch org as a test (docs/explanation/design/tests.md).
_Avoid_: test fixture

**Async job**:
A `@future` call, Queueable or batch queued in a run. In a test it runs at `Test.stopTest`, or when the method ends, on a call stack of its own; in anonymous Apex it never runs; in a component preview it runs shortly after the call that queued it (docs/explanation/design/preview.md). A scheduled job is not one: it never runs in a test or a preview (docs/explanation/design/tests.md).
_Avoid_: background job, deferred call

**Job copy**:
The copy of a job and its arguments made when it is queued, as the org serializes them: later changes to the original do not reach the job (docs/explanation/design/tests.md).
_Avoid_: snapshot, clone

**Transaction**:
One call, script or job run in an org, with statics and limits of its own. What it changed is kept only if it succeeds.
_Avoid_: session, request

**Trigger event**:
One run of an object's triggers for one DML step: `before insert`, `after update`, ... Its records are the **trigger records**: copies of the rows being saved, made for the event, so the caller's records do not see changes made to them. After triggers and `Trigger.old` get read-only ones (docs/explanation/design/saves.md).
_Avoid_: trigger context (that is what its triggers read), trigger call

**Trigger context**:
What `Trigger.new` and the rest return during a trigger event. Saving makes one per event, and the event's triggers share it.
_Avoid_: trigger event (that is the run of the triggers), trigger state

**Save attempt**:
One pass of a DML operation through before triggers, checks, save and after triggers. When a row fails and the operation is not all or none, the org undoes the attempt and makes another with the rows that did not fail, so triggers run again (docs/explanation/design/saves.md).
_Avoid_: retry (say which attempt), transaction

**Undo point**:
What a run can be put back to when a DML is refused or a savepoint is rolled back.
_Avoid_: savepoint (the Apex object), mark (a version of the records only), transaction

**Order of execution**:
The fixed sequence of steps a record save goes through in the org, from system validation through triggers, validation rules, workflow rules and flows, to commit and post-commit work. Napex runs the same sequence locally (docs/explanation/design/saves.md), with some phases not built yet ([coverage](../reference/compatibility.md#not-built)).
_Avoid_: save pipeline, DML lifecycle

**Save check**:
A test the org makes of a record during a save attempt: of the values given (an email address, a text's length) before its before triggers, and of the record (a validation rule, a required field, a unique field or a duplicate rule) after them. A failed check gives the row an error and the record is not saved (docs/explanation/design/saves.md).
_Avoid_: validation (that is one of the four), constraint

**Parent save**:
The save the org gives a parent record when a child's change moves one of its roll-ups. It runs the parent's triggers and save checks, and a failure there fails the child's DML (docs/explanation/design/saves.md).
_Avoid_: roll-up update, cascade save

**Phase**:
One named point in the order of execution, such as system validation, before triggers, save checks, the write or after triggers. A phase runs what the saved object has at that point; a save plan says which phases run.
_Avoid_: step, stage, hook, handler source

**Platform layer**:
Napex's model of what Salesforce's own application layer does when a record is saved, object by object, under the org's settings: filling fields, refusing a row, and creating or changing other records (a ContentVersion insert creates its ContentDocument; a person account gets its person contact). It is the save plans of the objects that differ from the standard plan, one file per object family in `org/src/saving/objects` (docs/explanation/design/saves.md).
_Avoid_: system trigger, object behaviour, platform hook, engine

**Save plan**:
The phases a save of one object and verb runs, in order. The standard plan is every phase in the documented order; an object the platform treats differently has the standard plan with its differences (a phase added, left out, or only some phases). A record the platform creates is saved by a plan of its own: firing triggers does not mean the full standard plan.
_Avoid_: pipeline, override, save path

**Org variant**:
A conformance scratch org built with given org settings (`default`, `person-accounts`, `multi-account-contacts`). Each recording names the variant it was made in, and each variant that changes the describe has a standard schema of its own.
_Avoid_: profile (a Salesforce object), org shape (a Salesforce feature)

**Pool**:
The default-variant conformance orgs a recording run picks from when it names none, listed in `packages/conformance/org/pool.json`. An org joins after it gives the checked-in recordings of a sample of every area.
_Avoid_: farm, org group

**Plan probe**:
A conformance case that pins a save plan: which phases run for a record of an object the platform treats differently, or one it creates. It records trigger traces, a validation rule, a duplicate rule and a flow on its object, its audit fields and the DML count.
_Avoid_: step probe, trigger test, behaviour case

**Org setting**:
A switch in an org that changes what the platform layer does: an enabled feature (Person Accounts, product schedules) or a setting (Enhanced Email, contacts related to multiple accounts). Set by the project's flags, defaulting to the `default` org variant's values; a one-way feature's flag also selects its variant's standard schema. A value no recording covers is a Gap.
_Avoid_: feature flag, org config, preference

**System field**:
A field the platform fills on every object alike, from the describe alone: audit fields, owner, checkbox and picklist defaults. Values the platform gives on one object only (`EmailMessage.Status`) belong to the platform layer.
_Avoid_: org-filled field, default field

**Event bus**:
Where a published platform event goes instead of the org store. Publishing is an insert on the event's object; the bus holds the event and delivers it to the event's after insert triggers later, in a test at `Test.stopTest` or `deliver()`.
_Avoid_: event queue, publisher

**Compiled form**:
What an engine makes of a definition (an Apex method, a flow) the first time it runs: the same logic with everything that cannot change between executions already decided. Every run of a session shares it, and it holds nothing of any run (docs/explanation/design/language.md).
_Avoid_: transpiled code, bytecode, generated code

**Flow runner**:
The engine that runs the org's flows locally: record-triggered flows during a save, and autolaunched flows started from Apex, a subflow or a flow action. Screen flows are never run.
_Avoid_: flow interpreter (Interpreter is the Apex engine), flow engine

**Flow interview**:
One execution of one flow, with its own variable values, from start to finish. Apex holds one as a `Flow.Interview`.
_Avoid_: flow run, flow instance, flow execution

**Flow resource**:
Anything in a flow that a name can stand for: a variable, constant, formula, text template, decision outcome, loop item, what an element stored, or a global such as `$Record`.
_Avoid_: flow name, merge field

**Flow reference**:
The written name of a flow resource with the path that follows it, `Get_Row.Owner.Name`.
_Avoid_: path, dotted name

**Query engine**:
The function that runs inline SOQL against the org store; the runtime evaluates bind variables and hands it a `Query` (docs/explanation/design/data.md).
_Avoid_: SOQL driver, database

**Raised exception**:
An exception thrown by native code (the platform), as opposed to one constructed by Apex code. It prints as `System.NullPointerException: msg` and gets its Apex object only when a catch clause needs it.
_Avoid_: system exception (a hand-built `new ListException()` is a system exception too, but not raised)

**Static type**:
The type an expression has at compile time, as opposed to the runtime type of its value. It decides some runtime behaviour: `(Integer) x` narrows a Long held in a Long variable but throws on one held in an Object. The type checker computes it; where the checker cannot tell, it is *unknown*, which never causes a compile error (docs/explanation/design/language.md).
_Avoid_: declared type (only variables have one)

**Compile problem**:
The compile error an org reports for a script or class, with its exact message. The type checker reports one only when it is certain.
_Avoid_: type error, diagnostic
