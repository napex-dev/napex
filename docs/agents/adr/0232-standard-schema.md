# The standard schema is a committed, deterministic artifact stripped of one org's own values

## Context

Napex runs with no org, so the standard objects ship with it. Some describes carry values of the org they came from, and some objects the scratch org cannot describe.

## Decision

Custom and org-specific parts are removed, an overlay adds what the scratch org cannot give, and feature variants reuse the default schema. The same input gives the same bytes. Platform type names and labels come from recordings.

## Consequences

The schema is never complete, because a project's own objects are not in it.

## In the code

- `packages/schema/src/standard.ts`, `StandardManifest`: The manifest a reviewer diffs when the schema is built again: what the artifact holds, by object.
- `packages/schema/src/standard.ts`, `ORG_PICKLISTS`: Picklists whose values the describe fills from the org it was read from: its users' email addresses and its hostname (docs/explanation/design/principles.md).
- `packages/schema/src/standard.ts`, `standardPart`: The standard part of an object: no custom fields or relationships to custom objects, and none of the org's own values, record types or rules; the Master record type stays, which says the object has record types.
- `packages/schema/src/standard.ts`, `buildStandardSchema`: The platform's type names are the same in every variant of an API version.
- `packages/schema/src/standard.ts`, `standardSetupRecords`: The default org's setup records that ship with the standard schema (profiles, the default group), by SObject name. Every variant has the same ones.
- `packages/schema/src/standard-labels.ts`: One file of labels per language for all variants, since no variant gives a label another contradicts. They are read through the SOAP describe with a `LocaleOptions` language, which answers what Apex answers a user of that language (case tests/Tst_StandardLabelLanguages).
- `packages/schema/src/standard-labels.ts`, `standardLabelsOf.customKinds`: What the platform labels on a custom object, by the kinds a case shows (`labelledKind`), and for custom settings on their own, whose `Name` is translated while a custom object's is not. Only a label that every such object of the orgs shares is kept, so no name of the conformance org gets in. `{0}` stands for the label of the object a share or history belongs to.
- `packages/schema/src/standard.ts`, `FEATURE_VARIANTS`: Variants of the conformance org that an org feature makes and no setting changes (`platform-cache`: Platform Cache capacity; `private-defaults`: the org-wide defaults of Account, Opportunity, Case and Lead, which a project's source states and `variant-source/` holds): their standard schema is the default's.
- `packages/schema/src/standard.ts`, `withOverlay`: The standard objects with the overlay's over them: describes the conformance scratch org cannot give (`overlay-v<apiVersion>.json`, whose `source` names where they came from, docs/explanation/design/principles.md). An overlay object replaces the object of its name, or is added. `children` adds child relationships to an object the schema has, for a child object the overlay adds (`RecordType.Localization`), and `fields` replaces a field of such an object with the one the org describes (`Contact.GenderIdentity`).
- `packages/project/src/open/source/platform-labels.ts`, `PLATFORM_LABELS`: The values a recorded case shows (labels/100-site-platform-labels, communities/101-site-labels): the Site labels of the standard site-template controllers and pages.
- `packages/schema/src/standard.ts`, `withApexChildren`: The REST describe the schema is read from leaves out child relationships whose child the user has no access to (`CollabDocumentMetricRecord.ParentRecordId`), which Apex lists in every org. `apex-children-v<apiVersion>.json.gz` adds them, and gives an empty list to the objects Apex lists none for (cases describe/285, json/126).
- `packages/schema/src/store.ts`, `SchemaStore.sobject`: An object the org describes and lists nowhere (a child such as `ActivityRecurrence2`) answers only an `unlisted` lookup, which `getDescribe()` of a token makes; `getGlobalDescribe()`, SOQL, the type checker and the UI API do not see it. Its name, key prefix, labels and flags are recorded and the rest is a Gap, since the org ends the transaction on `getLocalName()`, `getSObjectType()` and the fields of some of them (cases describe/286). The fields that make some of them children of Account, Contact and Opportunity do describe, and `scripts/build-apex-children.ts` reads those alone (`DESCRIBED_FIELDS`); their custom targets are the project's, added when the schema is opened (case describe/288).
