# A callout is answered only by a mock, with the org's checks in the org's order

## Context

A run must not reach real endpoints, and the org refuses callouts for several reasons with a fixed precedence.

## Decision

Http.send checks test mocks, job refusals, pending DML, savepoints and the callout limit in the recorded order, and request headers behave like the org's, including HashMap key order.

## Consequences

Reordering the checks changes which exception a test sees.

## In the code

- `packages/apex/classes/src/http/http.ts`, `register.instance.getHeader`: Header names are case-sensitive; an unset one is null (case http/001).
- `packages/apex/classes/src/http/http.ts`, `register.instance.setCompressed`: The flag defaults to false; null is the org's NullPointerException (case http/004).
- `packages/apex/classes/src/http/http.ts`, `register.instance.getHeaderKeys`: The keys come in a Java HashMap's order, not the order they were set in (case http/005).
- `packages/apex/classes/src/http/http.ts`, `statics.setMock.impl`: `System.HttpCalloutMock.class` next to a source class of the same name arrives qualified.
- `packages/apex/classes/src/http/http.ts`, `statics.setMock.impl`: Test.setMock(HttpCalloutMock.class, null) is silent in the org; what a callout then does is not recorded (Gap `a callout after Test.setMock(HttpCalloutMock.class, null)`).
- `packages/org/src/records/run/callouts.ts`, `refuseTestWithoutMock`: A TypeException the org does not prefix in a test result; no callout is counted.
- `packages/org/src/records/run/callouts.ts`, `callOut`: Pending DML outranks an active savepoint (case tests/Tst_HttpDml). Neither is counted as a callout.
- `packages/apex/classes/src/http/http.ts`, `send`: A mock that answers null fails inside the platform: no catch takes it and no finally runs (case tests/Tst_Http).
