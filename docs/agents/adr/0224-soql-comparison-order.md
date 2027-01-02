# SOQL comparison and ordering follow the org, not JavaScript or Apex equality

## Context

Null, blank text, Ids, date literals, picklists and mixed number types compare in ways particular to SOQL.

## Decision

The query engine has its own equality, negation and order keys, resolves literals once per query, and raises a gap for unrecorded date functions (Gap `<function> of <field>, a <type> field`).

## Consequences

Reusing Apex comparison or recomputing per row would change results or slow large scans.

## In the code

- `packages/org/src/querying/soql/ids.ts`, `idOf`: The 18-character form of an Id text; a literal that is not an Id is `invalid ID field`, a bind that is not one matches nothing.
- `packages/org/src/querying/soql/ids.ts`, `idOf`: A record in a list of IN stands for its Id (case soql/092).
- `packages/org/src/querying/soql/ids.ts`, `checkIdLiterals`: The org refuses an Id literal that is no Id before it reads a row.
- `packages/org/src/querying/soql/ids.ts`, `IDS`: The Ids of a condition, read once: each run of a query makes its conditions anew.
- `packages/org/src/querying/soql/ids.ts`, `checkBindTypes`: The org refuses a record as the single bind of a comparison with an Id or String column, before it reads a row (cases soql/092, soql/093).
- `packages/org/src/querying/soql/ids.ts`, `checkTemporalLiteral`: A date literal for a datetime field, or a datetime literal for a date field, is refused (case soql/246).
- `packages/org/src/querying/soql/date-function.ts`, `checkDateGrouping`: GROUP BY refuses other fields than SELECT and WHERE do, in other words and past every catch (case tests/Tst_DateFunctionForms).
- `packages/org/src/querying/soql/date-function.ts`, `comparedPath`: `DAY_ONLY(convertTimezone(x)) = TODAY` answers as without the conversion, while a bound or written date meets the converted day (case tests/Tst_DateFunctionToday). Other date literals against a converted day are a Gap.
- `packages/org/src/querying/soql/errors.ts`, `uncatchable`: an error of grouping or ordering escapes every catch where the list is taken as a value, and is a QueryException to a for loop over `Database.query` (case soql/580).
- `packages/org/src/querying/soql/date-function.ts`, `dateFunctionValue`: A fiscal year that starts in January is the calendar year (case soql/245); another start is not recorded (Gap `FISCAL_... with a fiscal year that does not start in January`).
- `packages/org/src/querying/ordering/order.ts`, `picklistKey`: The sort key of a value under ORDER BY: for a picklist field its place in the picklist, then, after every listed value, the values it does not list in code point order (a stage written 'Won' or 'Lost' that the picklist lacks), an inactive value among them (case soql/479); the value itself for any other field. Null stays null.
- `packages/org/src/querying/ordering/order.ts`, `picklistKey`: The RowCause of a share table sorts Manual before Owner, though the describe of a standard share table lists Owner first (cases tests/Tst_StdShareRows, dml/146).
- `packages/org/src/querying/ordering/order.ts`, `picklistKey.unlisted`: Query strings compare without regard to case; the code points in hex give the order the org uses here ('Zed' before 'beta').
- `packages/org/src/querying/soql/date-literals.ts`, `ranges`: Each literal belongs to one query. Resolve local midnight once, even when scanning many rows.
- `packages/org/src/querying/soql/date-literals.ts`, `spanOf`: The day numbers a literal spans: calendar days, months, quarters and years, and the user's locale's weeks (case soql/159).
- `packages/org/src/querying/soql/date-literals.ts`, `periodLiteral`: A relative date literal: a span of the running user's days. A Date compares with the span, a Datetime with its start and end in the user's zone (case soql/150).
- `packages/org/src/querying/soql/filter.ts`, `test`: A blank text is below every text (case soql/215); a blank number is neither below nor above.
- `packages/org/src/querying/soql/filter.ts`, `negationOf`: `NOT c` as the org reads it: the negation goes down to each comparison, and an ordering turns into the opposite one, which a blank number does not meet either (case soql/215). Null for a comparison whose negation is the plain complement.
- `packages/org/src/querying/soql/filter.ts`, `joinedParents`: A missing parent gives its fields no value, and a comparison either joins that parent, which drops the record, or does not. It joins when no value does not meet it, and also, though no value meets them, for EXCLUDES without a blank in its list and for NOT LIKE a null pattern. NOT INCLUDES, NOT EXCLUDES and a list with a blank join nothing. NOT is pushed down to the comparisons first; then AND joins every parent its sides join, OR only those that all its sides join (cases soql/562, 564, 565, 581-583, 588).
- `packages/org/src/querying/soql/multi-picklist.ts`, `meets`: NOT is not the complement of INCLUDES or EXCLUDES: an empty field meets neither INCLUDES ('Red') nor its NOT. A blank value asks for an empty field (cases soql/560, 563).
- `packages/org/src/querying/soql/multi-picklist.ts`, `askedEntries`: An entry the org does not know is left out of its value, and a value left with none counts as not written, which is not the same as a blank (case workflow/020).
- `packages/org/src/records/run/picklist-entries.ts`, `entryKnowledge`: The org knows an entry of the value set, and one a save put in that field, though the save was rolled back or the record since deleted (cases workflow/020, soql/566). In a later transaction, when the record itself was refused, and for an inactive value it raises the Gap `INCLUDES or EXCLUDES with a value the picklist does not define, which a record held or tried to hold before`.
- `packages/org/src/querying/soql/filter.ts`, `equal`: SOQL equality: text ignores case (case soql/003), numbers compare by value, null equals null and the empty text (case soql/155).
- `packages/org/src/querying/ordering/order.ts`, `compareKnown`: Datetimes compare by the second, as they are stored (case dates/114).
- `packages/org/src/querying/ordering/order.ts`, `compareKnown`: A Decimal against a Double compares the decimal digits, not the two as Doubles (case numbers/155).
- `packages/org/src/querying/ordering/order.ts`, `orderCompare`: Nulls first unless NULLS LAST, whatever the direction (case soql/018).
- `packages/org/src/querying/ordering/order.ts`, `idOrderKey`: Text compares without case, Ids with it (case tests/Tst_S83IdOrder: ORDER BY, `<` `>`, keyset pages, MIN and HAVING). A key of code points lets Ids run through the comparison that folds case.
