# No state of the project's files may end the preview

## Context

The developer saves half-written files, renames folders and removes files while the preview runs.

## Decision

Watching and applying changes catch every throw and report it as a problem of the file. Changes are told apart by content, and a lock left by a killed preview is ignored.

## Consequences

Errors in these paths must be reported or swallowed, never thrown from a timer or an event handler.

## In the code

- `packages/lightning/preview/src/modules/modules.ts`, `moduleServer.check`: Whatever else a half-written file makes the compiler or the file system throw is a problem of that file too.
- `packages/lightning/preview/src/server/running.ts`, `findRunning`: The preview of the project that answers now, if any: a lock a killed one left behind answers nothing.
- `packages/lightning/preview/src/session/problems.ts`, `compileProblems.told`: A problem of the Apex that a call or a check reported, with the lines it points at. It is logged once a save, like a compile error. The page shows it only when a call of its own hits it, as another component's Apex is not its fault.
- `packages/lightning/preview/src/session/problems.ts`, `compileProblems.saved`: A save elsewhere may have mended a file (the module it imports now exists), or removed it.
- `packages/lightning/preview/src/session/saves.ts`, `takeSave`: What a module was generated from: a restart imports it again.
- `packages/lightning/preview/src/session/index.ts`, `previewSession.changed`: No save may end the server.
- `packages/lightning/preview/src/states/states.ts`, `watchStates.look`: No folder, or a file removed while it was listed: the next look sees it.
- `packages/lightning/preview/src/server/watch.ts`, `entriesOf`: A folder may be renamed or removed between the event that named it and the read.
- `packages/lightning/preview/src/server/watch.ts`, `watchSources.scan`: What is there now, so an event that changed nothing (a touch, a metadata write) is told from an edit.
- `packages/lightning/preview/src/server/watch.ts`, `watchSources.flush`: A folder that was moved in is reported by its own name only.
- `packages/lightning/preview/src/server/watch.ts`, `watchSources.settled`: A throw from a timer or an unheard 'error' event would end the process, and the preview with it.
