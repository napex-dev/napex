# Blob.toPdf reproduces the org's file for plain text and marks any other file as not the org's

## Context

Tests can observe the size and structure of a PDF, which depend on the org's renderer, its rounding and its compression.

## Decision

Lay out recorded markup with the org's units and margin rules and compress with pako, not node:zlib. For other markup write the text only and name Napex as the producer.

## Consequences

Changing the compression library, rounding or margin handling changes file sizes that cases record.

## In the code

- `packages/apex/values/src/pdf/pdf-file.ts`, `coordinate`: A height on the page, to two decimals. The org counts in single precision, and a half goes to the even neighbour (case encoding/024).
- `packages/apex/values/src/pdf/pdf-file.ts`, `writePdf.last`: Objects are numbered in the order the library first needs them, which is not the order it writes them in.
- `packages/apex/values/src/pdf/pdf-file.ts`, `writePdf.deflated`: Not node:zlib: its bytes, and so the size of the file, depend on how Node was built. pako 1 gives the org's on every machine.
- `packages/apex/values/src/pdf/pdf-layout.ts`, `PdfLine`: A line of text: its bytes in WinAnsi and how far its baseline is below the top of the paper, in dots.
- `packages/apex/values/src/pdf/pdf-layout.ts`, `PdfLayout.pages`: The lines of each page. A page may have none, and there is always one page.
- `packages/apex/values/src/pdf/pdf-layout.ts`, `PdfLayout.asInTheOrg`: Whether the markup is of the kind the cases record. Anything else is its text alone, without styles, tables or images.
- `packages/apex/values/src/pdf/pdf-layout.ts`, `PdfLayout.lacksCharacters`: Whether the text has a character that Times lacks, which leaves nothing.
- `packages/apex/values/src/pdf/pdf-layout.ts`, `DOT`: Lengths are in dots, 80/3 to a point, the unit the org's renderer rounds to.
- `packages/apex/values/src/pdf/pdf-layout.ts`: What follows for elements beyond those is Napex's own layout, the marked PDF of docs/explanation/design/principles.md: it keeps the text in readable lines, in a file that is marked as not the org's.
- `packages/apex/values/src/pdf/pdf-layout.ts`, `PageFlow`: The markup's flow down the pages. `y` runs on over all of them, so a margin that crosses a page's end goes on at the next one's top.
- `packages/apex/values/src/pdf/pdf-layout.ts`, `PageFlow.first`: Whether the body has had nothing yet: its first element's own margin is dropped (case encoding/027).
- `packages/apex/values/src/pdf/pdf-layout.ts`, `PageFlow.flush.words`: A word of characters that Times lacks is still a word, with a space on either side (case encoding/023).
- `packages/apex/values/src/pdf/pdf-layout.ts`, `PageFlow.end`: The margin of the body under the last line can take a page of its own (case encoding/027).
- `packages/apex/values/src/pdf/pdf-layout.ts`, `layoutPdf`: The layout of the markup, or null where the org's renderer fails: a break after an empty block that nothing is above.
- `packages/apex/values/src/pdf/pdf-layout.ts`, `layoutPdf.close`: An empty paragraph has no margins of its own once something is above it (cases encoding/023, 028).
- `packages/apex/values/src/pdf/pdf-layout.ts`, `layoutPdf`: A break before or after a `<br>` does nothing (case encoding/028).
- `packages/apex/values/src/pdf/pdf-layout.ts`, `layoutPdf`: A block ends the paragraph that is open (case encoding/025).
- `packages/apex/values/src/pdf/pdf-markup.ts`, `BEYOND_TIMES`: The other names of HTML 4: characters that Times lacks, so which ones does not show.
- `packages/apex/values/src/pdf/pdf-markup.ts`, `decoded`: An unknown name stays as it is written, and a known one needs no semicolon (cases encoding/023, 028).
- `packages/apex/values/src/pdf/pdf-markup.ts`, `TAG`: A quote holds a `>` only where it starts a value (case encoding/028).
- `packages/apex/values/src/pdf/pdf-markup.ts`, `readMarkup`: A tag that never ends takes the rest of the markup with it (case encoding/025).
- `packages/apex/values/src/pdf/pdf-times.ts`, `HIGH`: The characters of the bytes 0x80 to 0x9f; a space is a byte with none.
