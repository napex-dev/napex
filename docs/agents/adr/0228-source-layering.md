# Source layers as deploying the folders in order would, with one rule per schema attribute

## Context

Several folders, the standard schema and an org's describe each hold part of an object. Profiles merge on deploy while other components replace each other.

## Decision

Every schema attribute has a rule in LAYER_RULES, and an attribute without one fails typecheck. Different components add up, the later folder wins for one component, and libraries never replace the project's. Lists are ordered as the org lists them, by code point.

## Consequences

Adding a schema attribute requires deciding how it layers on folders, on the standard schema and on a describe. Facts from an object's own file apply only when a folder holds that file.

## In the code

- `packages/schema/src/layering/layer-files.ts`, `layerFiles`: The files of these kinds as deploying the folders in this order leaves them: of a component in two folders the later one's, in the place of the first. A library's never replaces the project's. Within one folder the first in path order counts.
- `packages/schema/src/layering/layer-profiles.ts`, `profileOf`: Profiles are large: a regex over the text reads the blocks faster than a parse of the whole file.
- `packages/schema/src/layering/layer-profiles.ts`, `layerProfiles`: The profiles of these folders deployed in this order, in the order their names first appear. A library's files go in before the project's, so that a library adds to the project's profile and never replaces what it says; files of one folder go in path order.
- `packages/schema/src/layering/layering.ts`: How source layers: source folders on one another, source on the standard schema, and source's rules on an org's describe (docs/explanation/design/project.md). Every attribute of the object schema has a rule in LAYER_RULES; an attribute without one fails typecheck.
- `packages/schema/src/layering/layering.ts`, `LayerRule.describe`: Source on the describe of an org, which already has all of the object but the rules of source (docs/explanation/design/project.md).
- `packages/schema/src/layering/layering.ts`, `filedFlag`: A flag of the object's own file: a later folder that holds the file sets it, false included; one without leaves it, and only adds what a field says (`trackHistory`).
- `packages/schema/src/layering/layering.ts`, `bareName`: A rule's name without a namespace: a package's own source names its rule bare, the org with the prefix.
- `packages/schema/src/layering/layering.ts`, `identity`: A rule's identity between source folders: a library's namespace is part of it, so a library never replaces the project's rule of a bare name.
- `packages/schema/src/layering/layering.ts`, `shape`: An attribute an org's describe has of its own: source changes it only where the schema is built from source.
- `packages/schema/src/layering/layering.ts`, `FOLLOWING_FIELDS`: The synthesized fields that follow a fact which adds up (activities, record types) rather than the object's own file.
- `packages/schema/src/layering/layering.ts`, `folderFields`: A field of a later folder replaces the field of its name. The fields source does not state (Id, Name, OwnerId...) are made from the object's own file, so a folder without it (one that only adds fields to an object) does not bring them.
- `packages/schema/src/layering/layering.ts`, `layerRecords`: A namespaced folder's records lie under the others' whatever the order, since `--source` folders come after the project's. Recorded by hand, with no case ("Evidence from outside the recorder" in docs/explanation/design/principles.md). The org refuses a file without a label, while the label of a project's own record defaults to its developer name, so over a package's record such a file is a Gap.
- `packages/schema/src/layering/layering.ts`, `folderFields`: By code point, as the org lists them (`ReqPick__c` before `Req__c`).
- `packages/schema/src/layering/layering.ts`, `standardFields`: A field of source replaces the standard schema's of its name. A retrieved standard lookup (`OwnerId.field-meta.xml`) names no target, so it keeps the standard schema's target and relationship. Source never states a field's compound field or whether a lookup is name-pointing, so the standard schema's are kept too.
- `packages/schema/src/layering/layering.ts`, `standardFields.placeholder`: A standard object that source only lists carries a placeholder Id: the standard schema's (its label) wins.
- `packages/schema/src/layering/layering.ts`, `LAYER_RULES.label`: A folder without the object's file labels it with its API name.
- `packages/schema/src/layering/layering.ts`, `LAYER_RULES.customSetting`: What the object's own file says may lie in another folder than its fields. The standard schema states none of these.
- `packages/schema/src/layering/layering.ts`, `LAYER_RULES.recordTypes`: The standard schema has no record type of its own but Master, and those a variant brings: they stay in front.
- `packages/schema/src/layering/layering.ts`, `LAYER_RULES.fieldSets`: A library's set stands beside the project's of its name; describe lookup picks between them.
- `packages/schema/src/layering/layering.ts`, `LAYER_RULES.leadConvertMappings`: A lead field is copied to one field of each record a conversion makes.
- `packages/schema/src/layering/layering.ts`, `LAYER_RULES.sharingRules`: Criteria-based and owner-based rules are two metadata types, each with its own names.
- `packages/schema/src/layering/layering.ts`, `withdraw.flows`: A later version of a flow may no longer be record-triggered, or start on another object.
- `packages/schema/src/layering/layering.ts`, `withdraw.restated`: A later version of a lookup may name its child relationship otherwise, or point at another parent: the earlier one's is gone.
- `packages/schema/src/layering/layering.ts`, `layerFolders`: The source folders as deploying them in this order to one org leaves it: different components add up, and of one component the later folder's version is the org's, active or not.
- `packages/schema/src/source/source.ts`, `schemaFromSource`: By code point, as the org lists them (`ReqPick__c` before `Req__c`).
- `packages/project/src/open/schema.ts`, `projectSchema.sobject.key`: The project's own object of a bare name is the one that name means, ahead of a package's of the same bare name.
