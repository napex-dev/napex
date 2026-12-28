# The recorder runs only in a scratch org that it has verified and leaves it as the next case needs it

## Context

Recording runs Apex, deploys metadata and commits records in a real org. Several agents share the scratch orgs.

## Decision

Only openScratchOrg gives a ScratchOrg. The recorder asks the org what it holds and how it is set before it deploys or runs, and removes committed records afterwards. One-way settings belong to variants and are never switched.

## Consequences

Recording cannot run in production or a sandbox. A shortcut that trusts a local note of the last deploy, or skips the clean-up, records wrong outcomes.

## In the code

- `packages/conformance/src/scratch-orgs/deploy.ts`, `deployPackage`: Deploys a package and waits for it. A deploy that fails changes nothing in the org.
- `packages/conformance/src/scratch-orgs/deploy.ts`, `holds`: Whether the org holds exactly these sources, compiled. It asks the org, not a note of the last deploy: agents share the scratch orgs, and another one may have deployed since. The org drops whitespace at the end of a body.
- `packages/conformance/src/record/record.ts`, `decodeLog`: The org's debug log writes `|` in a message as `&#124;`, which would end a log field. No other entity is decoded: a message with `&lt;` is the program's own (case strings/001 prints escapeHtml4).
- `packages/conformance/src/record/record.ts`, `parseDebugLog`: A log ends with a newline; drop it so it is not added to the last message.
- `packages/conformance/src/record/record.ts`, `recordTestCase`: deploying compiled the class
- `packages/conformance/src/record/record.ts`, `recordCase`: A script that does not throw commits its records; the next case must start with none (docs/explanation/design/data.md).
- `packages/conformance/src/scratch-orgs/scratch-org.ts`, `ScratchOrg`: A connection to an org that is a scratch org. Only openScratchOrg gives one, so nothing that needs it can run in another org.
- `packages/conformance/src/scratch-orgs/scratch-org.ts`, `openScratchOrg`: Connects to an org and refuses anything but a scratch org. Conformance scripts must never run in production or a sandbox. A scratch org has IsSandbox = true and a trial expiration date; sandboxes have no expiration date, production is not a sandbox.
- `packages/conformance/src/scratch-orgs/scratch-org.ts`, `runAnonymousIn`: Runs anonymous Apex with the log level `sf apex run` asks for: the recordings hold the debug log of that level.
- `packages/conformance/src/scratch-orgs/variants.ts`, `ONE_WAY`: One-way settings: no switch deploys them, a variant of its own has them (spec 73, story 38). Contacts to Multiple Accounts is one too: enabled through the Metadata API (a Settings deploy, a scratch-def) it leaves the org without AccountContactRelation, so it is enabled once by hand in Setup (Account Settings) in the org of the `multi-account-contacts` variant.
- `packages/conformance/src/scratch-orgs/variants.ts`, `prepareOrg`: Makes the connected org fit the case, or refuses. The settings the case does not switch must match its variant's before anything is deployed; then the switches are deployed, and the org is read again to confirm the case's own.
- `packages/conformance/src/scratch-orgs/org-build.ts`, `buildConformanceOrg`: An attempt that died is resumed, never repeated: it asks `sf` for the alias and the Dev Hub for a creation with its description before it creates. ScratchOrgInfo refuses a filter on Description, so the rows are filtered here. The org is created as `Company`, US, `en_US`, because a Dev Hub of another country otherwise gives the org its own language and locale.
- `packages/conformance/src/scratch-orgs/org-build.ts`, `groupedByElement`: The Metadata API refuses a permission set whose elements of one name are apart, and branches append to the end.
- `packages/conformance/src/local/case-runtime.ts`, `userFor`: The recordings come from an org whose running user is `en_US` in Los Angeles, apart from the few an earlier org made as `da_DK` in Paris, which is how `conformance check` runs every script. Those say `// user: da_DK` in a last line, so that no recorded line number moves.
- `packages/conformance/src/record/reference-org.ts`, `referenceTerms`: An org assigns custom key prefixes in the order it creates the objects and gives itself a My Domain, so another org of the pool records other text for the same behaviour. Both are written as `org-data/` has them. A test class that asserts a prefix fails inside such an org, where no rewrite reaches, and is refused there.
- `packages/conformance/src/suite-classes.ts`, `suiteClasses`: The classes of cases/qualified are named `JSON` and `Type`. While an org holds them, every other class and script that says `JSON.deserialize` compiles against them, so a new org refuses the classes of cases/tests. A suite with a `shadows-platform` file beside its classes is deployed before its cases and removed after them.
- `packages/conformance/src/scratch-orgs/variants.ts`, `unswitchOrg`: A switch is deployed to the org and stays. Another run takes the same org of the pool next, so the recorder gives the setting its variant's value again.
- `packages/conformance/src/record/record.ts`, `recordCase`: An org past its daily limit of apex log headers answers an anonymous run with success and, for a log, the sentence that says so. Recorded as it is, the case would have no debug line.
- `packages/conformance/src/record/recording-user.ts`, `recordingUser`: The org's user is set before the first case whether or not it is at rest: an interrupted run leaves it in the locale and time zone of its last case.
- `packages/conformance/src/record/probe-record.ts`, `recordProbe`: An alias is what the machine says it is, so the probe opens the org as a scratch org too, and leaves the user at rest rather than as it found it.
