# The record store is a shared frozen seed layer under a versioned run layer, and stored records are never changed in place

## Context

A schema holds very many records that every test run shares, and savepoints and failed attempts need cheap rollback.

## Decision

Writes copy a record into the run layer, a mark costs nothing to take and a rollback costs only what changed since. Records are changed only through RecordStore.update.

## Consequences

Marks, copies and seed records share objects, so an in-place change corrupts other runs. Id counters are not rolled back.

## In the code

- `packages/org/src/records/store/held-store.ts`: A stored record is never changed in place: marks and carried copies share it. Change one through `RecordStore.update`.
- `packages/org/src/records/store/held-store.ts`, `atMark`: Runs `read` over the records as they were at `mark`, then puts the store back as it was. `read` must not change the store.
- `packages/org/src/records/store/held-store.ts`, `LazyStore.copy`: Each test method sees the records its class's @TestSetup made; savepoints do not carry over.
- `packages/org/src/records/store/record-bin.ts`, `recycleBin.del`: Deletes a record and its master-detail children. `cascadeOf` is the record whose delete took this one; the undelete of that one brings it back.
- `packages/org/src/records/store/record-bin.ts`, `recycleBin.setLookup`: Stores a lookup's value and nothing else: the record's LastModifiedDate stays (case dml/474).
- `packages/org/src/records/store/record-bin.ts`, `recycleBin.unlink`: Clears a lookup that names a deleted record; the record's undelete sets it again where it is still empty.
- `packages/org/src/records/store/record-carry.ts`, `RecordChange`: One record the run layer holds: `record` is null when it was purged, `base` the seed record it replaced.
- `packages/org/src/records/store/record-carry.ts`, `carryChanges.under`: Over a seed record only the fields a transaction changed; the rest are as the source has them now.
- `packages/org/src/records/store/record-carry.ts`, `asFieldValue`: The value as a field of the new type holds it, or undefined where the new type cannot hold it as it is.
- `packages/org/src/records/store/record-run.ts`, `Version`: A state of the layer someone may go back to: how to reach it from another version, unless it is the one the layer was last at.
- `packages/org/src/records/store/record-run.ts`, `RunLayer.changes`: What the run changed, by Id. A purged record is `null`.
- `packages/org/src/records/store/record-run.ts`, `RunLayer.byObject`: Ids of the records in `changes` (not the purged ones), by object.
- `packages/org/src/records/store/record-run.ts`, `RunLayer.lost`: The objects some seed record of which was purged at some time, rolled back or not.
- `packages/org/src/records/store/record-run.ts`, `RunLayer.purge`: Takes a record out; `null` stays in its place when the seed holds it.
- `packages/org/src/records/store/record-run.ts`, `RunLayer.purge`: The order of the records is part of the state: the map without the record is a new one, and the old one the way back.
- `packages/org/src/records/store/record-run.ts`, `RunLayer.rollback`: Goes to a version, an earlier or a later one. The versions stay valid.
- `packages/org/src/records/store/record-run.ts`, `RunLayer.rollback`: What was done since the last mark has no version to go forward to.
- `packages/org/src/records/store/record-run.ts`, `RunLayer.remove`: Takes `id` out of an index entry, and the entry too when it is left empty. The entry is replaced, so that its order comes back with it.
- `packages/org/src/records/store/record-seed.ts`, `lowercase`: A field name in lowercase, as one shared string: the records of an object repeat the same names.
- `packages/org/src/records/store/record-seed.ts`, `seedLayer.fields`: The seed's own field is the slot: neither is ever changed in place, and a schema holds hundreds of thousands.
- `packages/org/src/records/store/record-store.ts`, `StoredRecord`: A record as the org stores it. Never changed in place: layers, marks and carried copies share it. Change one through `RecordStore.update`.
- `packages/org/src/records/store/record-store.ts`, `StoredRecord.deleted`: In the recycle bin: a deleted record keeps its Id (case dml/008).
- `packages/org/src/records/store/record-store.ts`, `StoredRecord`: the user who deleted it: only they, or one with Modify All, may undelete it (cases tests/Tst_Sharing)
- `packages/org/src/records/store/record-store.ts`, `StoredRecord.cascadeOf`: The master record whose deletion took this one with it: undeleting that record brings it back (case soql/129).
- `packages/org/src/records/store/stored-record.ts`, `StoredRecord.emptied`: Emptied from the recycle bin: still a deleted row to an ALL ROWS query, but it can no longer be undeleted or emptied (case dml/303).
- `packages/org/src/records/store/record-store.ts`, `DML_ID_RANGE`: The Id ranges: the three characters after the key prefix tell who made the Id.
- `packages/org/src/records/store/record-store.ts`, `StoreOptions.ids`: The Id and auto number counters, kept outside the store so that no copy of it rewinds them: a live org's, which a rolled-back transaction leaves advanced.
- `packages/org/src/records/store/record-store.ts`, `RecordStore.rowsOf`: The object's live rows, in the order they were stored; with `deleted: true` the recycle bin too. Found by the describe's canonical (lowercase) name.
- `packages/org/src/records/store/record-store.ts`, `RecordStore.insert`: Stores a new record and returns its Id: minted, unless `id` is given. The record is stored with what the describe alone gives every record (system-fields.ts): audit fields, owner, checkbox and picklist defaults, decimal places. `asIs` stores it as it is, for what the platform writes with its own values (setup rows, jobs, records it creates). Each auto number field takes its next number, whatever value the record carries (`asIs` keeps a given one); a field whose text cannot be made is left without a value.
- `packages/org/src/records/store/record-store.ts`, `RecordStore.delete`: Moves the record and its master-detail children to the recycle bin; returns every Id deleted, the record first. `cascadeOf` is a deleted record whose delete takes this one with it, so that record's undelete brings it back.
- `packages/org/src/records/store/record-store.ts`, `RecordStore.holdsRows`: Whether the store may hold a row of the object: false means none was ever stored, so there is no need to describe it.
- `packages/org/src/records/store/record-store.ts`, `RecordStore.mint`: A new Id of the key prefix, in the DML range. The counter is never rolled back.
- `packages/org/src/records/store/record-store.ts`, `RecordStore.mark`: The store as it is now. Costs what the run has changed, not the seed.
- `packages/org/src/records/store/record-store.ts`, `RecordStore.rollback`: Restores the store to a mark: everything done after it is undone, whatever marks were taken since. Id counters stay.
- `packages/org/src/records/store/record-store.ts`, `RecordStore.copy`: A store of its own with the same records, for a test method that starts from @TestSetup's. Copies the run layer only. The copy is by the run `next` gives, else the same.
- `packages/org/src/records/store/record-store.ts`, `SEED_ROWS`: The rows of the objects a seed layer's runs have left alone, shared by those runs.
- `packages/org/src/records/store/record-store.ts`, `build.numbers`: A rollback keeps the count, and a copy of the store starts over (cases dml/373, tests/Tst_AutoNumber), unless a live org keeps it.
- `packages/org/src/records/store/record-store.ts`, `build.own`: A private copy of a stored record, put in the run layer in its place. The caller changes it before anything reads the store.
- `packages/org/src/records/store/record-store.ts`, `build.api.rowsOf`: A seed record the run changed is read from the run layer, in the place it had.
- `packages/org/src/records/store/record-store.ts`, `api.insert.stored`: The caller's map is not changed: a stored record is the store's own.
