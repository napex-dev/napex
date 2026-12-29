# Project

## Source first, no copy of an org

A run needs no org and no setup. The schema is the **standard schema** that ships with Napex, with the project's source on top. The standard schema is the describe of every standard object and field, recorded from a scratch org with as many features on as possible, one per API version and variant. Source always wins, since source is what gets deployed. Beside it lie the **describe facts**, what `JSON.serialize` of a standard object's describe says and the schema does not (`describe-facts-v<version>.json.gz`, made by `scripts/build-describe-facts.ts`), and the child relationships only Apex lists with the objects only they name (`apex-children-v<version>.json.gz`, made by `scripts/build-apex-children.ts`). The arguments of every platform method, as the org lists them, tell the checker which calls the org compiles (`platform-methods-v<version>.json.gz`, made by `scripts/build-platform-methods.ts`). The labels in the other languages of an org are files of their own (`labels/v<version>-<language>.json.br`, made by `scripts/build-standard-labels.ts`), read when a user of that language asks for one.

An earlier design read a copy of the user's org. It needed an org before the first run, depended on facts the reader could not see in the project, and disagreed with source silently.

Facts about the org that matter are flags, on the command line or in a `.napexrc`. Nothing Napex writes is in the repository, except what `check --fetch-missing` and `package add` are asked to write.

## What runs is what is in source

Apex, triggers, flows, validation rules and duplicate rules run only when they are in a source folder. `napex check` names what source uses and lacks, and `--fetch-missing` brings it into source, where the reader can see it. The duplicate rules of a new org are opt-in, because many orgs switch them off.

## Source folders layer as deploying them in order would

Different components add up. Of one component in two folders, the later folder's version is the one the org has, active or not. Profiles merge entry by entry, as deploying them does; permission sets replace. A custom metadata record of a folder without a namespace lies over a package's record of the same name field by field, whatever the order of the folders, as deploying it does: the file's label and values apply, and what it leaves out keeps the package's. `packages/schema/src/layering/layering.ts` holds a rule for every attribute of the object schema, as a mapped type, so a new attribute fails the typecheck until it has one.

## One reader walks a source folder

`packages/schema/src/source/source-tree.ts` walks each folder once and has the one rule for what is skipped (`node_modules`, dot folders) and how links are followed. Readers ask it for files by metadata kind. A new kind is a line in its table and a reader. Text and XML are read when asked and not kept, so a tree is never stale.

## Schema shapes are declared once

Every shape is in `packages/apex/model/src/sobject-schema.ts`. The `schema` package extends one only with facts that no native class reads. `OrgSchema` is the one interface to a schema, and its members are required.

## One module assembles a run

`assembleRun` (`packages/project/src/run/run.ts`) turns an opened project and its seed into runtimes, for every command. It first gives the record types the Ids that seeded `RecordType` rows name (`run/seeded-record-types.ts`), so the schema and the setup records it hands on, as `ProjectRun.project`, say the same Id. Tests of a made-up org use `syntheticSchema`, `nativeContext` and `orgRuntime`, which fill in what a test does not state. The conformance runner does not use it: it runs an org variant, not a project.

A runtime starts with what its root names. A trigger of an object nothing named runs all the same, loaded at the object's first save, and so does a class asked for by name; a unit that does not compile fails only what needs it.

## Namespaced source

A folder loaded with `--source <namespace>=<folder>` is a package installed in the org. Its metadata is read under the prefix.

- Objects, fields and relationships also answer to their bare name, unless a member of that name exists. Napex is wider than the platform here, so some code the org refuses compiles.
- Classes and labels depend on the calling code: package code finds its own first, project code finds the project's. A library's component never replaces the project's.
- The project's own namespace renames nothing. Its code may also write `own__Name__c`.

## Managed packages are stubs, and users write fakes

A package's source is hidden, but an org that has it reports its global API. `napex package add` saves that as a signatures file, which becomes native classes whose methods return null. A **fake** is Apex the user writes under the package's namespace. It replaces the members it declares, and the rest stay stubs, so a fake is as small as the behaviour it changes.

Napex ships no fakes: they would encode guesses that no recording checks. Libraries with public source run as ordinary Apex.

## Setup records and the users every org has

A test sees setup objects without `SeeAllData`, as in the org. Their rows are built in (standard profiles, the default group, the running user) or come from source: profiles, permission sets, groups, queues, roles, email templates, custom permissions and sites. A run also has the Automated Process user, an integration user and a Guest user per site. A `Network` row is not made.
