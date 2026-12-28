# Describes come from the org's schema and answer only what the schema and recordings support

## Context

A schema can be partial, and the org's describe has many irregularities in defaults, lengths, record types, namespaces and field visibility.

## Decision

Each getter reproduces the recorded answer; data missing from the schema is a Gap and not an empty result. A label or namespace no case shows is a Gap (0248).

## Consequences

Simplifying a getter to the obvious rule loses a recorded exception.

## In the code

- `packages/org/src/access/permissions/hidden-fields.ts`, `undescribed`: A project's `getMap()` leaves out a hidden field that no describe of an org lists, whatever the user is granted: a `complexvalue` one (`Metadata`, `SymbolTable`), a `FullName` and an `IsDeleted` (cases describe/262, 264, 265, 281). Any other hidden field may only have been kept from the recording user by field-level security or a feature, so a project lists it.
- `packages/org/src/records/describe-facts.ts`, `SOAP_BY_COMPLEX_FIELD`: Every `complexvalue` field a describe lists is COMPLEXVALUE, and its SOAP type goes by the field name: every one the standard schema lists has a recording. A hidden one raises a Gap (cases describe/262, 263, 282, 283, 284).
- `packages/apex/classes/src/schema/describe-fields.ts`, `SOAP_TYPES`: The SOAP types a field has, not all 1302 values the org's enum lists.
- `packages/apex/classes/src/schema/describe-fields.ts`, `DISPLAY_TYPES`: The schema's field type to Schema.DisplayType. In the order the org lists them (case describe/140).
- `packages/org/src/access/permissions/hidden-fields.ts`, `unseen`: Whether the building user cannot see the field: the schema marks it hidden and the run models that user (a recorded org's schema). A project's run has no building user: it sees every field its describe lists, which `undescribed` settles.
- `packages/org/src/records/describe-facts.ts`, `SOAP_BY_TYPE`: The schema's field type to Schema.SoapType (case describe/016). Types no case has recorded are gaps.
- `packages/apex/classes/src/schema/describe-fields.ts`, `localNameOf`: Code outside a name's namespace gets the whole name, prefix included, for an object and a field alike (case describe/251). Code inside the namespace gets the name without the prefix (case namespaced/001).
- `packages/org/src/records/describe-facts.ts`, `NOT_FILTERABLE`: What the platform lets a query do with a field, by its type (cases describe/014). Long text, binary and encrypted values cannot be filtered; they and addresses, multi-select lists cannot be sorted; numbers, currency, dates with a time and long text cannot be grouped.
- `packages/org/src/records/describe-facts.ts`, `fieldLength`: An Id or a reference field is 18 long on a standard and a custom object (case describe/018).
- `packages/org/src/records/describe-facts.ts`, `fieldLength`: A multi-select picklist is 4099 long, a picklist 255 (describe/120).
- `packages/apex/classes/src/schema/describe-fields.ts`, `register.instance.getInlineHelpText`: describe/101, 102: a field of source has the help text its source gives, else none. A standard field has none: no field of the standard objects of a scratch org has one.
- `packages/org/src/records/describe-facts.ts`, `relationshipOrder`: describe/141: a master-detail field of an object with only that one is the primary relationship (0); every other field has none. A junction's second is unrecorded (Gap `the relationship order of <object>.<field>, an object with two master-detail fields`).
- `packages/org/src/formulas/described-default.ts`, `describedDefault`: The default of a checkbox, or the value a custom picklist flags; a default held as formula text describes as null.
- `packages/org/src/formulas/described-default.ts`, `describedDefault`: A text or number field's literal default, a formula default, and a picklist's that reads $RecordType describe as null (cases describe/105, describe/122, dml/361).
- `packages/org/src/formulas/described-default.ts`, `describedDefault`: A custom picklist describes the value it flags as default (case dml/350); a standard one reads null (case dml/141).
- `packages/org/src/formulas/described-default.ts`, `describedDefault`: A checkbox always has a default; the schema leaves a false one out (case describe/103).
- `packages/apex/classes/src/schema/describe-fields.ts`, `register.instance.getCompoundFieldName`: The schema holds what the org's describe says and no name rule gives it: `Account.Name` names itself while `Contact.Name` has none, and there are `Fiscal`, `Document` and `LastKnownLocation` (cases describe/250, person/005). `AccountBrand` is in no scratch org, so its address parts raise a Gap (Gap `the compound field of`).
- `packages/apex/classes/src/schema/describe-fields.ts`, `register.instance.isNamePointing`: The schema holds what the org's describe says, since the number of targets does not tell: `AccountHistory.CreatedById` points at User alone and is name-pointing, `GroupMember.UserOrGroupId` points at two objects and is not (case describe/253). A lookup of `AccountBrand`, a standard one that source retrieves and the standard schema lacks, and a custom external, indirect or hierarchy one raise a Gap: no scratch org has them (Gap `isNamePointing() of`).
- `packages/apex/classes/src/schema/describe-fields.ts`, `register.instance.getDefaultValueFormula`: The default as the formula text, a literal included (`'standard'`, `5`); none for a checkbox or a field without one (case describe/122).
- `packages/apex/classes/src/schema/describe-fields.ts`, `register.instance.isRestrictedPicklist`: Contact.GenderIdentity is unrestricted (case describe/246).
- `packages/apex/classes/src/schema/describe-fields.ts`, `register.instance.isDeprecatedAndHidden`: A describe holds no hidden deprecated field (case describe/203).
- `packages/apex/classes/src/schema/describe-fields.ts`, `describeFieldsClasses.register.memberLookup`: `SObjectType.Account.fields.Name` is the field's describe; the instance form does not compile in the org.
- `packages/apex/classes/src/schema/describe-fieldsets.ts`, `setsOf`: An object's source (or the org's export) lists every field set it has. One without any, a standard object included, has none, as an org that defines none shows; User alone has the default (cases describe/106, 107, 125).
- `packages/apex/classes/src/schema/describe-fieldsets.ts`, `setsByName`: The sets by the name the calling code knows each by: the bare name for the one it means (its package's own, else the project's, else the one library's), `ns__Name` for a library's other set of that name.
- `packages/apex/classes/src/schema/describe-fieldsets.ts`, `setsByName`: The project's set has no other name: a package's code with a set of its own of that name does not reach it.
- `packages/apex/classes/src/schema/describe-fieldsets.ts`, `setNamed`: The set a written name means: one of those names, or a library's by its namespace.
- `packages/org/src/records/describe-facts.ts`, `isDbRequired`: The database requires a value of a field that is createable, not nillable and has no default; the Name of a custom object is not so (recorded).
- `packages/apex/classes/src/schema/describe-translations.ts`: The labels a describe gives the running user: the source translation (`objectTranslations`) in the user's language where there is one, else the platform's own label in that language, else the master label of a custom object or field and of a custom object's Name (cases tests/Tst_TranslatedLabels, tests/Tst_StandardLabelLanguages, tests/Tst_Q90Describe). A share or history is named after its object's master label. What no case shows is a Gap: a share or history of an object with a translation of its own, a feed or change event of a custom object, a part of a geolocation field.
- `packages/apex/classes/src/schema/describe.ts`, `describeNamed`: A slim schema lists every object of the org but keeps the files of some; the rest are a gap, not a crash.
- `packages/apex/classes/src/schema/describe.ts`, `Global`: The org's objects by lowercase name, and the state of the Map getGlobalDescribe returns: kept by the schema's array of names, which is the same each time.
- `packages/apex/classes/src/schema/describe.ts`, `globalDescribe`: Every call may return the same table: put, remove and clear of this Map stop with a gap before they change it.
- `packages/apex/classes/src/schema/describe.ts`, `describeSObjects`: An unknown custom name does not exist; an unknown standard one may only be missing from the schema.
- `packages/org/src/access/permissions/user-record-types.ts`, `marked.masterDefault`: The Master record type is the default mapping unless the running user's profile makes another record type the default (cases describe/133, dml/343). Apex says it is available all the same; the UI API says so only where it is the default (cases uiapi/022, 044).
- `packages/org/src/records/describe-facts.ts`, `APEX_REFUSES`: What the REST describe, which the schema keeps, allows and Apex does not: a RecordType cannot be created or changed by DML (case describe/014).
- `packages/apex/classes/src/schema/describe.ts`, `describeClasses.register`: `Account.Name` (case describe/003): prints its field name, equal by object and field.
- `packages/apex/classes/src/schema/describe.ts`, `describeClasses.register.memberLookup`: `Schema.Thing__Share.RowCause.Reason__c`: the sharing reason's value; a package's carries its namespace, which its own code leaves out (case dml/301).
- `packages/apex/model/src/sobjects.ts`, `sharingReason`: A share object's `RowCause` token takes every value of its picklist, the object's own reasons and the ones the org lists on every share object, whether or not the object can have such a row (cases compile/116, dml/996).
- `packages/apex/type-checker/src/walk/expressions.ts`, `fieldToken`: Only the token written out takes a reason: the same member of a `SObjectField` held in a variable, or of any other field's token, is "Variable does not exist" (case compile/116).
- `packages/org/src/records/describe-facts.ts`, `isFeedEnabled`: A standard object tracks its feed where the schema has its `<Name>Feed` object; a custom one where its source says `enableFeeds` (case describe/124).
- `packages/org/src/records/describe-facts.ts`, `isRecordTypeAvailable`: The Master record type is available, and an active one the running user is assigned (cases describe/133, dml/503).
- `packages/apex/classes/src/schema/describe-properties.ts`, `readAsProperties`: Every `getX()` and `isX()` of a describe class is also the read-only property `x` (cases describe/203, describe/255, describe/256). A name the org lacks does not compile, so a property the org has and Napex cannot answer is listed with its type and raises a Gap (case compile/122).
- `packages/org/src/records/describe-facts.ts`, `groupableType`: No auto-number field is groupable (case describe/255), and a query that groups by one stops the transaction (case soql/478).
- `packages/schema/src/source/source-objects.ts`, `nillable`: An auto-number field of source is not nillable (case describe/255), and the UI API calls it required (case uiapi/163).
- `packages/org/src/access/permissions/permissionable-fields.ts`, `customFieldTakesPermissions`: A custom auto-number field takes field permissions although it is not nillable: a user without the grant cannot read it (cases describe/255, tests/Tst_AutoNumberAccess).
- `packages/apex/classes/src/schema/describe-fields.ts`, `register.instance.getDigits`: Only an integer field has digits; every other type says 0 (case describe/254).
- `packages/apex/classes/src/schema/describe-children.ts`, `junctionsOf`: A child relationship of a custom metadata type has no junctions; those of any other child relationship asked through `getJunctionIdListNames()` and `getJunctionReferenceTo()` raise a Gap (cases describe/267, 268, 269).
- `packages/apex/classes/src/schema/describe-identity.ts`, `identityMethods`: A FULL_DESCRIBE field describe equals the plain one, which does not equal it, and hashes apart from it (case describe/276). The hash number itself is not the org's: only whether two hashes are equal is recorded.
- `packages/apex/classes/src/schema/describe.ts`, `DESCRIBE_OPTIONS`: Three states of a describe's `sobjectDescribeOption`: absent when asked with no option (the JSON says DEFERRED), `FULL` or `DEFERRED` as asked, and null when asked with a null option, which is a Gap in JSON (cases json/129).
- `packages/org/src/records/describe-facts.ts`, `inChildOrder`: Child relationships are listed by child object and then field, by code point (cases describe/285, json/126, 127).
- `packages/schema/src/source/source-objects.ts`, `applyObjectMeta`: No conformance org holds a custom object with reports enabled or in development, so the JSON of its describe is Gap `JSON.serialize of the describe of <object>, an object with reports enabled or in development`.
