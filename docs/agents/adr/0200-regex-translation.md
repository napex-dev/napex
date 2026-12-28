# Java regular expressions are translated to JavaScript, and what cannot be matched faithfully is a gap

## Context

Java and JavaScript differ in line terminators, class set operations, group captures on repeats, case-insensitive matching and split.

## Decision

A translator rewrites the pattern, retranslating with the v flag when nested classes or && need it, and raises a gap where JavaScript would read a capture or character differently.

## Consequences

A change to the emitted source must stay valid with and without the u and v flags and keep Java group numbering.

## In the code

- `packages/apex/values/src/regex/regex-replace.ts`, `hitOf`: Reading a group that may differ from Java's is a gap; the whole match (group 0) is not.
- `packages/apex/values/src/regex/regex-case.ts`, `otherCases`: Java folds ASCII only, or its own Unicode way under `(?u)`, and JS `i` does neither, so a literal becomes a class of its cases and the `i` flag stays off. A `(?u)` family of more than two characters is listed only once recorded (cases regex/157, 162).
- `packages/apex/values/src/regex/regex-case.ts`, `checkCase`: A backreference cannot be written as a class, so it keeps `(?i:...)`, and text JS would fold differently from Java is a gap.
- `packages/apex/values/src/regex/regex-replace.ts`, `expandReplacement.n`: Java reads the first digit, then more digits while the number is still a group.
- `packages/apex/values/src/regex/regex-syntax.ts`, `TERMINATORS`: Line terminators other than \n, which Java's `.` and `$` also know.
- `packages/apex/values/src/regex/regex-syntax.ts`, `lit`: A literal character as JS regex source that is valid with and without the `u` flag.
- `packages/apex/values/src/regex/regex-translate.ts`, `run.escape`: a nested class, which the v flag has (case regex/011)
- `packages/apex/values/src/regex/regex-translate.ts`, `run.escape.n`: The first digit, then more while the number is still a group that exists.
- `packages/apex/values/src/regex/regex-translate.ts`, `run.charClass`: A \[...\] class. Nested classes and && need the `v` flag, so the whole pattern is translated again with it.
- `packages/apex/values/src/regex/regex-translate.ts`, `run.charClass.parts`: Operands of && are classes of their own in JS.
- `packages/apex/values/src/regex/regex-translate.ts`, `run.popScope`: JS clears a group's captures on each repeat; Java keeps the last ones.
- `packages/apex/values/src/regex/regex-translate.ts`, `run.end`: A quantifier after \Q..\E binds to the last character only.
- `packages/apex/values/src/regex/regex-translate.ts`, `run`: A flag set mid-pattern runs to the end of the group, past the alternation.
- `packages/apex/values/src/regex/regex-translate.ts`, `run`: A backreference reads a capture, so it cannot take a loose one.
- `packages/apex/values/src/regex/regex-types.ts`, `Translated.looseCaptures`: A repeated group with an optional or alternative capture: the match is Java's, what its groups hold may not be (case regex/072).
- `packages/apex/values/src/regex/regex.ts`, `regexClasses.register.split`: A zero-width match at the start never makes an empty leading part, and none at the end splits.
- `packages/apex/values/src/regex/regex.ts`, `regexClasses.register.again`: Fluent Matcher methods return a new object over the same state; `==` on it is false, as in the org.
- `packages/apex/values/src/regex/regex-translate.ts`, `splitsPairs`: Without the `u` flag JS reads a character above U+FFFF as two, so `.`, a negated class and a quantified astral literal stop on such text under `(?i)` (case regex/161). Empty matches split a pair in the org too (case regex/160).
