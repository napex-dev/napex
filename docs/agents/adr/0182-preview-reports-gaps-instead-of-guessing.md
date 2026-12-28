# What the preview cannot answer is shown as a Gap

## Context

Some adapters, permissions and modules have no local answer.

## Decision

They raise a Gap that stays on the page, even when the component swallows the error. Only a mock can answer an adapter the preview does not implement.

## Consequences

Lists of what the browser answers itself must match the client code, or an adapter is reported as a Gap wrongly or not at all.

## In the code

- `packages/lightning/preview/src/states/answers.ts`, `Outcome`: `never` is a mock that does not answer; `unmocked` says an adapter has no mock, so it is a Gap.
- `packages/lightning/preview/src/states/answers.ts`, `mockedOutcome`: What the mock answers, or undefined when it only delays the real answer. A wire and a caller get an error as the org shapes it.
- `packages/lightning/preview/src/client/apex.js`, `call`: A stop is the developer's own doing, so it covers nothing.
- `packages/lightning/preview/src/client/apex.js`, `mockable`: An adapter or function of `lightning/` that only a mock answers: without one it is a Gap and an error.
- `packages/lightning/preview/src/client/runtime.js`, `showGap`: A Gap stays on the page until the component starts again, whatever the component does with the error.
- `packages/lightning/preview/src/modules/facts.ts`, `Facts.hasCustomPermission`: Whether the project has the custom permission; who holds it is the org's to say.
- `packages/lightning/preview/src/modules/graph.ts`, `Loads.bundles`: The component itself and every `c/` bundle it reaches, those the project lacks too.
- `packages/lightning/preview/src/modules/graph.ts`, `Loads.imports`: `lightning/module.export`, or `lightning/module` for a default import: the names a Gap goes by.
- `packages/lightning/preview/src/modules/graph.ts`, `builtInCalls`: The adapters that the preview's own `lightning-*` components call for these bundles: a state can mock them, though the project's code imports none of them. Those of the published base components are not looked for, as none calls one.
- `packages/lightning/preview/src/session/source.ts`, `IN_THE_BROWSER`: The functions of `lightning/ui*Api` and GraphQL that never ask the server, so there is nothing to mock (client/adapters.js).
- `packages/lightning/preview/src/session/source.ts`, `previewSource.imported.adapters`: What `adapters.js` answers itself, and what something provides, is no Gap.
- `packages/lightning/preview/src/session/prepare.ts`, `compileCheck.unmocked`: A class whose every imported method is mocked need not exist yet.
- `packages/lightning/preview/src/session/calls.ts`, `pageCalls.call`: An adapter nothing mocks is the page's Gap to report.
- `packages/lightning/preview/test/fixture/force-app/main/default/lwc/gapDemo/gapDemo.js`, `GapDemo.wired`: Swallowed on purpose: the Gap still has to show.
