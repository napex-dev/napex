# The guides are read from the layout and fonts of their PDFs

## Context

The PDFs carry no structure beyond bookmarks, positions and fonts.

## Decision

Line roles come from font, colour, size and baseline, and headings, tables, code and lists are rebuilt from positions. Lookup treats what the guides leave unsaid as unknown.

## Consequences

The thresholds are tied to how Salesforce prints the guides and can break with a new layout. An empty exceptions or nulls list means the docs are silent, not that there are none.

## In the code

- `packages/cli/src/commands/docs/blocks.ts`, `NEXT_LINE`: Text lines are 19 to 20 px apart; a new paragraph starts further down.
- `packages/cli/src/commands/docs/blocks.ts`, `blocksOf`: The list of what a section holds repeats the headings and first sentences that follow it.
- `packages/cli/src/commands/docs/blocks.ts`, `blocksOf`: A chapter's opening page sets its summary beside the text: that line is no heading.
- `packages/cli/src/commands/docs/blocks.ts`, `blocksOf`: A long heading runs over two lines.
- `packages/cli/src/commands/docs/blocks.ts`, `blocksOf`: The head is printed again where the table goes on over a page.
- `packages/cli/src/commands/docs/blocks.ts`, `blocksOf`: Cells are set in by a few px; text at the page's margin is after the table.
- `packages/cli/src/commands/docs/blocks.ts`, `blocksOf`: Blank lines inside code leave a gap of whole lines.
- `packages/cli/src/commands/docs/blocks.ts`, `addToTable`: The first column's second line belongs to the same row; so does everything without a first column.
- `packages/cli/src/commands/docs/build.ts`, `TopicEntry.page`: The page of the PDF file, not the number printed on it.
- `packages/cli/src/commands/docs/build.ts`, `TopicEntry.inside`: A heading inside a bookmark's section, whose text is part of that section's too.
- `packages/cli/src/commands/docs/build.ts`, `MAX_USES`: A heading that is no bookmark is a topic only when at most this many sections of the guide have it.
- `packages/cli/src/commands/docs/build.ts`, `indexGuide`: `Usage`, `Fields`, `Signature` stand under many sections and name none of them.
- `packages/cli/src/commands/docs/lookup.ts`, `Answer`: The type is documented and the member is not. `mentions` are lines of the type's own text with the name: an enum's value stands in a table. `elsewhere` are members of that name on other types: the reference documents an inherited member on the parent only.
- `packages/cli/src/commands/docs/lookup.ts`, `rank`: ConnectApi repeats many names of the core classes, so it comes last.
- `packages/cli/src/commands/docs/lookup.ts`, `lookup.near`: The type's own namespace first: a parent type stands in it.
- `packages/cli/src/commands/docs/members.ts`, `MemberDoc`: What the reference says of one member. An empty `exceptions` or `nulls` means the docs are silent.
- `packages/cli/src/commands/docs/members.ts`, `parseSignature.constructed`: `List<T>(...)`, `InboundEmail.BinaryAttachment()`: a constructor written with its type's full name.
- `packages/cli/src/commands/docs/members.ts`, `sentencesOf`: The sentences of a member's text; code is left out, since an example's `null` says nothing about the method.
- `packages/cli/src/commands/docs/members.ts`, `membersOf.printed`: A note can stand beside the signature; the signature is the code, except where the guide printed it as text.
- `packages/cli/src/commands/docs/pdf-xml.ts`, `Role`: What a run of text is, told by its font: Salesforce's guides use one font and colour per role.
- `packages/cli/src/commands/docs/pdf-xml.ts`, `Line.base`: The baseline: runs of different fonts on one line share it, not their top.
- `packages/cli/src/commands/docs/pdf-xml.ts`, `roleOf`: The lowest heading is no larger than the text, but in the heavier cut and black.
- `packages/cli/src/commands/docs/pdf-xml.ts`, `roleOf`: A property's heading is its name in bold code, a size larger than code in the text.
- `packages/cli/src/commands/docs/pdf-xml.ts`, `roleOf`: The lowest heading of the developer guide is in the text's own font, larger.
- `packages/cli/src/commands/docs/pdf-xml.ts`, `textOf`: The text of a line's runs. A gap between two runs is a space: the PDF leaves out the one where the font changes.
