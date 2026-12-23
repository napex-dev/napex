# The mirror is trimmed describe JSON, one file per object, next to napex.json

`napex org mock` builds the **mirror**: the org's schema, with no record data. It is written to `napex/mirror/` next to `napex.json`, and `napex.json` gets `"mirror": "napex/mirror"`.

- `mirror.json` is the index. It says what the mirror was built from (an org and API version, or a source folder), when, whether it is **complete**, and lists every object with its key prefix.
- `objects/<Name>.json` holds one object: its fields, picklist values, record types and child relationships. The shape is the REST API's sObject describe, with the keys the runtime does not read removed. Flags that are false and values that are null are left out.
- Fields the building user's describe does not show are added from the Tooling API's EntityParticle and marked `hidden` (format 3, docs/adr/0010).
- `customMetadata/<Type>.json` holds the records of one custom metadata type. They are metadata, not record data, and Apex reads them with SOQL and `getAll()`.
- `types.json` lists the org's Apex type names: platform types by namespace and the org's own classes (docs/adr/0009). Only a mirror built from an org has it.

From an org (`--from-org <alias>`), the mirror holds every SObject the org describes, often well over a thousand, so it is complete. The same command adds every installed package whose Apex the project does not have as source, as `napex package add` does (docs/adr/0007). It only reads, so a sandbox is enough.

From source (`--from-source <folder>`), the mirror holds the objects under every `objects/` folder, with the system fields of custom objects added. Standard objects there are `partial`: they list only the fields the source declares. Objects that were never customized are missing, so a source mirror is never complete.

A mirror of a private org stays under `private/` (docs/adr/0003). Tests use synthetic describes and source files.

## Considered options

- **One JSON file for the whole mirror.** Simpler to write. It was rejected because a whole mirror runs to tens of megabytes, and most runs touch a few objects. Per-object files load lazily, and a rebuild shows in a diff as the objects that changed.
- **Metadata API source format (XML), retrieved with `sf project retrieve`.** Standard objects and their standard fields are not in source, so the mirror could never be complete. Retrieving all standard objects is also slower than the REST describe.
- **Raw describe output.** It needs no mapping, but it is about twice the size, and most of it is UI data (URLs, layouts, action overrides).
- **A SQLite file.** It is fast to query, but it is binary, cannot be reviewed in a diff, and adds a native dependency.

## Consequences

- A complete mirror makes "Invalid type" certain in the checker (docs/adr/0006, 0009): a name that is not a class, not a native class, not an SObject and not one of the org's Apex type names is invalid. A source mirror cannot, because it is never complete.
- An object the org lists but cannot describe, or custom metadata records it cannot query, are skipped and reported. A skipped object makes the mirror incomplete. The mirror is written before packages are read, so a failure there does not lose it.
- The describe is run as the user who built the mirror. An object that user cannot see is missing, and the default record type is that user's. Fields they cannot see are in, marked `hidden`. Build the mirror as a user who sees every object.
- Record type ids come from the org the mirror was built from. A sandbox copies them from its production org, so ids match in practice. A source mirror has no record type ids.
- Record type picklist subsets are not in the describe, so the mirror has none yet.
- Package signatures are read one package at a time. The Tooling API returns no SymbolTable to concurrent queries in the same org, which looks like a package with no global classes.
- Building from a large sandbox took a few minutes: describing the objects, reading their EntityParticle rows 40 objects per query, and reading package signatures.
- EntityParticle has no `queryMore`. A query whose rows do not fit one page is split in two, and one object's rows are read in pages ordered by field name. Objects whose rows cannot be read are marked `partial`, and the mirror stays complete.
- A changed mirror format raises `format` in `mirror.json`. An older mirror is then refused with a message to build it again. Format 3 added hidden fields; formats 1 and 2 are refused because their field lists are filtered.
