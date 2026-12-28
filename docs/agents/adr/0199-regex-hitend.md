# hitEnd and requireEnd are a gap for constructs the cases do not pin

## Context

The recordings settle hitEnd and requireEnd only for patterns without lookaround, \b, ^, \A or \Z.

## Decision

The translation flags such patterns and the matcher raises when either method is asked.

## Consequences

Until a case records them they raise the Gap `hitEnd and requireEnd of a pattern with lookaround, \b, ^, \A or \Z`.

## In the code

- `packages/apex/values/src/regex/regex-matcher.ts`, `endsAfter`: What the cases pin is a pattern without lookaround, \b, ^, \A or \Z; those raise the Gap `hitEnd and requireEnd of a pattern with lookaround, \b, ^, \A or \Z` (case regex/010).
- `packages/apex/values/src/regex/regex-types.ts`, `Translated.unpinnedEnds`: A construct whose hitEnd and requireEnd the cases do not pin: lookaround, \b, ^, \A and \Z (case regex/010).
- `packages/apex/values/src/regex/regex-ends.ts`, `endsOf`: hitEnd is whether the org's backtracking attempt read past the end, not whether more input would change the result, so trying extra characters cannot answer it. The pass walks the translated pattern in the same order (cases regex/010, 073). It is a Gap where its match differs from the one the search found.
- `packages/apex/values/src/regex/regex-matcher.ts`, `search`: A find past the end of the region searches nothing, so both flags keep what the search before left (case regex/073).
- `packages/apex/values/src/regex/regex-matcher.ts`, `search.seesOutside`: A pattern without anchors, lookaround or \b cannot tell its region from the whole input, so it searches the region's text alone. Checking the region's end inside the pattern reads the input again at each step back, and `(?s).+` over 300,000 characters never ended (KernDX's UTIL_String_TEST).
