# Source folders layer as deploying them in order would

A project has several source folders (package directories, libraries). The rule for putting them together was written per attribute in two packages, and an attribute nobody had thought of took the later folder's list whole: with a before-save flow on one object in each of two folders, only the second ran.

Several source folders mean what deploying them in order to one org means. Different components add up. Of one component in two folders the later folder's version is the one the org has, active or not.

`packages/mirror/src/layering.ts` owns all of it. `LAYER_RULES` names, for every attribute of the object schema, what it becomes in three cases: a later folder on an earlier one, source on the standard schema (docs/adr/0029), and source on an org's describe (the conformance schema). It is a mapped type over the schema, so a new attribute fails typecheck until it has a rule.

A reader reports what layering needs besides the objects: the components it holds switched off, the names of all its flows (a flow's name is the org's, so a later version that is inactive, or starts on another object, takes the earlier one off), and which objects' own files it holds. Without the object's file, a folder's Id, Name and OwnerId are placeholders and do not replace those the file made.

A later file replaces what it restates. A lookup field takes the child relationship of its earlier version off the parent. The object's own file (`X.object-meta.xml`, or a `.object` file that says something of the object and not only of its components) sets the object's flags, false included; a folder without it does not touch them.

A profile is the exception: deploying one merges it into the org's, so the files of one profile in several folders merge, later folders winning entry by entry (`mirror/src/layer-profiles.ts`). A permission set replaces.

## Considered options

- **Move the six erased lists into the by-name loop.** Rejected: it fixes these six, and the next attribute is dropped silently again.
- **Keep inactive components in the object schema, marked.** Rejected: every plugin would have to skip them. They are a fact of a folder, not of the schema.
- **Read all folders as one tree.** Rejected: the order of the folders is what decides between two versions of a component.

## Consequences

- Source on the standard schema or on an org's describe is not a later folder: a flag there is added to and not switched off.
- A lead conversion mapping is a component by output object and lead field.
- Setup records (permission sets, roles, groups, email templates) are layered by file (`mirror/src/layer-files.ts`, docs/adr/0044), outside `layering.ts`: they are not part of the object schema.
