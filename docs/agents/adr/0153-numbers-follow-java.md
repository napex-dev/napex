# Numbers behave like the Java types underneath Apex

## Context

Scale, rounding, parsing, formatting and overload choice follow BigDecimal and Java's primitives, not JavaScript numbers.

## Decision

Numeric methods use the Decimal type and pick overloads and rounding modes as recorded, and fields with decimal places are padded to them.

## Consequences

Replacing these with JavaScript Math or toString changes printed values.

## In the code

- `packages/org/src/records/store/number-scale.ts`, `padToScale`: A geolocation's latitude and longitude keep the places they were given (case sobjects/113).
- `packages/apex/values/src/numbers/numbers.ts`, `SYSTEM_COMPARED`: equals and hashCode of a number or a Boolean are System.equals and System.hashCode (case numbers/241). Decimal.equals and Double.equals are equal as numbers across the two types, 1.50 and 1.5 included (case ops/107).
- `packages/apex/interpreter/src/operators/value-semantics.ts`, `systemEquals`: A Double takes what it is compared with as a Double; a Decimal compares the digits (case numbers/154).
- `packages/apex/interpreter/src/operators/ops.ts`, `looseEquals`: Two Doubles are equal as Java's Double.equals has it: a negative zero is no zero (case core/206).
- `packages/apex/values/src/numbers/numbers.ts`, `parseDouble`: Java's Double.parseDouble: it trims the characters up to U+0020 and takes an exponent, `NaN`, `Infinity`, a `d` or `f` suffix and hexadecimal (cases numbers/108, 281).
- `packages/apex/interpreter/src/types/typing.ts`, `cast`: An Object that holds NaN casts to Decimal without an error; every other way from NaN or Infinity to Decimal throws MathException (cases numbers/282, 283).
- `packages/apex/model/src/errors.ts`, `NAN_DECIMAL`: The Decimal that cast gives. It prints as NaN and reading its number throws MathException, so only what carries or prints it answers. Where the org throws uncatchably instead (`String.valueOf`, `d == d`, `Double x = d`, `(Integer) d`, most Math functions), the site says so (cases numbers/284, 286, 288). An SObject field set to it stays a Gap (numbers/287), and so does `JSONGenerator.writeNumber`, where the org answers the whole request with an UNKNOWN_EXCEPTION that no case can hold.
- `packages/apex/values/src/numbers/numbers.ts`, `parseInteger`: A fraction of zeros is allowed: '123.00' and '5.' are 123 and 5 (case numbers/107).
- `packages/apex/values/src/numbers/numbers.ts`, `formatNumber`: Integer.format and the like: the user's locale groups thousands and keeps at most three decimals (case tests/Tst_NumberFormatLocale). A number below zero that rounds to nothing keeps its minus, and a BigDecimal has no negative zero (case numbers/260).
- `packages/apex/values/src/numbers/number-locale.ts`, `STYLES`: What the org wrote for every locale a user can have: the digits, the grouping by thousands or by lakh, the signs with their direction marks, and the words for no number (case tests/Tst_NumberFormatAllLocales).
- `packages/apex/interpreter/src/compile/compile-calls.ts`, `FORMAT_TAKES_NULL_AS_ARGUMENT`: format() of a null Integer or Double says 'Argument cannot be null.', of a null Long or Decimal the usual de-reference text (case numbers/260).
- `packages/apex/values/src/numbers/numbers.ts`, `formatNumber.d`: A Double of 1e15 or more has no fraction, and its exponent form would not group: its whole value is the digits (case tests/Tst_DoubleFormat).
- `packages/apex/values/src/numbers/numbers.ts`, `decimalOfText`: Java's `new BigDecimal(text)`: any digit of the Basic Multilingual Plane, and an exponent as long as the scale stays a 32-bit integer (cases numbers/270-272).
- `packages/apex/values/src/numbers/numbers.ts`, `keptDigits`: `Decimal.valueOf` keeps 33 significant digits, rounded half-even, with an exponent or without one (case numbers/274).
- `packages/apex/values/src/numbers/numbers.ts`, `register.statics.valueOf`: A null that is no String gives null (case numbers/102); a null String throws, in the other overload.
- `packages/apex/values/src/numbers/numbers.ts`, `register.statics.valueOf`: A Double or a Long, an Integer as the Long; no Object and no Decimal (cases numbers/109-111).
- `packages/apex/values/src/numbers/numbers.ts`, `register.statics.round`: Every overload gives an Integer (cases numbers/237, compile/121). A Decimal rounds half to even and keeps the low 32 bits; a Double takes a tie up and throws when no Integer holds the result (case numbers/239). The Double comes first: an Integer or a Long is the Double's.
- `packages/apex/values/src/numbers/numbers.ts`, `rint.impl.rounded`: Math.round takes a tie up; rint takes it to the even integer.
- `packages/apex/values/src/numbers/numbers.ts`, `register.statics.floor`: A Decimal gives a Decimal without a scale; a Double, an Integer or a Long gives a Double (case numbers/112). The Double comes first: the first overload that accepts the value wins, and an Integer or Long is the Double's.
- `packages/apex/values/src/numbers/java-math/fdlibm.ts`: JavaScript's own Math gives another last digit than the org, and not the same one on every machine. Java computes these with fdlibm, which this ports (case numbers/247). Salesforce instances differ on the last digit of `cbrt` and `tanh`: DEU4S and the IND ones answer as fdlibm does, and DEU2S, DEU12S and DEU14S do not. Napex answers as DEU4S (case numbers/250, to be recorded there).
- `packages/apex/values/src/numbers/java-math/intel-libm.ts`: Java computes sin, cos, tan, exp, log and log10 with Intel's LIBM on x86-64. The port is of the BSD-licensed copy in Android's bionic, since OpenJDK's copy is GPL. The order of the additions decides the last digit (case numbers/247).
- `packages/apex/values/src/numbers/java-math/intel-libm.ts`, `largeAngle`: The LIBM reduces an angle past this size in another way, which is not ported.
- `packages/apex/values/src/numbers/numbers.ts`, `documentedMethods`: Every method of Math is built, so an empty list makes any other name the org's compile error (case compile/124).
- `packages/apex/model/src/values.ts`, `formatDouble`: Java writes a Double with at least two digits and takes the nearest two, so the smallest one is 4.9E-324 (case numbers/251).
