# Files and schemas are read on first use and cached only where staleness can be detected

## Context

A project holds many translation, class and schema files and most runs need few. Unpacking a standard schema takes longer than most runs.

## Decision

Reads are deferred, caches are keyed by a file stamp or a full project path, and nothing is kept where the stamp cannot tell versions apart. Cache entries are written whole and renamed, outside the repository.

## Consequences

Objects from a cache are shared and must never be changed.

## In the code

- `packages/schema/src/source/source-tree.ts`, `SourceFile`: One file of a source folder. Nothing is read before it is asked for, and nothing read is kept.
- `packages/schema/src/source/source-tree.ts`, `SourceFile.stamp`: Changes when the file does, for caches kept by path (docs/explanation/design/language.md); undefined where the text cannot be told apart by it, so nothing may be kept.
- `packages/schema/src/source/source-tree.ts`, `diskTree`: The source folder at `root`, walked on first use. The walk is kept: a new tree sees new files.
- `packages/schema/src/standard.ts`, `opened`: The committed schemas this process has read, by artifact: one takes longer to unpack than most runs take. Nothing changes an object once it is read.
- `packages/schema/src/store.ts`, `StoreContents`: Where a store reads what its index lists; each is asked for by the exact name the index has, and only when first used.
- `packages/schema/src/store.ts`, `SchemaStore.constructor`: A package's code names its own objects without the namespace (`QueueableJobSetting__mdt` for `btcdev__QueueableJobSetting__mdt`).
- `packages/schema/src/source/translations.ts`, `onFirstUse`: A translation read when a label is first asked for: a project holds a file per field and language, and most runs have a user of none of them.
- `packages/project/src/open/cache.ts`, `projectCacheDir.full`: The real path, so /var/x and /private/var/x (macOS) and a link to the project name one folder.
- `packages/project/src/open/cache.ts`, `folderParseCache`: A parse cache in a folder: one file per entry, written whole then renamed, so a reader never sees half an entry. Its own .gitignore keeps it out of git.
