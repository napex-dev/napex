# The interface does not overwrite input the developer is still editing

## Context

Answers from the server arrive after the developer has typed further, and browser controls report intermediate values.

## Decision

An editor follows only changes made elsewhere, starts a mock from the last real answer, and applies a colour only when the picker closes.

## Consequences

Simplifying these effects makes typed text jump back.

## In the code

- `packages/lightning/preview/ui/mocks/mock-editor.tsx`, `MockEditor`: Only a change from elsewhere: this editor's own comes back later, and may find more typed since.
- `packages/lightning/preview/ui/mocks/mock-editor.tsx`, `MockEditor.choose.last`: Starts from what the method last answered, which is nearer than an empty box.
- `packages/lightning/preview/ui/mocks/mocks-tab.tsx`, `Props.focus`: The method whose answer takes the keyboard, once for each new object.
- `packages/lightning/preview/ui/record/property-field.tsx`, `PropertyField`: The browser's own colour dialog tells of every colour passed over; the one it closes on is applied.
