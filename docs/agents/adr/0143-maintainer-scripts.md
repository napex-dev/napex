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
- `scripts/build-platform-methods.ts`: Maintainer script: writes the arguments of every platform method the org's completions list, ConnectApi left out.   node --experimental-transform-types scripts/build-platform-methods.ts \<scratch-org-alias> Reads only. Writes packages/schema/standard/platform-methods-v\<apiVersion>.json.gz; commit it.
- `scripts/hunt-native-calls.ts`: Maintainer script: calls every native method with right and wrong arguments, asks a scratch org of the pool about all of them in one check-only deploy, and writes where Napex differs.   node --experimental-transform-types --stack-size=4000 scripts/hunt-native-calls.ts \<folder> [--types first|second] [--connectapi] [--stored] [--keep \<file>] `--connectapi` calls the built ConnectApi types instead, with their constructors and the names another kind of type has. `--types` picks one of two sets of argument types: shape a rule on one and prove it on the other. `--stored` compares with the answers already in the folder, so a change is measured without the org. `--keep` writes a compile case with one accepted and two refused calls of each method and number of arguments (cases compile/272, 273, and 274, 275 with `--connectapi`, one type of each sort).
- `scripts/hunt-soql-dml.ts`: Maintainer script: writes right and wrong SOQL, SOSL and DML statements, asks a scratch org of the pool about all of them in one check-only deploy, and writes where Napex differs.   node --experimental-transform-types --stack-size=4000 scripts/hunt-soql-dml.ts \<folder> [--types first|second] [--stored] [--keep \<file>] `--types` picks one of two sets of objects and fields. The other flags are those of `hunt-native-calls.ts` (cases compile/300, 301). A probe the parser refuses hides the other probes of its class.
- `scripts/build-dml-refusals.ts`: Maintainer script: asks a scratch org of the pool which DML operations each standard object refuses, and writes them to `packages/schema/standard/default/dml-refusals-v68.0.json`. Run it for a new API version.   node --experimental-transform-types --stack-size=4000 scripts/build-dml-refusals.ts
- `scripts/compile-hunt.ts`: What the hunts for compile differences share, not a command: it writes probes (one method each, 200 a class), asks a pool org about all of them in one check-only deploy, compares by class and line, and thins the probes that agree into a case. A new hunt writes only its probes.
- `scripts/build-standard-labels.ts`: Maintainer script: writes the labels of the standard objects and fields in every language of an org but English.   node --experimental-transform-types scripts/build-standard-labels.ts \<scratch-org-alias>... [--language \<code>]... Reads only. Name one org of each variant: their objects are joined, and two labels for one name stop it. Runs of different languages can go side by side. Writes packages/schema/standard/labels/v\<apiVersion>-\<language>.json.br; commit them.
