# napex check writes only what was asked for and never replaces a project file

## Context

napex check can write a package.xml manifest and can retrieve metadata from an org into the project.

## Decision

Only --package-xml and --fetch-missing write. A manifest from an earlier run is removed when nothing is missing, one that check did not write (no marker comment) is refused, and a retrieved file does not replace an existing one, except an object file that says nothing of its object; labels are merged into the project's own labels file, or get a file each beside its split ones, and never go to a library, whose labels have its namespace.

## Consequences

A script that retrieves from the manifest never retrieves stale names. The folder that receives retrieved files is added as a source folder for the next check.

## In the code

- `packages/project/src/check/check-request.ts`, `checkProject`: Writes only what `packageXml` and `fetch` name. `fetch.retriever` is where the missing metadata comes from: the `--target-org` org (or the default one) from the command line, and a folder in a test.
- `packages/project/src/check/check-request.ts`, `writeManifest`: The manifest `--package-xml` names always says what this run found: written when something is missing, and removed when a file of an earlier run is still there and nothing is missing now, so a script that retrieves from it never retrieves stale names.
- `packages/project/src/check/fetch.ts`, `Retriever`: Gets metadata out of an org. An item the org does not have yields no file.
- `packages/project/src/check/fetch.ts`, `fetchMissing`: Checks, retrieves what is missing into `into` (never replacing an existing file; labels are merged into the project's labels file), and checks again; with `recursive`, repeats until nothing missing is left or nothing new comes.
- `packages/project/src/check/fetch.ts`, `fetchMissing`: The folder retrieved files go to is a source folder from here on, so what lands in it is read by the next check.
- `packages/project/src/check/fetch.ts`, `fetchMissing.taken`: A retrieved file never replaces one the project has, in any of its source folders.
- `packages/project/src/check/fetch.ts`, `fetchMissing.fills`: An object file that says nothing of its object, as a retrieve of its fields writes, has nothing to lose to the object's own.
- `packages/project/src/check/fetch.ts`, `splitLabelsFolderOf`: A project with one split label gets its fetched ones split too, since the Salesforce CLI sends no label of a `CustomLabels` file that stands beside split ones. Without a split label the file serves, whatever `sourceBehaviorOptions` says: the CLI reads it under both settings.
- `packages/project/src/check/fetch.ts`, `splitLabels.xmlns`: The CLI writes the namespace in the `CustomLabels` folder (`decomposeCustomLabelsBeta`) and leaves it out in `labels` (`decomposeCustomLabelsBeta2`).
