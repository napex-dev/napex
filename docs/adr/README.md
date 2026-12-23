# Architecture decision records

Each record explains one decision: the context, the options considered and the consequences. Records are numbered in the order they were made and are never rewritten. A later record replaces an earlier one. The exception: private details and other companies' products may be removed from a record, with its title and the text around them reworded to match, and records from before the product was called Napex carry the new name (docs/adr/0058).

A number such as `#123` or `issue 123` in a record, in the code or in a conformance case written before this repository was public refers to an issue or pull request of the private repository where Napex was first developed. Those are not published, and this repository's own numbering is separate.

| # | Decision |
| --- | --- |
| [0001](0001-scratch-orgs-are-the-oracle.md) | Scratch orgs are the oracle |
| [0002](0002-libraries-from-source-packages-as-fakes.md) | Libraries with source run as Apex; Nebula Logger is a fake |
| [0003](0003-private-org-code-stays-out-of-the-repo.md) | A private org's code never enters the repository |
| [0004](0004-object-values-and-collections-as-plugins.md) | One reference value kind; collections are native classes in a plugin |
| [0005](0005-exceptions-are-objects-carried-by-one-ts-error.md) | Exceptions are objects, carried by one TypeScript error |
| [0006](0006-the-type-checker-reports-only-what-it-is-sure-of.md) | The type checker reports only what it is sure of |
| [0007](0007-managed-packages-run-as-stubs-users-write-fakes.md) | Managed packages run as stubs from their signatures; users write fakes in Apex |
| [0008](0008-the-mirror-is-trimmed-describe-json-one-file-per-object.md) | The mirror is trimmed describe JSON, one file per object, next to napex.json |
| [0009](0009-invalid-type-from-the-orgs-type-names.md) | "Invalid type" comes from the org's type names, the project's objects and the scratch org's mirror |
| [0010](0010-sobject-values-are-objects-with-a-describe.md) | SObject values are objects that carry their describe; field errors are certain only for a mirror that sees every field |
| [0011](0011-dml-runs-against-an-in-memory-org-per-run.md) | DML runs against an in-memory org, one per run; Ids are Strings |
| [0012](0012-soql-runs-against-the-org-store.md) | Inline SOQL runs against the org store, in a query engine plugin |
| [0013](0013-each-test-method-is-a-run-of-its-own.md) | Each test method is a run of its own, seeded from @TestSetup |
| [0014](0014-seed-data-from-csv-files.md) | The org's existing data comes from the user's CSV files |
| [0015](0015-async-jobs-run-at-stoptest-in-the-same-run.md) | Async jobs run at Test.stopTest, in the same run, on a stack of their own |
| [0016](0016-triggers-run-inside-dml-on-copies-of-the-rows.md) | Triggers run inside DML, on copies of the rows, each on a stack of its own |
| [0017](0017-json-follows-the-orgs-jackson-output.md) | JSON follows the org's Jackson output, orders included |
| [0018](0018-lazy-parse-and-a-parse-cache.md) | A project parses a class when it is used, and keeps parsed files on disk |
| [0019](0019-setup-object-records-come-from-the-mirror.md) | Setup object records come from the mirror |
| [0020](0020-org-wide-email-from-a-one-off-sandbox-send.md) | Sending from an org-wide email address comes from a one-off sandbox send |
| [0021](0021-formulas-run-on-a-vendored-sf-formula-parser.md) | Formulas run on a vendored copy of sf-formula-parser |
| [0022](0022-platform-behaviour-is-modelled-and-recorded-never-stubbed.md) | Platform behaviour is modelled and checked against a real org, never stubbed |
| [0023](0023-a-definition-is-compiled-once-into-closures-run-state-stays-in-the-frame.md) | A definition is compiled once into closures; run state stays in the frame |
| [0024](0024-save-checks-run-in-the-orgs-recorded-order-from-definitions-in-the-mirror.md) | Save checks run in the org's recorded order |
| [0025](0025-what-runs-is-what-is-in-the-source-folders.md) | What runs is what is in the source folders |
| [0026](0026-the-org-store-has-two-layers-a-shared-seed-and-the-runs-changes.md) | The org store has two layers: a shared seed and the run's changes |
| [0027](0027-platform-behaviour-is-a-save-plan-per-object-the-standard-plan-and-its-differences.md) | Platform behaviour is a save plan per object: the standard plan and its differences |
| [0028](0028-the-order-of-execution-is-one-module-callers-pass-the-verb-phases-are-named-functions.md) | The order of execution is one module: callers pass the verb, phases are named functions, there is one path |
| [0029](0029-source-first-the-standard-schema-plus-source-no-org-mirror.md) | Source-first: the standard schema plus the project's source, no org mirror |
| [0030](0030-flows-without-a-trigger-order-run-by-api-name.md) | Flows without a trigger order run by API name |
| [0031](0031-machine-values-report-zero.md) | Machine values report 0 |
| [0032](0032-agents-decide-open-behaviour-questions.md) | Agents decide open behaviour questions |
| [0033](0033-the-users-sites-and-grants-every-org-has-come-from-source-and-built-in-rows.md) | The users, sites and grants every org has come from source and built-in rows |
| [0034](0034-object-and-field-permissions-are-checked-in-user-mode.md) | Object and field permissions are checked in user mode |
| [0035](0035-record-visibility-follows-sharing-for-users-who-are-not-administrators.md) | Record visibility follows sharing for users who are not administrators |
| [0036](0036-an-administrator-in-user-mode-needs-field-permissions-for-custom-fields.md) | An administrator in user mode needs field permissions for custom fields |
| [0037](0037-a-namespaced-source-lives-in-its-namespace-and-its-code-sees-its-own-first.md) | A namespaced source lives in its namespace, and its code sees its own members first |
| [0038](0038-minimum-access-activity-fields-and-partial-saves-of-an-unreadable-object.md) | A Minimum Access user's Task picklists need a permission; a partial save of an unreadable object is a row error |
| [0039](0039-the-gap-census-is-a-report-not-a-verdict.md) | The gap census is a report, not a verdict |
| [0040](0040-workflow-rules-run-after-the-after-triggers-and-a-field-update-fires-the-update-triggers-once-more.md) | Workflow rules run after the after triggers, and a field update fires the update triggers once more |
| [0041](0041-source-folders-layer-as-deploying-them-in-order-would.md) | Source folders layer as deploying them in order would |
| [0042](0042-the-schema-shapes-are-declared-once-in-the-plugin-api.md) | The schema shapes are declared once, in the plugin API |
| [0043](0043-one-access-view.md) | One view of the running user's access |
| [0044](0044-one-reader-walks-the-source-tree.md) | One reader walks a source folder, and readers ask it by metadata kind |
| [0045](0045-a-project-run-is-assembled-in-one-module-tests-build-a-synthetic-org.md) | A project's run is assembled in one module; tests build a synthetic org |
| [0046](0046-a-user-methods-overload-is-chosen-once-by-the-checker.md) | A user method's overload is chosen once, by the checker |
| [0047](0047-the-recorder-calls-the-org-directly-and-deploys-only-what-differs.md) | The recorder calls the org directly and deploys only what differs |
| [0048](0048-the-documentation-is-read-before-the-org-is-asked.md) | The documentation is read before the org is asked |
| [0049](0049-missing-native-members-are-found-by-the-checker-and-reported-by-gaps.md) | Missing native members are found by the checker and reported by `gaps` |
| [0050](0050-covering-runs-the-tests-that-name-a-class-and-there-is-no-watch-mode.md) | `test --covering` runs the tests that name a class, and there is no watch mode |
| [0051](0051-a-component-is-previewed-live-over-the-seed-data-with-each-call-real-or-mocked.md) | A component is previewed live over the seed data, with each call real or mocked |
| [0052](0052-a-method-name-apex-does-not-have-is-a-compile-error-on-list-set-map-and-string.md) | A method name Apex does not have is a compile error on List, Set, Map and String |
| [0053](0053-apex-is-compiled-to-closures-that-every-run-of-a-worker-shares.md) | Apex is compiled to closures that every run of a worker shares |
| [0054](0054-a-test-that-waits-by-reading-the-clock-moves-the-clock.md) | A test that waits by reading the clock moves the clock |
| [0055](0055-a-mark-of-the-org-store-is-a-version-and-a-rollback-undoes-steps.md) | A mark of the org store is a version, and a rollback undoes steps |
| [0056](0056-code-coverage-counts-the-lines-the-org-counts.md) | Code coverage counts the lines the org counts |
| [0057](0057-one-bundled-package-a-public-repo-without-history-and-gaps-fail-a-run.md) | One bundled package, a public repo without the old history, and Gaps fail a run unless allowed |
| [0058](0058-the-product-is-called-napex.md) | The product is called Napex, and the old name is not read |
| [0059](0059-the-previews-interface-is-shadcn-and-built.md) | The preview's interface is React with shadcn components, and it is built |
| [0060](0060-the-npm-package-is-napex-cli.md) | The npm package is `@napex/cli` |

## Writing a new record

Copy the shape of a recent record: a title that states the decision, a few paragraphs on what was decided and why, then **Considered options** and **Consequences**. Number it after the last one, and link it from the code it governs (`docs/adr/00NN`).
