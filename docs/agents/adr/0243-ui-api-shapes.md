# UI API answers follow the published representations and test data, and respect the user's access

## Context

Preview components call lightning/ui*Api, and the shapes are taken from @salesforce/lds-adapters-uiapi, the test data of trailheadapps/lwc-recipes and the UI API reference (compound fields: https://developer.salesforce.com/docs/atlas.en-us.object_reference.meta/object_reference/compound_fields.htm).

## Decision

Keys and values follow those sources, records are queried as the user with their sharing, and an unreadable optional field is left out while a required one refuses. A request is checked whole.

## Consequences

These shapes are not org recordings. Changes should be checked against the published data or a new recording.

## In the code

- `packages/lightning/data/src/records/compound.ts`: Which fields make up a compound address or person name: the schema does not say, so it is read off Salesforce's documented field names. https://developer.salesforce.com/docs/atlas.en-us.object_reference.meta/object_reference/compound_fields.htm
- `packages/lightning/data/src/records/compound.ts`, `constituentsOf`: A person's `Name` has a value of its own too; an address has only its parts.
- `packages/lightning/data/src/context.ts`, `canSee`: The user's own access, as a describe gives it: an administrator is held to custom field permissions too.
- `packages/lightning/data/src/context.ts`, `isTextName`: A custom object's text Name: an insert may leave it out (the Id stands in), the forms ask for it.
- `packages/lightning/data/src/records/defaults.ts`: The wire adapter getRecordCreateDefaults: a new record's layout, its default values and the object infos they name. The keys are those of RecordDefaultsRepresentation (@salesforce/lds-adapters-uiapi) and of the getRecordCreateDefaults test data of trailheadapps/lwc-recipes.
- `packages/lightning/data/src/records/defaults.ts`, `getRecordCreateDefaults.record.recordTypeId`: Master has its Id here, as in the recipes' data of an object without record types.
- `packages/lightning/data/src/errors.ts`, `SavedUiError`: An error that answers a request whose save is nevertheless kept.
- `packages/lightning/data/src/errors.ts`, `writeError.entry.constituentField`: The one recorded error that names a constituent field is a missing required one.
- `packages/lightning/data/src/layouts/layout-shape.ts`, `itemLabel`: A standard lookup is named on a layout without its `ID`: `Parent Account`.
- `packages/lightning/data/src/object-info.ts`: The wire adapters getObjectInfo and getObjectInfos: an object's labels, fields, record types and relationships as far as the schema has them. The keys are those of ObjectInfoRepresentation (@salesforce/lds-adapters-uiapi) and of the getObjectInfo test data of trailheadapps/lwc-recipes.
- `packages/lightning/data/src/object-info.ts`, `fieldInfo.dataType`: The Id field is a String in the recipes' data.
- `packages/lightning/data/src/object-info.ts`, `fieldInfo.required`: Every field that always has a value, the system's and checkboxes too (the recipes' data).
- `packages/lightning/data/src/picklists/picker-filter.ts`, `operatorsOf`: The operators of a field's type that are built. `includes` and `excludes` are not: the SOQL engine has neither.
- `packages/lightning/data/src/picklists/picker-filter.ts`, `condition`: SOQL has no empty list: nothing is in it.
- `packages/lightning/data/src/picklists/picker-filter.ts`, `combine`: `(1 OR 2) AND NOT 3` over the conditions: NOT before AND before OR, and every criterion named.
- `packages/lightning/data/src/picklists/picker.ts`, `pickerOf`: The request's configuration, checked whole, so that a wrong one is told when the picker loads and not at the first search.
- `packages/lightning/data/src/picklists/picker.ts`, `pickerOf`: The reference: additionalFields holds one field.
- `packages/lightning/data/src/picklists/picker.ts`, `pickerOf`: The name is always there to show, and a record is read by at least one field.
- `packages/lightning/data/src/picklists/picker.ts`, `searchRecords`: `ORDER BY Id`: the org's picker sends a GraphQL query with `first: 100` and no `orderBy`, and its records came by Id across inserts whose Ids did not follow their creation.
- `packages/lightning/data/src/picklists/picker.ts`, `searchRecords`: The term is not trimmed: the org finds nothing for a word with a space after it.
- `packages/lightning/data/src/picklists/picker.ts`, `pickerOf.matched`: What SOQL's LIKE takes; the reference says encrypted fields are not searched.
- `packages/lightning/data/src/picklists/picklists.ts`, `assigned`: The active values the record type assigns the field; every active one for Master and for a record type whose source lists none.
- `packages/lightning/data/src/picklists/picklists.ts`, `valuesOf.inSource`: Source names a checkbox's two values `unchecked` and `checked` (Metadata API, ValueSettings).
- `packages/lightning/data/src/picklists/picklists.ts`, `valuesOf`: `eTag` and `url` name the org's own resource, and are left out.
- `packages/lightning/data/src/records/read.ts`: The wire adapters getRecord and getRecords: the fields and layouts asked for, one record each. getRecords answers `{hasErrors, results: [{statusCode, result}]}` (BatchRepresentation, @salesforce/lds-adapters-uiapi).
- `packages/lightning/data/src/records/read.ts`, `wantedOf`: The code and message as the test data of the base record form components has them.
- `packages/lightning/data/src/layouts/record-ui.ts`: The wire adapter getRecordUi, which the record forms read: records, their object infos and the layouts of source. The keys are those of RecordUiRepresentation (@salesforce/lds-adapters-uiapi).
- `packages/lightning/data/src/layouts/record-ui.ts`, `parentName`: The Id too: the form code reads it off the nested record.
- `packages/lightning/data/src/layouts/record-ui.ts`, `layoutOf`: The layout, when source has one; a form that names its own fields does without it.
- `packages/lightning/data/src/layouts/record-ui.ts`, `getRecordUi.optionalFields`: Every one is optional: a record shows what of it the user may read.
- `packages/lightning/data/src/records/record.ts`: One record in the shape of the UI API's record: the selected fields, queried as the user with their sharing, with relationships as nested records. The keys are those of RecordRepresentation (@salesforce/lds-adapters-uiapi) and of the getRecord test data of trailheadapps/lwc-recipes.
- `packages/lightning/data/src/records/record.ts`, `columns`: The columns a selection queries: its fields, its parents' and the name of each parent, which is the relationship's `displayValue`.
- `packages/lightning/data/src/records/record.ts`, `systemFields`: What the org keeps of every record, read off the data: no permission hides them.
- `packages/lightning/data/src/records/record.ts`, `systemFields`: A record of an object without record types has null in both (the getRecord test data of trailheadapps/lwc-recipes).
- `packages/lightning/data/src/records/record.ts`, `represent.own`: A lookup of several objects gives the parent its own object.
- `packages/lightning/data/src/records/selection.ts`, `select.relation`: A relationship asked for without a field of it, which the UI API gives as the nested record.
- `packages/lightning/data/src/records/selection.ts`, `select.before`: Kept only once the whole path is readable: a refused optional field leaves no empty relationship.
- `packages/lightning/data/src/records/write.ts`, `valueOf`: A value as a component gives it: a form's text for a number or a checkbox is read as one, and an empty text is null.
- `packages/lightning/data/src/records/write.ts`, `updateRecord`: The UI API reference, "Update a Record", `handleOwnerChange`: the update completes and the resource answers 404.
- `packages/project/src/live/live-org-record-ui.test.ts`: The published form code reads the parent's Id off the nested record.
