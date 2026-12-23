# A project's run is assembled in one module; tests build a synthetic org

The test command (in process and on worker threads), and `run` and `test` of one script or class, each listed the inputs of `createRuntime` for an opened project, split the seed, and loaded source files. A new run input had to be added to both lists, and the two loaded classes with code of their own.

`assembleRun` (`packages/project/src/run.ts`) is the one place that turns an opened project and its seed into runtimes. A caller states what it wants a runtime for, a test class or a script, and gets one with what that root reaches loaded. What the commands do differently is an option: the check cache (`checkCache`, kept across the classes of a session) and the gap census (`census`). The project package therefore depends on the runtime and the standard library; neither depends on it.

Tests of a made-up org state their objects and whatever else they care about, and a kit fills the rest: `syntheticSchema` and `nativeContext` (`packages/plugin-api/test/org-kit.ts`) need only the plugin API, `orgRuntime` (`packages/runtime/test/org-runtime.ts`) adds the runtime and the standard library. Both live in `test/` folders, which no package exports. They replace the `emptyOrg` stub of docs/adr/0042.

The conformance runner does not use the assembly. It runs no project: its schema is a scratch org variant's with a case's switches, its setup rows and users are the recorder's (the user differs between scripts and test cases), and it loads every trigger of the org and a case's `classes/` folder, not what a root reaches. Fitting it would turn each input of the assembly into an override, which is what `createRuntime` already is.

## Considered options

- **Assembly in the CLI.** Rejected: it is a fact about a project, not about a command, and a second host (an editor, a server) would copy it.
- **A test-kit package.** Rejected: tests already import each other's helpers by path, and a package would need dependencies on the runtime and the standard library that the checker's tests do not want.

## Consequences

- A new run input read from the project is one edit in `run.ts`. One the conformance org also has is a second, in `packages/conformance/src/index.ts`.
