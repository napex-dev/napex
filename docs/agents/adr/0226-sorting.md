# List.sort follows the org order and its order of compare calls

## Context

The org sorts SObjects, SelectOptions, temporal values and Comparables each their own way, and a test can observe the calls a Comparator receives.

## Decision

Short lists are insertion sorted from the right and SObjects compare by Name, standard then custom fields, without the Id.

## Consequences

Replacing this with the built-in sort changes observable call order and results.

## In the code

- `packages/apex/values/src/collections/sort-references.ts`, `sortReferences`: SelectOptions order by their value, whatever the labels (case types/061).
- `packages/apex/values/src/collections/sort-references.ts`, `sortTemporal`: Dates, Datetimes and Times sort by value, nulls first; a list mixing kinds, or a temporal with anything else, stays as it is (collections/102, 103, 106).
- `packages/apex/values/src/collections/sort-sobjects.ts`, `compareSObjects`: The row's own Id is not compared (case collections/142); a lookup is, character by character (case tests/Tst_S83SObjectSort).
- `packages/apex/values/src/collections/sort-sobjects.ts`, `compareFieldValues`: A field not set and a null one come first, then false before true, numbers and times by amount, text by its characters' codes, whatever a picklist lists.
- `packages/apex/values/src/collections/sort.ts`, `INSERTION_BELOW`: compare() is called in the order of Java's legacy merge sort: insertion sort below this length, and a merge is skipped where the halves are already in order (cases stubs/013, tests/Tst_Q90Text).
- `packages/apex/values/src/collections/sort.ts`, `sortByComparator`: Sorts `items` in place by a user's `Comparator`, stably. A short list is insertion sorted from the right: each element moves left while `compare(earlier, element) > 0`, the earlier one as first argument. A longer list is merge sorted in the same order as the org calls compare() (case tests/Tst_Q90Text). A compare() that returns null fails the sort; one that throws fails it with its error.
