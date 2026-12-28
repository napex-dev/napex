# A suite of cases shares one set of classes and triggers, deployed to the org and loaded locally the same way

## Context

A case must run locally against what the org had when it was recorded.

## Decision

A suite's classes/ folder and triggers are deployed together and loaded before each case. Class names share one org across suites, so they carry the suite's prefix. The org source's own triggers run in every case.

## Consequences

Loading fewer files locally than the org holds changes outcomes. A new suite must avoid names and objects that another suite uses.

## In the code

- `packages/conformance/src/case.ts`, `Case.classesDir`: The suite's `classes/` folder, if any: top-level .cls files deployed to the scratch org before recording and loaded locally before each case. Class names share one org across suites, so prefix them with the suite (Obj_*).
- `packages/conformance/src/script-case.ts`, `apexDetails`: A test class's header is in its .cls file, as comment lines at the top.
- `packages/conformance/src/local/case-runtime.ts`, `runtimeForCase`: The org's own triggers (Sb_Event_Trg) are deployed in every scratch org, so every case runs with them.
- `packages/conformance/src/test-case.ts`, `testKind.run`: The folder's other classes were deployed with it; a test class may use them.
- `packages/conformance/src/test-case.ts`, `compareTests.fmt`: Each method masks its own Ids: methods are separate transactions.
- `packages/conformance/src/case.ts`, `triggerFiles`: A suite's triggers: .trigger files in its classes/ folder, on objects only that suite uses.
