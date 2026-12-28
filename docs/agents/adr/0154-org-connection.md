# The org's access token goes only into requests, and a refused session is retried once with fresh credentials

## Context

The sf CLI holds the credentials and its output can contain the token. A refused session has run nothing.

## Decision

Errors carry sf's message only, never its output. Credentials are taken with two sf commands and the request is resent after a refusal.

## Consequences

Logging sf output or the request URL would leak a session.

## In the code

- `packages/real-org/src/connection.ts`, `OrgCredentials`: What a connection needs to know about an org. The access token is a secret: it goes into requests only.
- `packages/real-org/src/connection.ts`, `connectOrg.send`: Sends a request built from the credentials; a refused session has run nothing, so the request is safe to send again.
- `packages/real-org/src/connection.ts`, `connectOrg.soap.url`: The org's id is the part of the access token before the `!`.
- `packages/real-org/src/connection.ts`, `sfCredentials`: The credentials the sf CLI keeps for an org. `org display` gives the address but hides the token, so it takes two commands.
- `packages/real-org/src/connection.ts`, `sfJson`: Runs an sf command and returns its result. An error carries sf's message only, never its output, which can hold a token.
- `packages/real-org/src/connection.ts`, `xmlText`: The text of the first element of that name, whitespace kept; undefined when it is missing or empty (a nil element is empty).
