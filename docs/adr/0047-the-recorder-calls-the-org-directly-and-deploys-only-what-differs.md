# The recorder calls the org directly and deploys only what differs

`conformance record` started the `sf` CLI for every step. Recording one case (`workflow/014`) took six starts: the scratch org check, `org display`, the deploy, Account's describe, the settings retrieve and the script. Each start costs about 2.2 s before it sends anything; the org's own work is 0.2 to 0.4 s for everything but a deploy.

The recorder now asks `sf` for the org's address and access token once and calls the org's APIs itself (`connectOrg`, `packages/org-reader/src/connection.ts`):

| Step | Call |
| --- | --- |
| Scratch org check | REST query of `Organization` |
| Script, clean-up | Apex SOAP API, `executeAnonymous` at debug level `DEBUGONLY`: the call `sf apex run` makes, so the debug log is the same |
| Test class | Tooling API, `runTestsSynchronous` |
| Org settings | Account's describe, and the Metadata API's `readMetadata` |
| Classes, switched settings | Metadata API, `deploy` with a zip built in memory |

**A deploy is skipped when the org already holds the classes.** Before a deploy the recorder reads each class and trigger of the folder from the org and compares the body, the apiVersion, that it is active and that it is compiled. Agents share the scratch orgs, so only the org knows what the last deploy left there.

**Only a scratch org can be recorded in** (docs/adr/0001). The check was a function each caller had to run first. Now `openScratchOrg` is the only way to get a `ScratchOrg`, and running, deploying and switching settings all take one.

**The access token stays in the process.** It goes into requests only. A response that holds it has it replaced before anything reads the response, and an `sf` failure is reported by its message, never by its output. When the org says the session has ended, the credentials are read again and the request is sent once more; a refused session has run nothing.

## Considered options

- **A note on disk of the last deploy.** It would be wrong as soon as another agent, or another checkout, deploys to the same org.
- **`@salesforce/core` as a dependency.** It gives the connection and refreshes tokens, for a large dependency tree that only the recorder uses. `sf` is already required, and keeps the credentials.
- **Reading `~/.sfdx` for the address**, which saves one of the two `sf` commands. The files are `sf`'s own and not a documented interface. The two commands run side by side instead.
- **Recording cases in parallel.** Cases commit records and rely on the clean-up after them, so two in one org can see each other's records. Not done.

## Consequences

- `sf org auth show-access-token` must exist: `org display` no longer prints the token.
- Changing the recorder's debug level changes every recording's log.
- Building a mirror (`sfRest`, `sfSettingsFiles`) still starts `sf` per request. It can move to `connectOrg`.
