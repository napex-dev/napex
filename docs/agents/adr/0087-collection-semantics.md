# List, Set and Map reproduce Apex equality, order and mutation rules, not JavaScript's

## Context

Apex compares Strings by case, Decimals by scale and objects by equals, iterates in insertion order but prints sorted, and throws on modification during a loop. Read-only and case-insensitive maps come from describes and settings.

## Decision

A custom hash store with Apex equality backs Set and Map, and each special behaviour is a flag on the collection state. The interpreter reaches collections only through protocols such as iterator, get, set, add and put.

## Consequences

Replacing these with native JavaScript Set, Map or array behaviour changes observable results. Changes whose effect the org has not shown stay Gaps.

## In the code

- `packages/apex/values/src/collections/collection-order.ts`, `printOrder`: The order Sets and Maps print their keys in. Iteration follows insertion order, but printing sorts (collections/011, 012, 023): null first, then numbers by value, Strings by UTF-16 code unit, false before true. Objects keep insertion order.
- `packages/apex/values/src/collections/collections-by-id.ts`, `putRecordsById`: putAll(List): each record replaces the entry of its Id. Unlike the Map constructor, duplicates replace and a null Id is a key like any other (case collections/043). Returns whether a record had a null Id.
- `packages/apex/values/src/collections/collections-by-id.ts`, `putRecordsByIdText`: the same for a map with String keys, where the key is the 18-character Id as text, found only by that exact text (case collections/230). A published platform event stops (Gap `Map<String, X>.putAll(List) with a published platform event`).
- `packages/apex/values/src/collections/collections-deep-clone.ts`, `deepCloneValues`: Map.deepClone: keys kept, each value a deep copy that keeps its Id; the org's overload takes no flags.
- `packages/apex/values/src/collections/collections-store.ts`, `sameValue`: Apex `equals()` semantics, used for Set and Map keys and for List contains, indexOf and equality. Unlike `==`, Strings compare case-sensitively (cases collections/014, 019) and Decimals compare with their scale: 1.0 and 1.00 are two Set elements (collections/023). Objects go through their `equals()`, called on `a` (collections/016); List contains and indexOf pass the element as `a` (collections/224). A null searched for is handed to the element's own `equals`, and a null element matches only a null, asking nothing (collections/225). An element of another type than the value searched for matches only through an `equals()` of its own, and a Date and a Datetime never match (collections/226).
- `packages/apex/values/src/collections/collections-store.ts`, `HashStore`: A hash table that iterates in insertion order. Lookups hash the probe key, then call `probe.equals(existing)` on each entry with the same hash, as the org does (collections/016). Replacing a value keeps the entry's position.
- `packages/apex/values/src/collections/collections.ts`: List, Set and Map as native classes (docs/explanation/design/language.md). The interpreter reaches them only through protocols: for-each calls iterator(), `xs[i]` calls get/set, and collection creators call add/put.
- `packages/apex/values/src/collections/collections.ts`, `SetState.keysOf`: Set when this Set is a Map's keySet(): a live view of the Map's keys (collections/021).
- `packages/apex/values/src/collections/collections.ts`, `SetState`: changes made through this keySet(): a loop over it stops on these, not on the Map's own (collections/121)
- `packages/apex/values/src/collections/collections.ts`, `MapState.readOnly`: getPopulatedFieldsAsMap(): changes throw (case sobjects/051).
- `packages/apex/values/src/collections/collections.ts`, `MapState.unrecordedWrites`: A Map whose put, remove and clear the org's behaviour is not recorded for (Schema.getGlobalDescribe()): changing it is a gap named by this text (Gap `changing <map>, which no recording shows`).
- `packages/apex/values/src/collections/collections.ts`, `MapState.fold`: A describe's getMap(): String keys compare ignoring case (case describe/012).
- `packages/apex/values/src/collections/collections.ts`, `MapState.nullKeyHidden`: putAll(List) stored a record with a null Id in a map with Id keys: the org counts the entry, but containsKey(null) is false and get(null) null until keySet() or values() runs, or put(null, x) is called (cases collections/043, 100, 101). A map with String keys shows its null key at once (collections/231, 232).
- `packages/apex/values/src/collections/collections.ts`, `foldedMap`: A Map of Strings that compare ignoring case, as a describe's getMap() is (case describe/012), and read-only. With `unrecordedWrites` the Map is not known to be read-only: a change is a NotImplementedError naming it.
- `packages/apex/values/src/collections/collections.ts`, `writableMap`: The Map's state, for a change: a read-only Map throws without a line, as a keySet() does (sobjects/051).
- `packages/apex/values/src/collections/collections.ts`, `cloneCollection`: A describe's Map goes on comparing its keys ignoring case (case describe/244).
- `packages/apex/values/src/collections/collections.ts`, `readOnlyCollection`: Reported without a line (sobjects/051); no catch clause catches it (cases metadata/011-013). A test result gives it "External entry point" for a stack trace, for the maps of getRequests(), getPopulatedFieldsAsMap() and getAll() of custom metadata and list settings, and for the keySet() of a describe's and of a written Map (cases tests/Tst_ContinuationMany mapPut and mapRemove, tests/Tst_ContinuationReadOnly).
- `packages/apex/values/src/collections/collections.ts`, `iterate`: Iterates a snapshot; any step after a structural change throws, the add or remove itself succeeds (collections/009, 026, 027). Unlike Java, removing so that the loop would end early still throws (027).
- `packages/apex/values/src/collections/collections.ts`, `checkStore`: A List of one SObject type refuses an SObject of another, even through a List\<SObject> variable (types/038). The element's own object name is taken as it is, and Apex's instanceof answers for the other spellings: a written `Schema.Address` element type is held as `Address`, which instanceof reads as the system class (case types/201).
- `packages/apex/values/src/collections/collections.ts`, `listMethods.add.impl`: Inserting at size() is out of bounds too (collections/024).
- `packages/apex/values/src/collections/collections.ts`, `listMethods.sort.impl`: Refs: SObjects, Comparable objects, and the error for the rest (cases objects/030, version/004, collections/042).
- `packages/apex/values/src/collections/collections.ts`, `listMethods.sort.impl`: Mixed types stay in place, whatever the order (collections/106).
- `packages/apex/values/src/collections/collections.ts`, `setSource`: A Set\<Id> built from texts holds their 18-character Ids, and refuses one that is no Id (case types/151).
- `packages/apex/values/src/collections/collections.ts`, `writableSet`: A Set for removing from: the keySet() of a read-only Map is read-only too (case sobjects/051).
- `packages/apex/values/src/collections/collections.ts`, `addToSet`: The org reports this one without a line: "External entry point" (collections/028).
- `packages/apex/values/src/collections/collections.ts`, `mapConstructors`: new Map\<Id, X>(List\<X>): keyed by each record's Id (cases collections/035-037). Map\<String, X> keys by the Id read as text, and an aggregate row's Id is its column aliased Id (cases collections/110-113).
- `packages/apex/values/src/collections/collections.ts`, `collectionsClasses.register.copyList`: Copies for async jobs (ProgramPort.copy): a Map's keySet() view becomes a plain Set, as serialization makes it.
- `packages/apex/values/src/collections/collections.ts`, `listText`: A list as text: the org shows the first 10 elements, then `...` (case sobjects/111).
