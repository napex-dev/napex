# REST context objects and web service mocks carry only what tests can set up

## Context

Apex code cannot assign the map fields of REST objects, and WSDL2Apex passes a fixed info array to a mock.

## Decision

The fields are never null, the info array is passed to doInvoke without its third entry, and callouts outside a mocked test are refused or a gap.

## Consequences

Passing the info array through unchanged would shift every argument of user mocks.

## In the code

- `packages/apex/classes/src/http/rest.ts`, `putEntry`: Puts one entry in a map field of the object (cases rest/001, 002); the field is never null, because Apex code cannot assign it.
- `packages/apex/values/src/identity.ts`, `identityMethods`: The hash of an object compared by reference is stable for the object's life; the org's values are per run, so cases compare two calls (rest/007, tests/Tst_Q90Text).
- `packages/apex/classes/src/http/web-service-callout.ts`, `setWebServiceMock`: Test.setMock(WebServiceMock.class, mock): an object of another kind is refused; null is silent.
- `packages/apex/classes/src/http/web-service-callout.ts`, `INFO_LENGTH`: The info array WSDL2Apex passes: endpoint, SOAP action, request name, request namespace, response namespace, response name, response type.
- `packages/org/src/records/run/callouts.ts`, `answeringWebServiceMock`: The test result carries the bare message, no type and no stack (cases tests/Tst_WebServiceMock).
- `packages/apex/classes/src/http/web-service-callout.ts`, `statics.invoke.impl`: The mock is given every entry but the third (recorded: the array 'ep', 'sa', 'rq', 'rqns', 'ns', 'rn', type arrives as endpoint, soapAction, requestName 'rqns', responseNS, responseName, responseType).
