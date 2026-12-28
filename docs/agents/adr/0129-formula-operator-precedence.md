# Formula operator precedence follows Salesforce, not mathematical convention

## Context

The precedence was taken from the ANTLR grammar of Salesforce's formula engine.

## Decision

^ binds less tightly than * and / and is left-associative. & is at the same level as + and -.

## Consequences

2 * 3 ^ 4 is 1296 and 2 ^ 3 ^ 2 is 64. A change toward conventional precedence breaks formulas that match the org.

## In the code

- `packages/formula/src/__tests__/test-cases.ts`, `PRECEDENCE_TESTS`: ============================================================================ OPERATOR PRECEDENCE TESTS (CRITICAL — verified from ANTLR grammar) ============================================================================
- `packages/formula/src/__tests__/test-cases.ts`, `PRECEDENCE_TESTS`: CRITICAL: ^ is BELOW * / in Salesforce (unusual!) In the real ANTLR grammar, multiplicativeExpression handles ^, and exponentExpression (deeper/tighter) handles * / So 2 * 3 ^ 4 = (2 * 3) ^ 4 = 6^4 = 1296
- `packages/formula/src/__tests__/test-cases.ts`, `PRECEDENCE_TESTS`: ^ is LEFT-associative in Salesforce (unusual!)
- `packages/formula/src/__tests__/test-cases.ts`, `PRECEDENCE_TESTS`: & (concat) is at the SAME precedence level as + / -
- `packages/formula/src/parser/precedence.ts`, `getBindingPower`:

  ```text
  Returns [leftBP, rightBP] for binary operators.
  left < right = left-associative, left > right = right-associative.

  Salesforce-specific precedence (unusual):
  - ^ (exponent) is BELOW * / and is LEFT-associative
  - & (concat) is at the SAME level as + -
  ```
- `packages/formula/src/parser/precedence.ts`, `getBindingPower`: LEFT-assoc, BELOW multiply
