# Values are written and read in the shapes the org or the component boundary uses

## Context

JSON.serialize, String.valueOf, Auth tokens and the values an AuraEnabled method exchanges each have their own member sets, order and refusals.

## Decision

Each boundary has its own conversion with its own member list, and shapes that are not recorded are Gaps or, in the preview, warnings (Gap `JSON.serialize of a <type>`; Gap `an argument of <class>, a class with a constructor or field initializers`).

## Consequences

The converters must not be merged into one generic serializer. Member order and omitted members are part of the behaviour.

## In the code

- `packages/apex/values/src/address.ts`, `PRINTED`: The parts String.valueOf prints, in its order: getters by name, no coordinates (case sobjects/113).
- `packages/apex/values/src/address.ts`, `SERIALIZED`: The parts JSON.serialize writes, in its order: no state or country codes (case sobjects/113).
- `packages/apex/values/src/address.ts`, `refused`: A refusal the org makes of a Location's arguments: an UnexpectedException no catch block takes (cases sobjects/116-119).
- `packages/apex/values/src/address.ts`, `distance`: The great-circle (haversine) distance of two Locations, in the radii the org uses: 6371.009 km, 3958.761 mi (case sobjects/115). null when one is an Address without coordinates (cases sobjects/183, 192).
- `packages/apex/values/src/address.ts`, `addressClasses.register`: A compound field's value, or Location.newInstance (case sobjects/115). Named with its namespace, as the org prints it: `Location` alone is the object's name (case types/194).
- `packages/apex/classes/src/json/approval-results.ts`, `deserializeApprovalResult.state.errors`: Only a ProcessResult without `errors` has getErrors() null (case dml/245).
- `packages/apex/classes/src/json/approval-results.ts`, `approvalNode`: The JSON of an Approval result (case json/034): a ProcessResult writes its nulls, a Lock or Unlock result its id and success.
- `packages/apex/classes/src/json/aura-errors.ts`, `auraErrorBody`: `error.body` for an uncaught exception: an AuraHandledException gives `message`, a DmlException with failed rows `pageErrors` and `fieldErrors`, anything else `exceptionType`, `isUserDefinedException`, `message` and `stackTrace`.
- `packages/apex/classes/src/json/aura-errors.ts`, `handledMessage`: The constructor's text reaches the component, though getMessage() does not give it in Apex until setMessage.
- `packages/apex/classes/src/json/aura-values.ts`, `toAuraJson`: A result: of a class only its @AuraEnabled members, of a record the fields that were set, a child list as an array; null members and fields are left out, and there is no `attributes`.
- `packages/apex/classes/src/json/aura-values.ts`, `fromAuraJson.construction`: The class's initializers and no-argument constructor run first; the members passed are set over what they leave.
- `packages/apex/classes/src/json/aura-values.ts`, `fromAuraJson`: A member without @AuraEnabled, and a key that names none, is left out.
- `packages/apex/classes/src/http/auth-jwt.ts`, `payload`: The payload: the claims set, then the time of the call, the not-before 30 seconds earlier, the expiry after the validity, and a random id, then the additional claims.
- `packages/apex/classes/src/http/auth-jwt.ts`, `authJwtClasses.register`: A JWS signs with the certificate of the org: a test has none, so the serialization finds no data (the null cases are the platform's own checks).
- `packages/apex/classes/src/http/auth-jwt.ts`, `register.instance.getAccessToken`: The exchange signs the token first, which needs the certificate.
