# CEILING and FLOOR differ from MCEILING and MFLOOR for negative numbers

## Context

Salesforce's CEILING and FLOOR are not the mathematical functions that JS provides.

## Decision

CEILING rounds away from zero and FLOOR rounds toward zero, for both signs. MCEILING rounds toward plus infinity and MFLOOR toward minus infinity.

## Consequences

Replacing CEILING or FLOOR with Math.ceil or Math.floor changes results for negative input. A negative zero result is turned into 0.

## In the code

- `packages/formula/src/__tests__/test-cases.ts`, `FLOOR_TESTS`: FLOOR: rounds toward ZERO for negatives (NOT Math.floor!)
- `packages/formula/src/functions/math.ts`, `registerMathFunctions`:

  ```text
  2. CEILING — rounds AWAY from zero (up magnitude) for both positive and negative
  ```
- `packages/formula/src/functions/math.ts`, `registerMathFunctions`:

  ```text
  3. FLOOR — rounds toward zero for negatives (= Math.trunc with pre-rounding)
  ```
- `packages/formula/src/functions/math.ts`, `registerMathFunctions`: Avoid -0
- `packages/formula/src/functions/math.ts`, `registerMathFunctions`:

  ```text
  4. MCEILING — mathematical ceiling, always toward +inf
  ```
- `packages/formula/src/functions/math.ts`, `registerMathFunctions`: Avoid -0
- `packages/formula/src/functions/math.ts`, `registerMathFunctions`:

  ```text
  5. MFLOOR — mathematical floor, always toward -inf
  ```
