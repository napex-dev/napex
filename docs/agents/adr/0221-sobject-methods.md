# SObject methods distinguish a field that is set, set to null, and only queried

## Context

Equality, hashCode, isSet, put, addError, clone and getSObjects each treat null and unqueried fields differently in the org.

## Decision

The SObject state keeps set and queried fields apart, and each method follows the recorded behaviour, including overload order.

## Consequences

Collapsing null and absent, or reordering overloads, changes results cases record.

## In the code

- `packages/apex/values/src/select-option.ts`, `selectOptionValue`: The value of a SelectOption, undefined for any other value: a list of them sorts by it (case types/061).
- `packages/apex/classes/src/sobjects/sobject-children.ts`, `childRecords`: `record.getSObjects('Children__r')`: the child list a subquery filled. A name that is no child relationship of the object is refused, and so is a relationship a queried row did not select (case soql/100); a new record has none: null.
- `packages/apex/classes/src/sobjects/sobject-children.ts`, `childRecords.found`: A subquery that found no children leaves nothing for getSObjects to return: null (case soql/144), where the property is an empty list.
- `packages/apex/classes/src/sobjects/sobject-errors.ts`, `addRecordError`: Outside a trigger, the error is also a message of the page (case tests/Tst_AddErrorOnPage).
- `packages/apex/classes/src/sobjects/sobject-errors.ts`, `errorFieldNamed`: The field a name stands for, case-insensitively, on this record's type: no field at all for null (case sobjects/123). A relationship path is not a field.
- `packages/apex/classes/src/sobjects/sobject-errors.ts`, `putParentRecord`: Returns the parent record the relationship held before (case sobjects/062).
- `packages/apex/classes/src/sobjects/sobject.ts`, `field`: The field a name or token denotes. A token of another object is refused, except by isSet, which looks the name up on this record (case sobjects/126).
- `packages/apex/classes/src/sobjects/sobject.ts`, `field`: get(null) on an aggregate row (case soql/052).
- `packages/apex/classes/src/sobjects/sobject.ts`, `setFields`: The fields equality compares: those set, null included, since a record with a field set to null differs from one without it (case sobjects/124). A field a query selected and found null does not count, so records of one row that selected different null fields are equal; nor does a null Id, which a record that was never saved has either way (Nebula Logger's settings tests compare newSObject(null, true) with a copy that had its Id cleared).
- `packages/apex/classes/src/sobjects/sobject.ts`, `sameValue`: Field values compare as equals() does: Strings case-sensitively (case sobjects/017).
- `packages/apex/classes/src/sobjects/sobject.ts`, `register.instance.isSet`: A field set to null is set (case describe/003); so is a field a query selected, whatever its value (case soql/142).
- `packages/apex/classes/src/sobjects/sobject.ts`, `register.instance.put`: Returns the value the field had (case sobjects/030); checks and converts the value (sobjects/042-046).
- `packages/apex/classes/src/sobjects/sobject.ts`, `register.instance.setOptions`: A DML statement ignores optAllOrNone: it still throws (case dml/300). allowFieldTruncation is kept for the save (case dml/310).
- `packages/apex/classes/src/sobjects/sobject.ts`, `register.instance.addError`: The record is not saved; DML reports FIELD_CUSTOM_VALIDATION_EXCEPTION (cases triggers/006-008, 017). A trigger's read-only records take errors too.
- `packages/apex/classes/src/sobjects/sobject.ts`, `register.instance.addError`: First, so a null cast to String chooses it over the Boolean and SObjectField overloads, which accept a null (case sobjects/123).
- `packages/apex/classes/src/sobjects/sobject.ts`, `register.instance.toString`: `Account:{Name=x, NumberOfEmployees=12}`: fields in the order first set; parent records are not printed (cases sobjects/001, 018).
- `packages/apex/classes/src/sobjects/sobject.ts`, `instance.hashCode.impl`: Order-independent, as equals() is: the sum over the set fields of the name's hash xor the value's. The object's name is no part of it, so two empty records of any object hash to 0 (case core/198).
- `packages/apex/classes/src/sobjects/sobject.ts`, `register.instance.toString`: Debug prints the SObject's name (case sobjects/021).
