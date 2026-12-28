# Formula text functions guard HTML output and keep characters whole

## Context

HYPERLINK builds markup from formula input, and text functions can split or recase characters wrongly.

## Decision

A relative URL may contain a colon only after a path, query or fragment delimiter, and a HYPERLINK target must be a known keyword. REVERSE works by code point, and in INITCAP a digit or punctuation mark uses up the capital.

## Consequences

Loosening the URL check would let script URLs through.

## In the code

- `packages/formula/src/functions/text-helpers.ts`, `htmlUrl.value`: A relative reference may only contain a colon after a path, query or fragment delimiter.
- `packages/formula/src/functions/text.ts`, `registerTextFunctions.target`: Target keywords are case-insensitive in HTML, and a blank target means the default.
- `packages/formula/src/functions/text.ts`, `registerTextFunctions`: REVERSE(text): by code point, so surrogate pairs stay whole
- `packages/formula/src/functions/text.ts`, `registerTextFunctions`: Digits and punctuation are content — they cancel the capitalize flag
