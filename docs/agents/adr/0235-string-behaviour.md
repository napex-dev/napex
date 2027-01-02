# String methods reproduce Java and org edge behaviour that cases record

## Context

Null arguments, empty strings, escapes and format patterns behave differently from JavaScript.

## Decision

Each method implements the recorded edge case and raises a gap where the org answer is unknown. Every String method should be backed by a conformance case.

## Consequences

Using a JavaScript built-in in their place silently changes results.

## In the code

- `packages/apex/values/src/strings/string-format.ts`, `fillFormatPattern`: Fills a String.format pattern as ICU MessageFormat does over arguments that are already text, so {0,number} and {0,date} throw whatever the argument was, and a missing argument writes {n} whatever its type. '' is one quote; a quote followed by `{` or `}` opens literal text that runs to the next quote (or the end); any other quote is itself. The whole pattern is parsed before any type is looked at, and named arguments are refused last (strings/252 to 254).
- `packages/apex/values/src/strings/string-format.ts`, `BLANK`: ICU's pattern white space, which the pattern language skips: a no-break space, an em space or U+001C is a name's character, and before a choice's number it is bad syntax (case strings/255).
- `packages/apex/values/src/strings/string-format.ts`, `checkNumberStyle`: The DecimalFormat refusals are the recorded ones: a trailing grouping separator, and a style ending `,,#`. Another style with `,,` or with blanks around a refused one is a Gap.
- `packages/apex/values/src/strings/string-search.ts`, `indexOfIgnoreCase`: A start one past the last place the sought text fits still searches, and finds nothing; the empty text is found at that start.
- `packages/apex/values/src/strings/string-case.ts`, `upperLetter`: Java upper-cases one character to one: where JavaScript gives several, the Greek letters with a subscript iota (U+1F80 to U+1FAF, U+1FB3, U+1FC3, U+1FF3) have their title-case letter and every other keeps itself.
- `packages/apex/values/src/strings/string-case.ts`, `foldCase`: Java compares ignoring case letter by letter, upper then lower, so a fold never changes where a character stands. Only the index searches fold: containsIgnoreCase, equalsIgnoreCase and their like still use toLowerCase, and nothing records them for `İ`.
- `packages/apex/values/src/strings/string-template.ts`, `fill`: `${key}` is replaced by the map's value for the exact key (a missing key is a StringException, a null value reads `null`); `$$` is one `$` and what follows is plain text; `$` without `{`, and a `${` never closed, stay as they are.
- `packages/apex/values/src/strings/string.ts`, `unescapeJava`: Java's unescapeJava: \n \t \r \f \b, \\ \' \", \uXXXX and octal \0 to \377; any other escape keeps only its character.
- `packages/apex/values/src/strings/string.ts`, `nonNull`: A String argument; null throws as the org does, whatever the receiver (cases strings/003, 134).
- `packages/apex/values/src/strings/string.ts`, `split`: Java's String.split: trailing empty strings dropped; a limit keeps the rest in the last part (case strings/001).
- `packages/apex/values/src/strings/string.ts`, `split`: The empty text is one empty part, whatever the pattern and limit (case strings/133).
- `packages/apex/values/src/strings/string.ts`, `stringClasses`: String instance methods. Each one should be backed by a conformance case.
- `packages/apex/values/src/strings/string.ts`, `equals`: A String equals an Id that is its 18-character form, so `'001000000000001'.equals(id)` is true while the 15-character text never equals the 18-character one (case types/254).
- `packages/apex/values/src/strings/string.ts`, `statics.valueOf.impl`: A null value gives null, not 'null' (case strings/008).
- `packages/apex/values/src/strings/string.ts`, `register.statics.format`: Every argument is its String.valueOf text before the pattern is read: no grouping, and no user locale or time zone (strings/250, strings/251, tests/Tst_StringFormatLocale). An argument number above 32767 is a Gap: the org answers 32768 with an uncatchable internal error.
- `packages/apex/values/src/strings/string.ts`, `format.impl.it`: A null list formats like an empty one (case strings/012).
- `packages/apex/values/src/strings/string.ts`, `format.impl.objects`: An object argument is turned into text once, in order, whether or not the pattern uses it (case strings/010).
- `packages/apex/values/src/strings/string.ts`, `register.statics.join`: tests/Tst_Batch: elements as String.valueOf prints them; a null element is an empty string (case strings/008).
- `packages/apex/classes/src/system/sobject-types.ts`, `getSObjectType`: An Id's methods: Ids are held as Strings (case describe/004).
- `packages/apex/values/src/strings/string-index.ts`, `abbreviate`: An empty string answers whatever the width; any other string refuses a width under 4, and under 7 when the offset drops its start (strings/020, 262, 263).
- `packages/apex/values/src/strings/string-index.ts`, `substring`: The start is checked before the end. Only `substring`, `charAt`, `abbreviate` and the code point methods refuse a number out of range; `left`, `right`, `mid`, the pads and the searches clamp it (strings/256 to 264).
- `packages/apex/values/src/strings/string-index.ts`, `offsetByCodePoints`: The org checks the index plus the offset against the length in UTF-16 units. An offset that passes this check and runs past the code points is a Gap: the org answers with an uncatchable internal error.
- `packages/apex/values/src/strings/string-index.ts`, `charOf`: A search for half a surrogate pair, or for a character above U+FFFF, is a Gap: nothing records it.
- `packages/apex/values/src/strings/string.ts`, `register.instance.removeStartIgnoreCase`: The IgnoreCase pair refuses a null argument (case strings/092).
- `packages/apex/values/src/strings/string.ts`, `register.instance.escapeEcmaScript`: strings/030: quotes, backslash and slash get a backslash, `<` and `>` a hex escape, the controls their letter, and a character above 126 `\uXXXX`.
- `packages/apex/values/src/strings/string.ts`, `register.instance.unescapeJava`: strings/011: an unknown escape and a trailing backslash lose the backslash.
- `packages/apex/values/src/strings/string.ts`, `register.instance.startsWith`: types/027 (case-sensitive per the docs; a case-insensitive prefix still needs a case)
- `packages/apex/values/src/strings/string-case.ts`, `lowerCase`: `İ` lowers to a plain `i` under every locale and under none; only `tr`, `az` and `lt` lower their own way (cases strings/238, 239, 241).
- `packages/apex/values/src/strings/string-case.ts`, `upperCase`: only `tr` uppers its own way, and it keeps `ß` as it is; `az` and `lt` upper like every other locale, unlike Java (cases strings/238, 239, 241).
- `packages/apex/values/src/strings/string-case.ts`, `language`: a locale's language is what stands before the first `_` or `-`, in any letter case; any other spelling is an ordinary locale (cases strings/238, 242).
- `packages/apex/classes/src/xml/xml-stream-writer.ts`, `text`: A String argument; null is the NullPointerException naming the argument's position (encoding/020).
