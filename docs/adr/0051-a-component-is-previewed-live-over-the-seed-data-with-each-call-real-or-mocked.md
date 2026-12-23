# A component is previewed live over the seed data, with each call real or mocked

Agents write Jest tests for Lightning web components without trouble. What they cannot do is see the component, or see it work with the Apex behind it: that takes a deploy and an org with the right records. The first plan was an "LWC bridge" that answers a component's calls, without saying where the component runs.

It runs in a browser. `napex preview` serves the project's components as they would run in the org, with their Apex and record calls answered by Napex over the seed data, and reloads them on save.

**Seeing and trying**

- **One preview serves every component.** The start page lists and searches them, and each has its own URL. `napex preview <component>` with flags prints the URL of that component in that state.
- **The URL is the state.** The side panel sets the record, the `@api` properties, the user, the width, the host (page or quick action modal), the design (SLDS 1 or 2) and the preview state. Flags prefill it, and the URL carries it, so an agent and a person look at the same thing.
- **A log explains the picture.** Every call with its arguments, result or error and debug lines, and console errors, toasts and Gaps: in the side panel, in the terminal, and structured with `--json`.
- **Saving a file shows the change.** HTML and CSS edits keep the component's state. A JavaScript edit restarts the component with the same properties. An Apex edit leaves it in place and fetches its wires again. A compile error is shown over the page and in the terminal, and the preview goes on.
- **Data lives as long as the preview.** What clicks change survives reloads and edits. Reset returns to the seed data. The CSV files are never written.

**Real or mocked**

- **Apex runs for real by default**, with its SOQL, DML, triggers and flows. Any method can be mocked instead: a result, an error, or no answer (loading).
- **Preview states are named sets of mocks** (`empty`, `error`, `loading`), kept in a file of the project outside the deployed source. The panel can edit a response and try it, and can save a real response as a mock. A method that does not exist yet can be mocked, so the component can be built first.
- **A mock is always visible as one**: inside the panel by a chip in the bar and a mark on the call's row, in "Open frame only" and all states by a mark on the page, and in the log.

**As the org does it**

- What crosses the boundary (arguments, JSON, the error object) matches the org and is pinned by recordings. Client behaviour (caching, when wires fire again) follows the org where it can be recorded or is documented.
- Calls run as the user of the project flags, or the one picked in the panel. Missing class, object or field access fails as in the org.
- Async jobs run shortly after the call that queued them. Scheduled jobs do not run.
- A callout is never sent. It fails and says so, unless the Apex method is mocked or an `HttpCalloutMock` class of the project is named to answer it.
- Toasts and modals are shown. Navigation to another component of the project opens it; any other is announced and logged, and the page stays.
- A Gap is shown as a Gap on the page and in the log, even when the component catches the error.
- Salesforce's published base components are used as they are, from the `lightning-base-components` package. It lacks the record forms, `output-field` and `messages`: those come from Salesforce's archived [base-components-recipes](https://github.com/salesforce/base-components-recipes) (MIT, last changed in 2023), so they may differ from today's org. `input-field` and `record-picker` are in neither, and Napex builds them on the published combobox and input components, from the documentation. Copies of Salesforce's `input-field` exist in public repositories without a licence from Salesforce: they are not used, nor read to write ours. Any other missing one is a visible "not available" box and a Gap.

It is built in this order, each step usable alone: one component with real Apex, seed data, the log and hot reload; mocks, preview states and the user picker; record adapters and record forms; related lists and GraphQL. An adapter not built yet is a Gap that can be mocked.

## Considered options

- **Real Apex inside Jest tests.** Rejected: Jest tests are not the problem, and they show nothing.
- **A screenshot command, or click and type commands.** Rejected: agents have browser tools that do this.
- **Whole Lightning record pages from FlexiPages.** Not now: they need standard components nobody publishes.
- **Sending callouts for real.** Rejected: a click in a preview must not reach a live system.
- **Experience Cloud sites and flow screens.** Later: sites bring themes of their own.

## Consequences

- ADR 0050 rejected a watch mode for tests, and that stands. The preview brings its own file watching, because its output is a page that is looked at, not a verdict that belongs to one edit.
- The preview keeps one org alive across many calls and code changes, where every other run starts fresh. Each call is still a transaction of its own, with its own limits and statics.
- The preview serves this machine only: it runs the project's code and shows its seed data.
- The JSON of arguments and results and the body of an error are not recorded yet (`stdlib/src/aura-values.ts`, `aura-errors.ts`), and neither is DML in a cacheable method. A shape with no known answer is a Gap.
- An argument of a class with a constructor or field initializers runs both before its members are set (a warning says this is not recorded); a class without a no-argument constructor is a Gap.
- Not recorded, and said in a warning: `Request.getQuiddity()` answers `AURA` for a call from a component (in a batch job it is a Gap), and an overloaded `@AuraEnabled` method, which packages ship, is chosen by the argument names when exactly one overload has them.
- The `DomainCreator` hostnames follow the production form the Apex Reference Guide shows, from the org domain the run holds. Not recorded.
- Setup records keep their Ids across reloads of one live org, by what names each record (`project/src/live-setup-ids.ts`): a test run's are numbered in source order.
- A chosen user is an existing one by username, or a profile with permission sets, groups and a role. The made-up user is a real User row, with the same Id while the choice stays the same, saved by each transaction that runs as them (`project/src/live-user.ts`). The data stays when the user changes, and a queued job runs as the user who queued it. A choice the project no longer holds refuses the calls until it is back or another is chosen.
- Class access (`stdlib/src/class-access.ts`, part of the access view of ADR 0043) is checked on the class a component calls, not on those it calls in turn. System Administrator and Author Apex reach every class; else a held profile or permission set must list it in `classAccesses`. A profile the source does not hold leaves access unknown: the call runs with a warning. The refusal's error is not recorded, and neither is what the org answers for a partly retrieved profile: a class the profile in source leaves out is refused.
- A mock class named for callouts is made at a transaction's first callout, so its statics live as long as the transaction. As in a test, DML or a savepoint blocks a later callout; a queued job does not. The Apex Developer Guide says it does, which is not recorded.
- Not built: finalizers (a Gap) and the delivery of platform events (a warning).
