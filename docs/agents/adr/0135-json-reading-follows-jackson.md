# JSON reading reproduces Jackson's positions, laziness and error messages

## Context

The org parses JSON with Jackson, and its error messages carry locations computed in Jackson's own way.

## Decision

A hand-written reader and token stream report errors where the org does, including late errors for strings and containers. A message that is not recorded is a Gap (Gaps `a shape error at this value`, `a shape error in JSON of several lines`).

## Consequences

A standard JSON parser cannot replace them. Column arithmetic that looks wrong is the recorded behaviour.

## In the code

- `packages/apex/values/src/json/json-errors.ts`, `Reading`: The text being read and how deep it is: Jackson words a location in a root-level value differently from one inside a container.
- `packages/apex/values/src/json/json-errors.ts`, `eofColumn`: The column the org reports at the end of the text: twice its length plus one, three times when a number was being read.
- `packages/apex/values/src/json/json-errors.ts`, `failToken`: A word that runs on as an identifier; Jackson names all of it and stands after it.
- `packages/apex/values/src/json/json-errors.ts`, `failPlus`: A `+` where a number would start: Jackson reads on to the next character and finds no digit after a minus sign.
- `packages/apex/values/src/json/json-lexer.ts`, `Token.error`: A string's malformed rest: the org reports it when the parser moves on or reads the text.
- `packages/apex/values/src/json/json-lexer.ts`, `Lexer.eof`: Reaching the end of the text: the org counts the column as twice the length plus one.
- `packages/apex/values/src/json/json-lexer.ts`, `Lexer.clear`: clearCurrentToken. Clearing a field name drops the value read ahead with it (case jsonstream/009), which is recorded for a number or literal only.
- `packages/apex/values/src/json/json-lexer.ts`, `Lexer.inObject`: The value after a name is read before the name is reported: a bad literal or number stops there.
- `packages/apex/values/src/json/json-lexer.ts`, `Lexer.number.at`: The reader stands where the scan stopped when it reports.
- `packages/apex/values/src/json/json-lexer.ts`, `Lexer.string`: A string from its opening quote. A malformed one is a token with an `error`, as the org reports it late.
- `packages/apex/classes/src/json/json-parser.ts`, `TOKENS`: In the order the org lists them (case jsonstream/007).
- `packages/apex/values/src/json/json-read.ts`, `at`: Jackson's location: 1-based line, and the column after the character read.
- `packages/apex/values/src/json/json-read.ts`, `parse`: `forType`: the text is read into a type, which words the empty-input error with a capital (cases json/005, 020) and reads lazily: text that goes wrong inside an object or array is an error the typed reader reaches only after the values before it (case json/026), so those containers carry it as `fail`.
- `packages/apex/values/src/json/json-read.ts`, `parse.numberEnded`: Where the last number or literal ended: the org counts the end of the text differently after one.
- `packages/apex/values/src/json/json-read.ts`, `parse.sep`: The last `{`, `[` or `,` read: what a value's shape error is located by (case json/014).
- `packages/apex/values/src/json/json-read.ts`, `parse`: Text after the value is ignored (cases json/024, 026, 027).
- `packages/apex/values/src/json/json-read.ts`, `parse`: The containers still open hold what was read of them: each the last value of the one around it.
