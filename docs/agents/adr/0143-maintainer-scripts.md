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
- `scripts/hunt-native-calls.ts`: Maintainer script: calls every native method with right and wrong arguments, asks a scratch org of the pool about all of them in one check-only deploy, and writes where Napex differs.   node --experimental-transform-types --stack-size=4000 scripts/hunt-native-calls.ts \<folder> [--types first|second] [--stored] [--keep \<file>] `--types` picks one of two sets of argument types: shape a rule on one and prove it on the other. `--stored` compares with the answers already in the folder, so a change is measured without the org. `--keep` writes a compile case with one accepted and two refused calls of each method and number of arguments (cases compile/272, 273).
- `scripts/runtime-hunt.ts`: What the hunts for runtime differences share, not a command: `hunt(folder, questions)` asks a pool org and Napex the same one-line questions and writes `differences.json` to the folder. `stored` compares with the answers already there, so a change is measured without the org. Each question runs alone in Napex, so a Gap hides no other; in the org a script holds up to 100. `scriptOf` writes questions as a script case.
- `scripts/hunt-values.ts`: Maintainer script: asks what the methods of the value classes give for each input.   node --experimental-transform-types --stack-size=4000 scripts/hunt-values.ts \<folder> [--set first|second] [--stored] [--keep \<file>] `--set` picks one of two sets of inputs, as `--types` does for `scripts/hunt-native-calls.ts`; `--keep` writes the questions as a script case.
- `scripts/hunt-describe.ts`: Maintainer script: asks what Apex learns from a describe: each getter of every object's describe, and of every field of a set of objects, their picklists, children, record types and field sets, and the text describe results print.   node --experimental-transform-types --stack-size=4000 scripts/hunt-describe.ts \<folder> [--set first|second] [--stored] [--only \<pattern of keys>] [--keep \<file>] `--set` picks one of two sets of objects, each with half of the standard objects for the object getters.
- `scripts/build-soap-types.ts`: Maintainer script: writes the values of `Schema.SoapType` in the org's order.   node --experimental-transform-types scripts/build-soap-types.ts \<scratch-org-alias> Reads only. Writes packages/apex/classes/src/schema/soap-types.ts; commit it.
- `scripts/build-standard-labels.ts`: Maintainer script: writes the labels of the standard objects and fields in every language of an org but English.   node --experimental-transform-types scripts/build-standard-labels.ts \<scratch-org-alias>... [--language \<code>]... Reads only. Name one org of each variant: their objects are joined, and two labels for one name stop it. Runs of different languages can go side by side. Writes packages/schema/standard/labels/v\<apiVersion>-\<language>.json.br; commit them.
