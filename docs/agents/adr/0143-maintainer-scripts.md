# Generated data is built by maintainer scripts that only read, and is committed

## Context

The documented method names and the standard schemas come from the docs index and from scratch orgs.

## Decision

Scripts write the generated files into the repository, and those that read an org refuse anything but a scratch org with the expected settings.

## Consequences

Generated files are changed by running the script again and committing the result.

## In the code

- `scripts/build-method-names.ts`: Maintainer script: writes the method names the Apex Reference Guide lists for the classes where an unknown name is a compile error (docs/explanation/design/language.md).   npm run -s napex -- docs build      (once per machine)   node scripts/build-method-names.ts Reads the docs index in the user cache; writes packages/apex/classes/src/system/documented-methods.ts; commit it.
- `scripts/build-standard-schema.ts`: Maintainer script: builds the standard schema of an org variant at the scratch org's API version (docs/explanation/design/project.md).   node scripts/build-standard-schema.ts \<scratch-org-alias> \[variant\] Reads only. Refuses an org that is not a scratch org, or whose settings are not the variant's. Writes packages/schema/standard/\<variant>/v\<apiVersion>.json.gz and .manifest.json; commit both.
- `scripts/read-org.ts`: Maintainer script: reads a scratch org's schema into a folder, to copy the conformance org data from (packages/conformance/org/README.md).   node scripts/read-org.ts \<scratch-org-alias> \<folder> \[--object \<name>]... Reads only. Refuses an org that is not a scratch org. Writes objects/, customMetadata/, records/ and org.json into the folder.
- `scripts/build-apex-children.ts`: Maintainer script: writes the child relationships only Apex lists for the standard objects of a variant.   node --experimental-transform-types scripts/build-apex-children.ts \<scratch-org-alias> \[variant] Reads only. Writes packages/schema/standard/\<variant>/apex-children-v\<apiVersion>.json.gz; commit it.
- `scripts/build-standard-labels.ts`: Maintainer script: writes the labels of the standard objects and fields in every language of an org but English.   node --experimental-transform-types scripts/build-standard-labels.ts \<scratch-org-alias>... [--language \<code>]... Reads only. Name one org of each variant: their objects are joined, and two labels for one name stop it. Runs of different languages can go side by side. Writes packages/schema/standard/labels/v\<apiVersion>-\<language>.json.br; commit them.
