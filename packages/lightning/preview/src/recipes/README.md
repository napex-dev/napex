# Record form components

Served by `napex preview` as `lightning/<name>`: the base components that the `lightning-base-components` package lacks.

- Source: https://github.com/salesforce/base-components-recipes, `force-app/main/default/lwc/`
- Commit: `9c5f95d4e0cd5434a2b8373405e4f6c7657c88e8` (30 May 2023)
- Licence: MIT, in [LICENSE](LICENSE). Each file keeps its copyright notice.

Taken: `recordForm`, `recordEditForm`, `recordViewForm`, `outputField`, `messages`, `recordEditUtils`, `recordUtils`, `fieldUtils`, `fieldDependencyManager` and `formDensityUtilsPrivate`. `formattedLookup` and the utilities are those of the installed package.

Changed from the published code, and nothing else unless a comment marked `Napex:` says so:

- Imports of `c/...` are `lightning/...`, and tags and selectors `c-...` are `lightning-...`, so that a project's `<lightning-output-field>` is found.
- Labels are imported as the installed package publishes them (`@salesforce/label/LightningRecordForm.save`).
- The `js-meta.xml` files are left out.
- `outputField`: a Time field is shown with `lightning-formatted-date-time`, as hour and minute; the published code shows nothing.
- `recordEditForm`: a submit with an invalid field no longer calls `form.reportValidity()`, which opened the browser's own bubble over the field's message; a form of an org was not seen to show one.
- `fieldUtils`: `getFieldsForLayout` keeps each item's `required`, for a form that asked for a layout, so that the field has its star.
- `recordForm`: the `load` event carries `layoutUserStates` and `picklistValues`, as a form of an org does; reading a list in `picklistValues` that the preview does not hold is a Gap.
