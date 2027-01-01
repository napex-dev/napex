# The org's access token goes only into requests, and a refused session is retried once with fresh credentials

## Context

The sf CLI saves the login of each org. Asking the CLI for it took two processes of 310 MB for each org, so one recording that opens the pool of 7 took 4.3 GB, and 5 at once took a Mac of 24 GB down. A refused session has run nothing.

## Decision

`@salesforce/core`, the library under the sf CLI, reads and refreshes the saved login in this process: 7 orgs in about a second and under 200 MB. The request is resent after a refusal. The connection is part of `conformance`, which is not published, so a user installs none of the library.

## Consequences

Logging the credentials or the request URL would leak a session. What ships with Napex cannot use this connection.

## In the code

- `packages/conformance/src/scratch-orgs/connection.ts`, `OrgCredentials`: What a connection needs to know about an org. The access token is a secret: it goes into requests only.
- `packages/conformance/src/scratch-orgs/connection.ts`, `connectOrg.send`: Sends a request built from the credentials; a refused session has run nothing, so the request is safe to send again.
- `packages/conformance/src/scratch-orgs/connection.ts`, `connectOrg.soap.url`: The org's id is the part of the access token before the `!`.
- `packages/conformance/src/scratch-orgs/connection.ts`, `savedCredentials`: The library is loaded on the first connection, so a check that needs no org does not pay for it. `refreshAuth` asks the org once and renews an ended session, as `sf org display` did.
- `packages/conformance/src/scratch-orgs/connection.ts`, `xmlText`: The text of the first element of that name, whitespace kept; undefined when it is missing or empty (a nil element is empty).
