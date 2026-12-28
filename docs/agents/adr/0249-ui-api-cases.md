# A UI API case is asked of the REST resource, and its user is made by sf

## Context

The preview answers the lightning/ui*Api adapters. A recording needs what the org answers, also to a user other than the recorder.

## Decision

A case holds an adapter's configuration. The recorder asks the org's UI API REST resource for it, and the check compares the preview's status and body with that answer. A case user is made with `sf org create user`, and the recorder signs in as that user.

## Consequences

What the Lightning Data Service changes in the browser between the REST answer and the component is in no case: the browser probe records it (docs/agents/recipes.md, Browser probe). SOAP `login()` was not used: the org asks for a security token from an unknown address, so it would need a trusted IP range on the org, and API versions from 65 do not offer it.

## In the code

- `packages/conformance/src/uiapi/uiapi-user.ts`, `userSession`: `sf org create user` gets the new user's refresh token when it makes the user and only then, so a user whose sign-in this machine lacks is deactivated and another is made.
- `packages/conformance/src/uiapi/uiapi-case.ts`, `maskUiBody`: `012000000000000AAA`, the Master record type, is the same in every org and is compared as it is.
