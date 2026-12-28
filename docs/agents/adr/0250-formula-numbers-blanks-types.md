# Formulas round, compare and refuse as the org does, and stop where a double cannot

## Context

The org computes formulas in decimals of far more digits than a JavaScript number holds, and gives `ROUND`, `=` and `CASE` results that the obvious implementation does not.

## Decision

`ROUND` works on the decimal digits and gives 0 for a value under one unit of a negative scale, so `ROUND(50, -2)` is 0 while `ROUND(150, -2)` is 200 (case formulaeval/023). Two blanks are equal only as text (cases formulaeval/028, 032). `=` and `CASE` refuse values of different types (cases formulaeval/025, 028). Text is ordered by UTF-16 code unit (case formulaeval/027). A number literal a double does not hold, and `TEXT` of a number with more than 15 significant digits, raise a Gap (cases formulaeval/029, 030).

## Consequences

`TEXT` of a quotient such as `1 / 3` stops until formulas compute in exact decimals.

## In the code

- `packages/formula/src/evaluator/decimal.ts`, `decimalRound`: The zero for a value under one unit of a negative scale is the org's, not half-up rounding.
- `packages/formula/src/functions/logical.ts`, `caseFn.last`: A `NULL` literal as the expression matches nothing, while a blank text field matches `NULL` and `""`.
