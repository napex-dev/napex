# Formula addition, subtraction, multiplication and remainder compute on exact decimals

## Context

Salesforce computes formulas with decimals, so 0.1 + 0.2 equals 0.3, while JS floats do not. Formula numbers stay JS numbers between operations.

## Decision

Each of +, -, * and MOD reads its operands as the decimals they print as, computes with bigints and returns the nearest JS number. Only operands of at most 15 significant digits are read this way.

## Consequences

A longer operand is the rounded result of a division and falls back to float arithmetic, which gets cases such as 6/11*11 = 6 right. The remainder takes the sign of the dividend and the divisor must not be 0.

## In the code

- `packages/formula/src/evaluator/decimal.ts`, `Exact`: Exact decimal arithmetic for formula numbers: Salesforce computes with decimals, so 0.1 + 0.2 = 0.3. Formula numbers stay JS numbers between operations. Each operation reads its operands as the decimals they print as (the shortest round-trip digits), computes exactly with bigints, and returns the nearest JS number to the exact result. Only operands of at most 15 significant digits are read as decimals. A longer one is the rounded result of a division, which Salesforce carries to about 39 digits (1/3 is 39 of them and 1/3*3 is 0.999... to 39, case formulaeval/033): 6/11*11 is 6 there, and float arithmetic gets that right where reading 0.5454545454545454 as exact gives 5.99…
- `packages/formula/src/evaluator/decimal.ts`, `decimalRemainder`: Remainder with the sign of the dividend, as Java's BigDecimal.remainder. Divisor must not be 0.
- `packages/formula/src/evaluator/quotients.ts`: A double cannot tell whether a quotient that does not end comes back as the whole number (2/3*3 is 2) or one step under it (1/3*3), so after such a division TEXT and a comparison of near numbers stop, also where the org would answer as a double does. A rounding function settles the quotient; ROUND stops only on the half.
