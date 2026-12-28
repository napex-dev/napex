# Runtime values keep the org's representation of numbers, Ids, dates and objects

## Context

Apex prints, compares and converts values in ways JavaScript primitives do not.

## Decision

Decimals keep their scale and follow Java's BigDecimal and Double notation. Ids are stored in the 18-character form. Date, Datetime and Time are native objects holding one number each, and Boolean values are shared and never changed.

## Consequences

Comparisons and formatting must go through the helpers. Datetime equality differs between `==`, `equals` and Sets as the recorded cases show.

## In the code

- `packages/apex/model/src/ids.ts`, `SUFFIX`: Record Ids (docs/explanation/design/data.md). An Id is 15 case-sensitive characters, the first three the object's key prefix, then three that make it case-insensitive: the 18-character Id Apex prints.
- `packages/apex/model/src/ids.ts`, `idFromText`: Assignment and casts append the missing suffix and preserve a supplied one (sobjects/053-055, core/034).
- `packages/apex/model/src/ids.ts`, `NO_ID`: A text that starts with zeros is an Id, fifteen zeros alone are not, while their 18-character form is one (case types/250).
- `packages/apex/model/src/temporal.ts`, `TemporalState.key`: Date: days since 1970-01-01. Datetime: milliseconds since the epoch, UTC. Time: milliseconds since midnight.
- `packages/apex/model/src/same-boxed.ts`, `sameBoxed`: What two values held as Objects are when their static types would say otherwise: enum values are equal by name, whatever their types (case core/203); two texts that are both valid Ids compare as Ids, by case (case core/205); Datetimes to the second. Undefined for any other pair.
- `packages/apex/model/src/temporal.ts`, `sameSecond`: Whether two values are Datetimes of the same second, as `equals`, assertEquals and `==` through an Object see them; `==` of two Datetimes and a Set tell their milliseconds apart (case dates/116). Undefined when either is no Datetime.
- `packages/apex/model/src/values.ts`, `Decimal.unscaled`: value = unscaled / 10^scale. Scale is kept, as Apex does: 1.50 prints "1.50".
- `packages/apex/model/src/values.ts`, `pow10`: A Decimal of a huge exponent is cheap to hold and not to expand, and the org runs out of CPU time on it: past 100000 places arithmetic and plain text are a Gap.
- `packages/org/src/records/store/stored-precision.ts`, `trimToStored`: A number given with a negative scale is stored written out, so a query reads 100 where the record saved, and its triggers, still show 1E+2; a field with decimal places pads it at once (case dml/997).
- `packages/apex/model/src/values.ts`, `Decimal.adjustedExponent`: Java's BigDecimal notation for a negative scale: unscaled 10, scale -6 is "1.0E+7" (case ops/025, a Double cast to Decimal).
- `packages/apex/model/src/values.ts`, `Decimal.fromDouble`: Java's BigDecimal.valueOf(double): the digits of Double.toString (case ops/025).
- `packages/apex/model/src/values.ts`, `ApexObject.user`: Set on an object made from a source class: what the runtime knows of the class (packages/apex/interpreter/src/program/world.ts).
- `packages/apex/model/src/values.ts`, `ApexObject.queryResult`: A list inline SOQL returned and nothing has stored yet: assigned to an SObject variable, it gives its one row (cases soql/004-006).
- `packages/apex/model/src/values.ts`, `boolean`: The two Booleans are shared: a Value never changes.
- `packages/apex/model/src/values.ts`, `formatDouble`: Formats a Double the way Java's Double.toString does, which Apex follows.
- `packages/apex/model/src/values.ts`, `toApexString`: String.valueOf(value) for values without a user `toString()` override. Native code should call NativeContext.toString, which honours overrides.
- `packages/apex/model/src/values.ts`, `defaultObjectString`: Apex's default object format, observed in cases objects/006, 018 and 019: `Pair:[a=1, b=x, child=null]`. Fields and properties (their storage, getters are not called) sorted by ordinal name, so `mProp` comes before `mid`. Inner classes print their simple name (statics/003).
