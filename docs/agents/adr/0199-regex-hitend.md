# hitEnd, requireEnd and a region's edges come from a backtracking pass of our own

## Context

A JavaScript search cannot say whether it read the end of the input, and it cannot hide or show the text around a region apart for anchors and for lookarounds.

## Decision

A backtracking pass over the translated pattern answers hitEnd and requireEnd, and finds the match itself where a pattern can see the edges of its region. Every other search runs in JavaScript.

## Consequences

The recordings settle every setting of transparent and anchoring bounds, with lookarounds, `\b` and every anchor (cases regex/163-165). Gaps remain for hitEnd and requireEnd of `\R` and of characters above U+FFFF, for `\G` outside a Matcher or after a search that found nothing, and for a match of more than 5,000,000 steps.

## In the code

- `packages/apex/values/src/regex/regex-backtracking.ts`, `endsOf`: hitEnd is whether the org's backtracking attempt read past the end, not whether more input would change the result, so trying extra characters cannot answer it. The pass walks the translated pattern in the same order (cases regex/010, 073). It is a Gap where its match differs from the one the search found.
- `packages/apex/values/src/regex/regex-matcher.ts`, `searchAgain`: A find after one that failed starts where a lookahead last ended, else where the failed one started, and finds nothing: so its flags can differ from those of the find before (cases regex/073, 164).
- `packages/apex/values/src/regex/regex-matcher.ts`, `seesOutside`: A pattern without anchors, lookaround or \b cannot tell its region from the whole input, so it searches the region's text alone. Checking the region's end inside a JavaScript pattern read the input again at each step back, and `(?s).+` over 300,000 characters never ended (KernDX's UTIL_String_TEST).
