# The preview server limits what it reads, accepts and redistributes

## Context

The server reads files by URL path, takes log entries from pages and serves third-party assets under differing licences.

## Decision

Every file route decodes its path through one check, pages may add only certain log types, SLDS 2 is served only when installed, and vendored code keeps its licence.

## Consequences

A new route or bundled asset has to go through the same checks.

## In the code

- `packages/lightning/preview/src/modules/modules.ts`, `RECIPES`: Those of base-components-recipes, under their own licence (recipes/README.md).
- `packages/lightning/preview/src/modules/modules.ts`, `segments`: The names of a URL's path, decoded; undefined when one is not the name of a file or folder, such as `..` or a name that holds a separator once decoded. Every route that reads a file takes its path through this.
- `packages/lightning/preview/src/modules/packages.ts`, `slds2Dir`: SLDS 2, which Napex does not install: the project's, else one beside Napex.
- `packages/lightning/preview/src/server/server.ts`, `FROM_PAGE`: The log entries a page may add; calls, jobs and compile problems are the server's own.
- `packages/lightning/preview/src/server/server.ts`, `listen.slds2`: SLDS 2 is under Salesforce's terms of use, not an open source licence, so it is served only when someone installed it.
- `packages/lightning/preview/src/server/sockets.ts`, `sockets.accept`: A page sends nothing but the close frame (opcode 8) as it leaves.
- `packages/lightning/preview/test/robust.test.ts`, `rawStatus`: The status of a path as written: `fetch` would resolve its dots before sending it.
- `packages/lightning/preview/test/robust.test.ts`, `paths`: The bundle's name climbs to a folder of the disk's root, and the rest of the path is any file below that.
- `packages/lightning/preview/ui/vite.config.ts`, `OTHERS`: Vite writes the licences of the script's packages; these are of what else the build holds: styles, the font and shadcn's components.
