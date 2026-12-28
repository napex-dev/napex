# Coverage probes reproduce which lines the org counts and covers

## Context

The org's coverage follows its compiler's output, not the source's apparent structure.

## Decision

A walk of the syntax tree decides which lines count and which node covers each, and the compiled code places probes before or after evaluation accordingly. Auto properties are counted when read or written.

## Consequences

Moving a probe or adding a node kind without saying which lines count changes coverage figures.

## In the code

- `packages/apex/interpreter/src/compile/compile-assign.ts`, `assignCode.rhs`: Coverage: a plain `=` stores into the target after the value, `op=` loads it before.
- `packages/apex/interpreter/src/compile/compile-assign.ts`, `memberWriter`: A coverage run writes an auto property through writeProperty, which counts it.
- `packages/apex/interpreter/src/compile/compile-calls.ts`, `callCode.args`: Coverage: the name's line runs after the arguments; every way of calling evaluates them last.
- `packages/apex/interpreter/src/compile/compile-names.ts`, `valueDot.read`: Coverage: the member's line runs once there is something to read it from.
- `packages/apex/interpreter/src/compile/compile-names.ts`, `memberReader`: A coverage run reads an auto property through readProperty, which counts it.
- `packages/apex/interpreter/src/compile/compile-statements.ts`, `probedStmt`: Coverage: a statement whose line runs before anything of it; the others probe where their line's code runs.
- `packages/apex/interpreter/src/compile/compile-statements.ts`, `localVar.vars.hit`: Coverage: the name is stored after its value, also the null of a declaration without one.
- `packages/apex/interpreter/src/compile/compile-statements.ts`, `whileStmt.body`: Coverage: the keyword's line is covered once the body has run.
- `packages/apex/interpreter/src/compile/compile-statements.ts`, `forEach.iterable`: Coverage: the keyword and the variable's name run once there is something to loop over.
- `packages/apex/interpreter/src/compile/compile-statements.ts`, `switchStmt.whens.hits`: Coverage: each value's line is covered when it is compared, so those after the match are not.
- `packages/apex/interpreter/src/coverage/coverage-lines.ts`, `loopVariable`: The node a for-each loop variable's name is marked by. The name has no node of its own, and the loop's node already stands for the keyword's line, so its TypeRef, written beside the name, stands for the name.
- `packages/apex/interpreter/src/coverage/coverage-lines.ts`, `isStringConstant`: A `static final String` set to one literal, which the compiler keeps as a constant: none of its lines count.
- `packages/apex/interpreter/src/coverage/coverage-lines.ts`, `Walk`: One walk of a syntax tree. A line counts where `mark` or `count` names it; the run covers it through the nodes `mark` names, so a line only ever `count`ed is never covered.
- `packages/apex/interpreter/src/coverage/coverage-lines.ts`, `Walk.classDecl`: No mark: the run hits a property when it reads or writes it (propertySpot).
- `packages/apex/interpreter/src/coverage/coverage-lines.ts`, `Walk.entered`: The block of a loop or a catch clause counts on the line of its `{`; a loop written without a body has none.
- `packages/apex/interpreter/src/coverage/coverage-lines.ts`, `Walk.statement`: `else if` has no line of its own.
- `packages/apex/interpreter/src/coverage/coverage-lines.ts`, `Walk.expr`: Of the operators only `!` has code of its own.
- `packages/apex/interpreter/src/coverage/coverage-lines.ts`, `Walk.creation`: `new Account(Name = 'x')`: the names are fields, so only the values are code.
- `packages/apex/interpreter/src/coverage/coverage-lines.ts`, `Walk.binary`: The compiler joins a string literal to the one before it.
- `packages/apex/interpreter/src/coverage/coverage-lines.ts`, `Walk.assign`: `v += 1` of an Integer local becomes one increment: the `1` is part of it and runs nothing of its own.
- `packages/apex/interpreter/src/coverage/coverage-lines.ts`, `linesThatCount`: The lines of a .cls or .trigger file that count towards coverage, ascending: none for a test class. `file` is the name the source is loaded under. Throws ApexSyntaxError on parse errors.
- `packages/apex/interpreter/src/compile/compile-database.ts`, `dmlStmt.hit`: Coverage: the verb's line runs after the statement's values.
- `packages/apex/interpreter/src/calls/members.ts`, `counted`: An auto property's storage, reached past `readProperty`: a coverage run still counts the property as hit.
- `packages/apex/interpreter/src/coverage/probes.ts`, `chainProbe`: The probe of a name, `.field` or call with the names it is written after: in `Outer.Inner.value` or `String.valueOf(1)` the leading names are types, which nothing evaluates.
- `packages/apex/interpreter/src/coverage/probes.ts`, `probedExpr`: The probe of an expression whose line is its own code's: a value's after it, `new` before what it is given. The other expressions with a line probe inside their compiled form, at the point the line runs.
- `packages/apex/interpreter/src/coverage/coverage-probes.test.ts`, `INCREMENT_ONE`: The `1` of an increment on a line of its own: it counts and the org never covers it (cases coverage/CovLines, CovWords).
- `packages/apex/interpreter/src/coverage/coverage-probes.test.ts`, `unasked`: Also node by node: a line shared with a probed node would hide one that is not.
