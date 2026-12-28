# Mapping keeps Apex's source-level behaviour where the parse tree suggests otherwise

## Context

The parse tree reads some constructs differently from how Apex runs them.

## Decision

A top-level field declaration in an anonymous block is a local variable in source order. A multiline string drops its first line break and shared indentation before escapes are read.

## Consequences

Treating these as ordinary members or literals changes run order and string values.

## In the code

- `packages/apex/parser/src/map/declarations.ts`, `mapUnit.field`: At the top level, `Integer x = 5;` parses as a field declaration but behaves as a local variable, in source order.
- `packages/apex/parser/src/map/text-block.ts`, `textBlockOpeningProblem`: The org's message when a line opens `'''` and goes on with text instead of a line break (case strings/022); undefined for any other line.
- `packages/apex/parser/src/map/text-block.ts`, `textBlockValue`: The text of a `'''` literal: the line break after the opening quotes is dropped, the indentation every line shares is removed (the line of the closing quotes counts when it holds only blanks), then the escapes are read.
