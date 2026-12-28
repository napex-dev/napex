# Compiled modules are cached and every change gets a new URL

## Context

Compiling a few hundred base modules takes seconds, and browsers never reload a module URL they have already imported.

## Decision

Published files are cached on disk under a key that includes the compiler, its options and the compiling code. Project files are versioned by path, unique per server start.

## Consequences

A cache that cannot be read or written only costs time. Code that changes how modules are served must be part of the cache stamp.

## In the code

- `packages/lightning/preview/src/modules/compile.ts`, `ownCode`: This file as it is: what is cached changes when how Napex compiles does.
- `packages/lightning/preview/src/modules/compile.ts`, `compileCached`: `compileFile` for published files, which change only with their package: cached on disk, as compiling a few hundred base modules takes seconds.
- `packages/lightning/preview/src/modules/compile.ts`, `compileCached`: A cache that cannot be written only costs time.
- `packages/lightning/preview/src/modules/graph.ts`, `builtInCalls`: A set grows while it is walked, so what a built-in component loads is walked too.
- `packages/lightning/preview/src/modules/graph.ts`, `loadsOf`: A set grows while it is walked, so what a child loads is walked too.
- `packages/lightning/preview/src/modules/iconbundle.ts`, `iconLibrary`: The library with its templates inside it, or undefined when it cannot be put together and is served as published.
- `packages/lightning/preview/src/modules/iconbundle.ts`, `iconLibrary`: Only the next start is slower.
- `packages/lightning/preview/src/server/interface.ts`, `changedAt`: When the source last changed. A folder counts too: its time is that of a file added or removed.
- `packages/lightning/preview/src/server/interface.ts`, `buildInterface`: Builds the interface when it has to be. Several commands may do so at once: each builds in a folder of its own and moves it into place.
- `packages/lightning/preview/src/server/interface.ts`, `buildInterface`: Vite refuses a second build of a project at the same time, for the sake of a folder these do not share.
- `packages/lightning/preview/src/server/interface.ts`, `buildInterface`: Another command moved its own into place first.
- `packages/lightning/preview/src/modules/modules.ts`, `Modules.bump`: The file changed: later URLs of it are new ones. Returns the URL before and after; undefined when nothing can have loaded it.
- `packages/lightning/preview/src/modules/modules.ts`, `Modules.serve`: The code of a `/m/...` URL; undefined when there is no such module. Immutable when it cannot change while the server runs.
- `packages/lightning/preview/src/modules/modules.ts`, `moduleServer.versions`: Project files by path: how often each changed. Unique per server start, so a browser never reuses an older server's module.
- `packages/lightning/preview/src/modules/modules.ts`, `moduleServer.baseStamp`: A base module's code as served depends on its package and on how this code rewrites it.
- `packages/lightning/preview/src/modules/modules.ts`, `moduleServer.resolveImport`: The compiler imports a template and stylesheets whether or not the bundle has them.
- `packages/lightning/preview/src/modules/modules.ts`, `moduleServer.rewrite.quoted`: A dynamic import's range holds the quotes, a static one's does not.
- `packages/lightning/preview/src/modules/modules.ts`, `moduleServer.serve`: A base component by its name, for the server's own client code: the URL compiled modules import, so one module.
