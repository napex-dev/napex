# JSON is written with the org's member names, ordering and omissions

## Context

The org's serializer orders members and omits values in ways that differ by kind of value.

## Decision

Maps, class fields, SObjects, DML results and metadata data classes each build their nodes in the recorded order, and JSONGenerator follows Jackson's writer.

## Consequences

Sorting keys or using JSON.stringify would change output that tests compare as text.

## In the code

- `packages/apex/classes/src/flows/invocable-results.ts`, `invocableNode`: The JSON of an Error (case core/049): `message` then `code`, as a class's fields are written. A Result is unrecorded (Gap `JSON.serialize of a Invocable.Action.Result`).
- `packages/apex/classes/src/json/json-dml-options.ts`, `MEMBERS`: The JSON members of each type, in the order the org writes them: \[JSON name, Apex field\]. A name without a field (LocalizeErrors) is always null.
- `packages/apex/classes/src/json/json-generator.ts`, `writable`: The org fails here with an unrecoverable system error whose text is random (cases jsonstream/015).
- `packages/apex/classes/src/json/json-generator.ts`, `decimalText`: Java's BigDecimal.toString: scientific once the exponent is below -6 (case jsonstream/003).
- `packages/apex/classes/src/json/json-generator.ts`, `objectNode`: What writeObject writes for a value: JSON.serialize's tree, with a top-level Map in insertion order, and a Datetime as `+0000` where it is the value itself or directly in a List, Set or Map that is the value. Deeper, and in a field of an Apex class, it ends in `Z` (case json/156).
- `packages/apex/classes/src/json/json-generator.ts`, `objectNode`: JSON.serialize lists a Map's entries newest first; writeObject's top level lists them as put (case jsonstream/018).
- `packages/apex/classes/src/json/json.ts`, `API_VERSION`: The API version in an SObject's `attributes.url` (case json/003): the scratch org's.
- `packages/apex/classes/src/json/json.ts`, `objectNode.ordered`: Reverse insertion order (cases json/001, 010). A generator writes the root Map in insertion order, and the walk follows the order written, which decides where a cycle stops it (case jsonstream/021).
- `packages/apex/classes/src/json/json.ts`, `objectNode.entries`: Superclass fields first, each class's in reverse alphabetical order (cases json/002, 011).
- `packages/apex/classes/src/json/json.ts`, `valueNode.collection`: A List, Set or Map at the root is not counted as open, so a cycle through it stops one step later, at its second occurrence below the root (cases json/132, 134, jsonstream/020).
- `packages/apex/classes/src/json/json.ts`, `CUT`: A generator has written everything up to the repeated value when it throws, field name included, so the walk hands back the partial tree with this marker (case jsonstream/020).
- `packages/apex/classes/src/json/json.ts`, `cut.through`: Only a generator adds Jackson's reference chain, and only its first step, from a root List, Set or Map (cases jsonstream/021, json/136).
- `packages/apex/classes/src/json/json.ts`, `cut`: A cycle of SObjects is a Gap: the org answers with an internal error whose numbers no one can predict.
- `packages/apex/classes/src/json/json.ts`, `blobFieldNode`: A Blob field of an SObject is written as an object, not as its base64 text (case json/037).
- `packages/apex/classes/src/json/json.ts`, `sobjectNode`: `{"attributes":{"type":"Account"},"Name":"x"}`: fields in the order set, then parents; `url` once the record has an Id. Nulls stay, whatever suppressNulls says (case json/003).
- `packages/apex/classes/src/json/json.ts`, `sobjectNode`: A Datetime field of an SObject ends in `+0000`, at any depth and by every method, where JSON.serialize ends a Datetime of its own in `Z`, one read off the record too (case json/156).
- `packages/apex/classes/src/json/json.ts`, `sobjectNode`: Child rows are a query result; a subquery with no rows is left out (case json/039).
- `packages/apex/classes/src/metadata/metadata-deploy.ts`, `DATA`: The data classes, with their fields in the order JSON.serialize writes them (case tests/Tst_MetadataDeploy deployResultSerialized).
- `packages/apex/classes/src/metadata/metadata-deploy.ts`, `blank`: A constructor that sets every declared field: null, or an empty list for a List field (so each is there to serialize).
