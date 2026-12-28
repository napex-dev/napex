# Formula parsing and evaluation are bounded so hostile input cannot exhaust the host

## Context

Formula text and record values can ask for very deep trees or very large strings.

## Decision

Nesting depth and tree height have separate limits, because left-associative chains grow the tree without growing the stack. Steps, computed text and regex work are budgets shared by one top-level evaluation, and result lengths are checked before strings are built.

## Consequences

A new function that builds text must check the length first. Field reads and literals do not draw on the text budget.

## In the code

- `packages/formula/src/evaluator/evaluator.ts`, `Evaluator.resetBudgets`: Every top-level evaluation starts with full budgets; nested calls share them.
- `packages/formula/src/evaluator/evaluator.ts`, `Evaluator.evaluateNode.nested`: As in the parser, the left operand of a binary expression extends a chain rather than nesting, so long flat chains are bounded by tree depth while everything else is bounded by nesting.
- `packages/formula/src/evaluator/evaluator.ts`, `Evaluator.evaluateNode`: Field reads and literals allocate nothing, so only computed strings draw on the total.
- `packages/formula/src/functions/registry.ts`, `FunctionContext.chargeRegex`: Charge pattern matching against the enclosing evaluation's work limit.
- `packages/formula/src/functions/text-helpers.ts`, `substitutedLength`: Length of `text.split(oldStr).join(newStr)` without building it. Counting stops once the result is past `MAX_TEXT`, so the return value is only exact up to that point.
- `packages/formula/src/functions/text-helpers.ts`, `substitutedLength`: An empty search splits between every code unit
- `packages/formula/src/functions/text-helpers.ts`, `MAX_PAD_LENGTH`: Longest result `LPAD` / `RPAD` will build. The requested length comes straight from the formula or a record field, so without a ceiling a value like `1e9` would try to allocate a gigabyte-scale string and stall or kill the host process.
- `packages/formula/src/functions/text-helpers.ts`, `buildPad`: Build the padding for `LPAD` / `RPAD`: `padStr` repeated and cut to exactly `needed` characters. A blank pad string behaves like an omitted one (a single space) — the previous loop never made progress on `''` and hung forever.
- `packages/formula/src/limits.ts`, `MAX_DEPTH`: Tree shape. Nesting is what costs the parser and evaluator stack: parentheses, arguments, unary and right operands. Left-associative operator chains add tree height without nesting, so they get a separate, larger bound.
- `packages/formula/src/parser/pratt.ts`, `PrattParser.branch`: Left-associative chains grow the tree without growing the parser stack, so tree height has its own, larger bound than nesting.
