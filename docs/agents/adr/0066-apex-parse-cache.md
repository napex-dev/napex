# Whole-file parses are cached as JSON, keyed by everything the parse depends on

## Context

Parsing is the slowest step of loading a project and the AST is plain data.

## Decision

The key covers the source, the file name, the mapper's own source files, the package.json and the installed grammar version. Parsed files are also shared within a process, except anonymous scripts, and the file name is blanked in the stored JSON. A damaged entry or an unwritable cache is ignored.

## Consequences

The AST must stay read-only and serialisable. Holding anonymous parses keeps compiled code and classes alive and once ran a conformance check out of heap.

## In the code

- `packages/apex/parser/src/cache.ts`: A parse cache for whole files (docs/explanation/design/language.md). Parsing is the slowest step of loading a project, and the AST is plain data, so a parsed file is kept as JSON, keyed by a hash of what the parse depends on: the source, its file name (locations carry it) and the parser itself.
- `packages/apex/parser/src/cache.ts`, `ParseCache`: Where parsed files are kept. Keys are file-name safe.
- `packages/apex/parser/src/cache.ts`, `installedPackageJson`: The package.json of an installed package (its exports may not list it): found by walking up from its entry point.
- `packages/apex/parser/src/cache.ts`, `version`: A hash of the parser's own source: a change to the grammar mapping or the AST shapes invalidates every entry. The mapping's modules under map/ are read from the folder, so a new module counts without a change here.
- `packages/apex/parser/src/cache.ts`, `version.ext`: .ts in a clone, .js in the packed package.
- `packages/apex/parser/src/cache.ts`, `version`: The installed grammar's exact version, not just the range the package.json asks for.
- `packages/apex/parser/src/cache.ts`, `cached`: An anonymous script runs once, so its parse is not held. A held one keeps its compiled form and the classes that form resolved (docs/explanation/design/language.md), which ran a conformance check out of heap.
- `packages/apex/parser/src/cache.ts`, `cached.ofSource`: A file parsed before in this process: a run of many test classes loads the same sources for each. By source first: a caller passes the same string each time, whose hash is then worked out once.
- `packages/apex/parser/src/cache.ts`, `parsed`: The parses this process has made or read, by source, then kind and file. The AST is read-only, so every load shares one.
- `packages/apex/parser/src/cache.ts`, `keep`: The kept form of a parse: its JSON with the file name, which every location carries, left empty. Kept whole, the name is most of the text, and each location read back would hold a copy of its own.
- `packages/apex/parser/src/cache.ts`, `stored`: A damaged entry is a miss.
- `packages/apex/parser/src/cache.ts`, `stored`: A cache that cannot be written is no cache.
- `packages/apex/parser/test/parse-cache.test.ts`: Compiled code is kept for as long as its parse is, so a held parse costs far more than its syntax tree.
