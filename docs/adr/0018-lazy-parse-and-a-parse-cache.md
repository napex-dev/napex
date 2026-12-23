# A project parses a class when it is used, and keeps parsed files on disk

A real test class should run locally in under two seconds. In a project of several hundred classes one test class took about 7 s, of which about 6 s was `loadProject` parsing every class, although the test reaches a third of them. Measured with `--cpu-prof`: the ANTLR parse dominated, then directory walking (`readdirSync` + `statSync`, about 450 ms), then GC. Checking (`checkLoaded`) and the mirror reads were not significant.

Two changes in `packages/project` and `packages/parser`:

- **Lazy parse.** A `SourceClass` from `loadProject` reads its file but parses it on the first use of `decl` or `parseError` (getters; the shape is unchanged). `reachable` reads only source text, so a test run parses the classes it loads, `gaps` those it reaches, and `validate` all of them, as before. Triggers are few and still parsed on load. The folder walk uses `readdirSync({ withFileTypes })`, one stat less per file.
- **Parse cache.** `parseTypeDecl` and `parseTrigger` (the entry points of whole files) go through `cached` in `packages/parser/src/cache.ts` when a cache is set. `loadProject` sets a folder cache at `<napex.json's folder>/napex/cache/parse`: one JSON file per entry, written to a temporary name and renamed, with a `.gitignore` of `*` of its own. The key is a SHA-1 of the parser's version, the entry kind, the file name (locations carry it) and the source. The parser's version is a hash of `ast.ts`, `map.ts`, every module under `map/`, `cache.ts` and the parser's `package.json` (the apex-parser version), so changing the AST or the mapping invalidates every entry. The runtime's own `parseClass` on the same source hits the same entry, so a class is parsed once, not once by the project and once by the runtime. A damaged entry is a miss. A file with a syntax error is not cached; it is parsed again, and reports again. `NAPEX_NO_CACHE=1` turns the cache off.

Results (the same test class, with the same outcomes before and after): about 7 s before; about 2.7 s cold (lazy parse only, cache empty); about 1.1 s warm.

## Considered options

- **Cache the checker's results.** The check was not a measurable cost once parsing was gone. A checker cache would need the whole class set in its key.
- **Parse only the reachable classes, with no disk cache.** Gets to about 2.7 s, over the two seconds. The cache takes the rest.
- **One cache file for the project.** A change would rewrite all of it, and a run would read all of it; one file per entry reads what is reached.
- **A cache under `node_modules/.cache`.** A project need not have a `node_modules`; the folder beside `napex.json` is already where the mirror and the packages live.
- **A cache of the ANTLR tree, or of the AST in a binary format.** The AST is plain JSON (checked: every class of that project is deeply equal after a round trip) and JSON.parse is fast enough.

## Consequences

- `conformance check` and `conformance record` use the cache too, in one folder shared by every checkout (`conformance/parse` in the user cache folder), and `parseAnonymous` goes through it. A full check went from 43 s to 9 s warm and 16 s cold, with the same output for every case.
- Entries of changed files stay on disk; nothing prunes them. Delete `napex/cache` to start over.
- The first run after a parser change is a cold run.
- `loadProject` sets a process-wide cache, so two projects loaded in one process each use the cache of the last one loaded for parses after that. Only the CLI and tests load projects.
- AST nodes must stay JSON-safe: no `undefined`-meaning-something, Maps, Sets, bigint or class instances. A round trip over a real codebase checks it.
