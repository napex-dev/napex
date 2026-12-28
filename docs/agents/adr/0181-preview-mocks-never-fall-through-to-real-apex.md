# A state that cannot be read never runs the real Apex in a mock's place

## Context

A page's URL names a state and unsaved mocks that decide which calls are faked. Real Apex can change data.

## Decision

When the state or draft cannot be read, the call is refused and nothing is drafted or saved over it. Apex names are matched in any case, and an empty or null value in a change is different from an absent one.

## Consequences

Loosening these checks would run Apex the developer believes is mocked, or drop mocks when saving.

## In the code

- `packages/lightning/preview/src/states/scenario.ts`, `Scenario.props`: The state's props, as JSON values; the URL's `p.` parameters are the frame's to read.
- `packages/lightning/preview/src/states/scenario.ts`, `Scenario.draftGone`: The URL names unsaved mocks that are not there: which calls they mocked is not known, so none may run.
- `packages/lightning/preview/src/states/scenario.ts`, `Changes`: Unsaved mock changes over a state: null takes the state's mock away, so the real Apex answers.
- `packages/lightning/preview/src/states/scenario.ts`, `writeDraft`: Keeps unsaved changes under a name made of them, so a URL that names it says all of the state.
- `packages/lightning/preview/src/states/scenario.ts`, `changed`: A state's mocks with the changes over them. Apex names ignore case.
- `packages/lightning/preview/src/states/scenario.ts`, `scenarioOf.user`: Present but empty is none, over a state that sets one; absent is the state's.
- `packages/lightning/preview/src/states/scenario.ts`, `mockFor`: The mock of a method or adapter, its name in any case.
- `packages/lightning/preview/src/session/calls.ts`, `pageCalls.answerTo`: A state or unsaved mocks that cannot be read must not run the real Apex in their place.
- `packages/lightning/preview/src/server/stateapi.ts`, `scenarioView`: The record's object is what a record page would pass with its Id.
- `packages/lightning/preview/src/server/stateapi.ts`, `changeDraft`: Sets or clears the unsaved mock of methods over the URL's state: undefined-like `'state'` goes back to what the state says, null lets the real Apex answer. Gives the name of the draft that is left, if any is.
- `packages/lightning/preview/src/server/stateapi.ts`, `changeDraft.scenario`: A new draft over gone ones would hold these changes alone, and what else was mocked would run real Apex.
- `packages/lightning/preview/src/server/stateapi.ts`, `saveState`: What the page shows is not all of the state then, and writing it would drop the rest.
- `packages/lightning/preview/src/states/states.test.ts`: An earlier test's job timer may fire meanwhile; it is no call of these pages.
- `packages/lightning/preview/ui/lib/types.ts`, `Changes`: Changes of the URL: an empty value is removed, so the state's holds; null is kept empty: none, whatever the state says.
- `packages/lightning/preview/ui/mocks/mocks-tab.tsx`, `MocksTab.mock`: A mock is found by its name in any case, as the server matches it.
- `packages/lightning/preview/ui/user/user-tab.tsx`, `UserTab`: Only another user of the page changes the fields, so a selection half made is not thrown away by another change.
- `packages/lightning/preview/ui/user/user-tab.tsx`, `UserTab`: The project user is chosen, not merely left unsaid: a state's user would hold otherwise.
