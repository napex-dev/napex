# The org store has two layers: a shared seed and the run's changes

The org store (docs/adr/0011) is a module with a small interface (`packages/stdlib/src/record-store.ts`): `get`, `rowsOf`, `insert`, `update`, `delete`, `undelete`, `purge`, `mint`, `mark`, `rollback` and `copy`. Its records are private to it. It can be created without an interpreter, with `createOrgStore(seed)`.

The store holds two layers:

- The **seed layer** is the existing records of the run (docs/adr/0014). It is built once per list of seed records, frozen, and shared by every run built from that list. Its by-object index and its master-to-children index are built once with it.
- The **run layer** holds what the run inserted, updated, deleted or purged, with indexes of its own. A seed record that is updated or deleted is copied into the run layer; one that is purged is marked there. A read merges the two layers, a seed record keeping its place in the order.

A mark, and the copy that carries `@TestSetup` into a test method (docs/adr/0013), copy the run layer only. Stored records are copy-on-write: `update` hands the caller a private copy.

## Considered options

- **One map, copied on every snapshot.** This is what the store was. A snapshot is taken on every DML statement without triggers, every save attempt, every savepoint and every test method start. With hundreds of thousands of seed records each of them copied the whole index. Do not simplify the store back to one map: the cost returns.
- **One map and an undo log.** Rollback would replay the log. Carried state and runs that share a seed would still need a copy of the seed, or a second structure to keep them apart.
- **An embedded database.** SOQL's semantics (null order, case-insensitive comparison, picklist order, formula and roll-up fields computed on read) would be split between SQL and TypeScript, against docs/adr/0012 and 0022. The interface leaves room for a second implementation.

## Consequences

- A snapshot costs what the run changed, not what the seed holds.
- Cascade delete and undelete find children through the master-to-children indexes, not by scanning the org.
- Ids are minted by the store: one counter per key prefix, never rolled back. DML uses range `5B0`, seeded rows without an Id `5B1`, the running user `5B2`. A minted Id that a seed record already holds is skipped.
- Callers see no layers. Anything that needs them must go through the interface.
