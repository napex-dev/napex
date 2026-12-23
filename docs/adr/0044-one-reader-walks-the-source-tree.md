# One reader walks a source folder, and readers ask it by metadata kind

The mirror and project packages had about a dozen recursive folder walks of their own. Which files counted as source depended on who asked: some skipped `node_modules` and dot folders and some read them, and opening a project walked each source folder once per reader.

`packages/mirror/src/source-tree.ts` is the one reader of a source folder. It walks the folder once, on first use, and has the one skip rule (`node_modules`, dot folders, below the root) and the one way with links (followed, except into a folder the walk is already in; a link to nothing does not stop the walk). Readers ask it for the files of a metadata kind (`files('workflow')`), for what `objects/` holds of each object, and for the object translations. Where a kind lies, by suffix and sometimes folder, is one table. A file's text and XML are read when asked and are not kept, so a new tree is never stale and a long run holds no more than it did.

It has two adapters: `diskTree(folder)`, and `memoryTree(files)` for tests that only read. A file's `stamp()` says when a cache kept by path must be refilled (docs/adr/0018); the memory adapter has none, so nothing is kept for it. The parse cache is keyed by the source text and did not change.

A project builds one tree per source folder (`Project.sources`), and the schema, the setup records and reachability read those.

Large profiles are still read with regexes, not parsed: nothing needs more than a few blocks of them.

## Layering reaches every reader

docs/adr/0041 says that of one component in two folders the later folder's version is the org's. Setup records, triggers, global value sets and email templates still took the first folder's or looked in one folder only. `layer-files.ts` now answers which file of each component counts (`layerFiles`) and what a folder may name of another's (`acrossFolders`).

A library's namespace is part of a component's identity: its permission sets, email templates, custom metadata records, feature parameters, field sets and rules of a bare name stand beside the project's. A bare name in code means the calling code's own namespace's component, else the project's, else the only one there is; where only several libraries have it, it is a Gap. Custom metadata follows the recordings: `getInstance` and `getAll` take and give bare DeveloperNames (cases metadata/014, 015). Profiles, roles, groups, queues and sites have no namespace in the org, so of those a library never replaces the project's, and profiles merge (docs/adr/0041).

## Considered options

- **A walk that only lists paths, each reader filtering them.** Rejected: where a kind lies would again be a fact of each reader.
- **One method per kind.** Rejected: thirty methods that differ in a suffix.
- **Keep parsed XML on the tree.** Rejected: opening a project reads each file once, and a project would hold every parsed profile for its lifetime.

## Consequences

- Classes, labels, pages, setup metadata and the rest below `node_modules` or a dot folder are no longer source, as objects and flows there never were.
- Opening a project got faster: on a generated project of 12,000 files from about 4.0 s to 3.1 s, on the conformance org from 215 ms to 150 ms with an empty parse cache and from 175 ms to 115 ms with a warm one. Merging profiles and following links only where they are no cycle did not change this.
- A new metadata kind is a line in the table and a reader.
