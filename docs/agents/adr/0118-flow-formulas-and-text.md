# Flow formulas and templates read values through the formula engine and write numbers as the org does

## Context

A formula can read records that Get Records stored, parent fields of $Record and polymorphic lookups.

## Decision

The stored records are passed to the engine as elements, and relationship paths, including Owner:User, are read as a formula field reads them. Numbers written into text lose the zeros their scale adds.

## Consequences

Reading these paths directly from the record would miss the lookup rules.

## In the code

- `packages/flow/src/resources/resources.ts`, `lookupsRead`: The Get Records elements a formula reads a field of (`{!Get_X.Id}`, also through the formulas it names), with the slot each stored its result in. The formula reads the record each found, or blanks when it found none.
- `packages/flow/src/resources/resources.ts`, `compileRelationshipRead`: A field of `$Record`'s parent (`$Record.Parent__r.Name`), read as a formula field reads it: the engine follows the lookup. The result type is the field's, found by walking the schema along the path; a path the schema does not give raises its gap.
- `packages/flow/src/resources/resources.ts`, `compileRelationshipRead.expression`: A polymorphic lookup names the object it is read as, `Owner:User`: the type must be one the lookup points to (case triggers/053); the formula engine reads that form itself.
- `packages/flow/src/resources/resources.ts`, `compileRelationshipRead`: The same read starts at the record a Get Records stored under its own name. It follows the lookup Id the record holds in the interview and reads the parent as it is then, at no query (case triggers/068, 069): it is null when no record was found or the lookup is empty, a checkbox too, and faults when `queriedFields` left the lookup out.
- `packages/flow/src/resources/resources.ts`, `compileRelationshipRead.type`: A checkbox across two lookups reads null when either lookup is empty or no record was found, so the last lookup's `Id` is read first (case triggers/070); across three it is a Gap. A polymorphic lookup of a got record (`Owner:User`) is Gap `a polymorphic lookup of <element>`. The path is walked in the schema before the record is looked for, so an unrecorded one is a Gap with no record found too.
- `packages/flow/src/resources/converted-text.ts`, `originOf`: The text of a number in a text field depends on where the number came from. A variable or a formula writes it at its own scale, rounded half up, and a Currency with `$`; a record field or a literal writes three decimals at most, rounded half even, with no zeros at the end and no `$` (flow questions of #183). From anywhere else, such as a constant or an output of an action, it is a gap.
- `packages/flow/src/resources/converted-text.ts`, `SPELLINGS`: The locales asked. The separators, the date and the time follow the locale, the name of the month follows the language, and a Currency variable reads `$1,234,567.50` for every user of a USD org. Any other locale is a gap.
- `packages/flow/src/resources/converted-text.ts`, `MONTHS`: The names in Danish, German and French; `en_US` has the English ones. Any other language is a gap where the locale writes a name.
- `packages/flow/src/resources/converted-text.ts`, `STANDARD_TIMES`: In year 999 the org counts Los Angeles as 8 hours behind GMT and not by its local mean time. One zone and one year do not tell the rule, so a moment before 1900 is a gap.
- `packages/flow/src/resources/calculation.ts`, `compileCalculation`: Adding nothing to a text field leaves its text, and makes an empty field the empty text. An Add to a text variable takes the text of a record field's number or date; one from anywhere else stops (Gap `assignment operator Add on <variable>`, flow questions of #183).
- `packages/flow/src/resources/references.ts`, `compileParentRead`: A record variable's parent (`vFrom.Account.Name`) is the one Apex set or queried on the record, or else the one its lookup names (flow questions of #183 and #189). With no parent the answer depends on the Id of the record: one without an Id gives null, a saved one fails with `hasn't been set or assigned`. A field that is no text, of a parent that was queried or named by its Id, is a gap, and so is a second lookup. An empty checkbox of a parent writes nothing to a text and is a gap elsewhere.
- `packages/flow/src/resources/converted-text.ts`, `HALVES`: AM and PM follow the locale and the language together: `en_IN` writes `am` in English and `AM` in Danish. Each pair holds only the halves a recording shows, and the others are gaps (flow questions Q_U_Oct and Q_U_May of #183).
- `packages/flow/src/resources/converted-text.ts`, `formulaNumber`: A Currency formula that rounds a negative number to zero writes `$0.00`, where a variable writes `-$0.00` (flow questions Q_U_Formula and P_NegCur of #183). A Number formula that does is a gap.
- `packages/flow/src/resources/converted-text.ts`, `heldByVariable`: A number, a date or a checkbox assigned to a text variable, or given to one of a subflow, becomes text there and then, so a later condition compares the text (flow questions Q_Text of #183). Given to a Picklist variable it is a gap.
- `packages/flow/src/elements/records/assigned-fields.ts`, `compileAssignedFields`: A number, a checkbox, a date or a date/time written in a Create Records element, or an Update Records element with filters, for a text field leaves the field empty. In an update of `$Record` before the save it is written as text, as an Assignment does (flow questions Q_Create, Q_Update and Q_Before of #183). In an update of `$Record` after the save it is a gap.
- `packages/flow/src/resources/converted-text.ts`, `UNSET_CHECKBOX`: A checkbox that is not set reads false in a condition, and writes nothing to a text field.
- `packages/flow/src/resources/resources.ts`, `dateText`: A Date in a text template is written in the running user's locale, recorded for `en_US` and `da_DK` with the language `en_US`; any other is a Gap (cases dml/1167, 1168).
- `packages/flow/src/resources/resources.ts`, `plain`: A number field as the org writes it into a text: without the zeros its scale adds (case dml/172).
- `packages/flow/src/resources/resources.ts`, `variableText`: A Number variable is written at the scale of the variable, with commas: 10,000,000.00, and -0.00 for a small negative (cases core/229-232). Unrecorded, each a gap (Gap `the variable <variable> in a text template, <reason>`): a Currency variable, one with no scale, a number halfway between two of its scale whose rounding half up and half even differ, and a separator for a user outside `en_US`.
