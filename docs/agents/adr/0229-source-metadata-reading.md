# Source metadata is read the way a deploy of it would be read by the org

## Context

Source comes in source and Metadata API formats, may carry CumulusCI tokens, and names a package's own components without the namespace. A project may keep files in unusual folders or link folders together.

## Decision

A file's kind is its suffix, tokens read as for an unmanaged deploy, and names are qualified with the namespace as the org names them. One walk of the folder lists files in a stable order, does not enter a link cycle, and reads nothing before it is asked for.

## Consequences

The disk and memory adapters must list files in the same order. A library's components stand beside the project's of the same name rather than replacing them.

## In the code

- `packages/schema/src/source/custom-metadata.ts`, `customMetadataUnder`: `ns__Record` is the org's version of a package's own record (a developer name never holds two underscores in a row): the values a subscriber set on it.
- `packages/schema/src/source/custom-metadata.ts`, `customMetadataUnder.record`: A library's record is another component than the project's of its name, and the org names it with the namespace.
- `packages/schema/src/automation/flow-definitions.ts`, `parseFlowDefinition.order`: The trigger order is a child of the Flow (the org rejects it inside `start`).
- `packages/schema/src/layering/namespace.ts`, `unmanagedTokens`: The CumulusCI tokens of unpackaged metadata (`%%%NAMESPACE%%%`, `%%%NAMESPACE_DOT%%%`, `___NAMESPACE___`...), as they read when the metadata is deployed unmanaged, which is how EDA's CI runs its tests: no namespace in front of a name, no dot, and `c` for the namespace of a Lightning component.
- `packages/schema/src/layering/namespace.ts`, `qualifyFormula`: A formula or default value: inside the package it names its own objects and fields bare, outside they carry the namespace.
- `packages/schema/src/source/source-tree.ts`, `KINDS.flow`: The metadata type is the file's suffix, so a project may keep a flow in another folder, such as `customMetadata/`.
- `packages/schema/src/source/source-tree.ts`, `KINDS.compactLayout`: A component inside an object's folder is named `Object.Name`, as the org names it, so two objects' `Short` stay apart when source folders layer.
- `packages/schema/src/source/source-tree.ts`, `SourceTree.objects`: What every `objects` folder holds, per folder the `.object` files before the object folders.
- `packages/schema/src/source/source-tree.ts`, `walkDisk`: `real` holds the real paths of the folder and of those the walk came through. A link to a folder that holds one of them is a cycle and is not entered; only a link is resolved, so that the walk costs no more without one.
- `packages/schema/src/source/source-tree.ts`, `walkDisk`: `readdirSync` gives the names in order.
- `packages/schema/src/source/source-tree.ts`, `memoryTree.walk.paths`: By path segment, the order a walk of a disk lists them in.
- `packages/schema/src/source/source-tree.test.ts`: Two links to a parent used to double the walk at every level.
- `packages/project/src/setup/email-templates.ts`, `emailFolderRow`: The row of the email folder whose metadata file this is, without an Id. Both kinds of folder have the suffix `.emailFolder-meta.xml`: a classic one has the root element EmailFolder, a Lightning one EmailTemplateFolder, which names no access: the org says Hidden and read only of it (case messaging/152).
- `packages/project/src/open/source/feature-parameters.ts`, `readFeatureParameters`: The feature parameters of the folders, by lowercase name; a library's by `<namespace>.<name>`, as it is another package's parameter than the project's of that name. A later folder's replaces an earlier one's.
- `packages/project/src/open/source/labels.ts`, `parseLabels.text`: CDATA is literal; anything else is escaped XML text.
- `packages/project/src/open/source/labels.ts`, `readLabels`: The labels of the folders' `*.labels-meta.xml` (and `.labels`, the Metadata API's layout, which older package repos still use), after the platform's own (`site.login`). A package's folder names its namespace, so its labels are keyed `<namespace>.<name>`.
- `packages/project/src/open/source/labels.ts`, `labelsOf`: A `*.label-meta.xml` is one label with the root `CustomLabel`. Of a name that stands in both forms in one folder the split one counts, as the Salesforce CLI sends it. The CLI leaves out every other label of the `CustomLabels` file there; Napex reads them, so that a project can move to split labels step by step.
