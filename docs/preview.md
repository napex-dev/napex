# Component preview

`napex preview` shows your Lightning web components running in a browser, with their Apex running over your [seed data](configuration.md#seed-data). Nothing is deployed and no org is called. It does not replace Jest tests: it is for seeing and using a component. [ADR 0051](adr/0051-a-component-is-previewed-live-over-the-seed-data-with-each-call-real-or-mocked.md) has the design.

```sh
napex preview --seed org-data                  # the start page: every component
napex preview invoiceList --seed org-data \
  --record-id 001000000000001AAA --prop title="Open invoices" --width 375
```

It needs an install of Napex only. Run it from inside your project.

## Optional dependencies

What only the preview uses is an optional dependency of Napex: `@babel/parser`, `@lwc/compiler`, `@lwc/engine-dom`, `@lwc/synthetic-shadow`, `@salesforce-ux/design-system`, `es-module-lexer` and `lightning-base-components`. npm installs them unless told not to. A CI job that only runs tests can leave them out, which makes the install smaller:

```sh
npm install --prefix ../napex-ci @napex/cli --omit=optional
```

npm ignores the flag for a global install (`-g`), so [install it into a folder](ci.md#a-smaller-install). Every other command then works as before, and `napex preview` says which packages are missing. Install Napex again without the flag to get them.

## The page

The component is in a frame of its own, so the panel's styles never reach it. The bar above it holds the preview state (with Save, Save as and Revert), the width buttons (Full, Phone, Tablet, Sidebar, Main; in a narrow window the width is chosen in the menu instead), the connection and a menu with Restart, "Open frame only", the host (page or quick action modal), SLDS 1 or 2, callout mocks, the theme and Reset data. A chip says when something is mocked, another when the user is not the project's. The panel beside it has four tabs:

- **Calls**: each Apex call and the async jobs that ran after it, with its arguments, result or error, debug lines and duration. Errors, mocked and waiting calls are marked. Toasts, console lines, navigation and reloads are behind **Show events**.
- **Mocks**: how each imported method and adapter answers.
- **Component**: `objectApiName`, `recordId`, a picker that searches the records by name, and an editor for each `@api` property, typed from the source and the `js-meta.xml`. A change is set on the running component.
- **User**: the user calls run as.

**Reset data** goes back to the seed data, after asking. What the page shows is in the URL, so a copied link shows the same thing; "Open frame only" opens the component alone, at `/frame/<component>` with the same parameters.

SLDS 2 is published under Salesforce's terms of use rather than an open source licence, so Napex does not install it. `npm install @salesforce-ux/design-system-2` in your project (or beside Napex) turns it on.

The panel docks at the right or the bottom, is resized by dragging its edge (or with the arrow keys on it) and can be hidden. Its place, size, tab and filter are remembered in the browser.

The pages are light or dark as your system is, or as you choose under **Theme** in the menu. The component itself is always light, as in the org.

A property the source and the meta file give no type gets `true`, `false`, `null`, a number or JSON as such, and anything else as text. The form factor follows the width preset: Phone is `Small`, Tablet `Medium`, and the others, Sidebar too, are `Large`.

## Apex that takes long

The org runs in a thread of its own, so the page, hot reload and Ctrl-C work while Apex runs. After a few seconds the log shows the call with a **Stop** button, and after 60 seconds it stops by itself. A stopped call is rolled back and the data from before it stays. Saving Apex stops a call that is taking long. Should the org not answer a stop (a regular expression that never ends, say), its thread is ended and the log says the data went back to the seed.

## Saving a file

| You save | What happens |
| --- | --- |
| A component's HTML or CSS | Swapped in place; the component keeps its state |
| A component's JavaScript or meta file, a new or removed file | The component starts again with the same properties |
| An Apex class or trigger, or other metadata | The org is reloaded over the records as they are, and the wires fetch again |
| Labels, static resources | As above, and the component starts again |

A compile error is shown in the terminal and the log with its file, line and code, and over the components that load the broken file; an Apex one over the component whose call runs into it. The save that mends it clears it, also when the mend is elsewhere, such as the missing component now being there.

## What runs, and what is a Gap

- Base components are Salesforce's published [`lightning-base-components`](https://www.npmjs.com/package/lightning-base-components). `lightning-record-picker` and `lightning-quick-action-panel` are not published and are Napex's own ([below](#quick-action-panel-and-record-picker)), and so is `lightning-input-field`; the other record form components are from base-components-recipes ([below](#record-forms)). Any other that is not published (`lightning-input-rich-text`, ...) is a box that says so.
- `@salesforce/apex` (wired and imperative, `refreshApex`), `schema`, `label`, `resourceUrl`, `user`, `customPermission`, `userPermission`, `i18n`, `client/formFactor` and `messageChannel` are answered from your source and the [project flags](cli.md#project-flags). `--locale` gives formats and the first day of the week; the names of months and days follow the user's language (`User.LanguageLocaleKey`, `en_US` unless the user says otherwise).
- `lightning/platformShowToastEvent`, `toast`, `modal`, `alert`, `confirm`, `prompt`, `navigation`, `platformResourceLoader`, `messageService`, `actions`, `refresh` and `flowSupport` work. Navigating to another component of the project opens it; any other target is announced and logged.
- `lightning/uiRecordApi` and `lightning/uiObjectInfoApi` are answered over the same records as your Apex ([below](#records-and-object-info)).
- The other `lightning/ui*Api` modules (related lists, list views, ...), GraphQL, `lightning/empApi` and Apex continuations are not built. Each shows as a **Gap** on the page and in the log, even when the component catches the error.

A `cacheable=true` method that inserts a custom setting (`insert` when `getOrgDefaults()` finds none) fails here, as we believe it does in the org. Put the row in the seed data as `<Setting__c>.csv`, with the org's Id as its owner for the org default:

```csv
SetupOwnerId,Flag__c
00D5B2000000001UAA,on
```

## Records and object info

| Module | Answered |
| --- | --- |
| `uiRecordApi` | `getRecord`, `getRecords`, `getRecordUi`, `getRecordCreateDefaults`, `createRecord`, `updateRecord`, `deleteRecord`, `notifyRecordUpdateAvailable`, `getRecordNotifyChange`, `getFieldValue`, `getFieldDisplayValue`, `generateRecordInputForCreate`, `generateRecordInputForUpdate`, `createRecordInputFilteredByEditedFields` |
| `uiObjectInfoApi` | `getObjectInfo`, `getObjectInfos`, `getPicklistValues`, `getPicklistValuesByRecordType` |

- Calls run as the page's user, with their object and field access and sharing. An unreadable field in `fields` is an error, one in `optionalFields` is left out. A write is a real save (triggers, validation rules, flows, field history) that rolls back when it fails.
- Components on a page share one record cache: a write or a notify makes the wires that hold the record fetch it again, and `refreshApex` works on these wires. An Apex write alone refreshes nothing, as in the org.
- Each call is in the **Calls** tab under `lightning/<module>.<name>`, and can be mocked like Apex.
- `layoutTypes` and `getRecordCreateDefaults` read the layouts of your source: the page layout the user's profile assigns (or the object's only one) and the compact layout the object or record type assigns. Without one the call is a Gap.
- What the schema does not hold is left out with a warning on the call (theme and sort properties of object info) or is a Gap (the values of a picklist that are in no source). The exact error codes, messages and formatted `displayValue` texts are not recorded from an org.

## Record forms

`lightning-record-form`, `record-edit-form`, `record-view-form`, `output-field` and `messages` are Salesforce's archived [base-components-recipes](../packages/preview/src/recipes/README.md), so they may differ from today's org. They read and write through the adapters above.

`lightning-input-field` is Napex's own, written from the documented attributes (`field-name`, `value`, `variant`, `disabled`, `read-only`, `required`, `dirty`), methods (`reset`, `clean`, `reportValidity`) and `change` event, over the published inputs, combobox, dual listbox and Napex's record picker.

- Labels, help text, required, length, scale and picklist values come from object info. A field the user may not edit is shown read-only, one they may not read is left out.
- A lookup of two or three objects has a choice of object above the picker. It has no **Recent Items** heading and no "New ..." row.
- A **Gap**: rich text fields, location fields, lookups of more than three objects, and `record-form` where `layout-type` finds no fields.
- A form needs a page layout in your source wherever the org would read one: `layout-type`, and creating a record.
- Compared with a standard SLDS 1 edit form from an org: required text and its error, picklist, date, checkbox, text area and lookup. The date input is brought to it in two places: a date of a digits-only pattern is written by the pattern, not by `Intl`, and the calendar icon has the size of its room (SLDS 1 only). `da_DK` dates are `dd-MM-yyyy` in inputs; `output-field` still writes them as `Intl` does (`05.03.2026`), and the org's formats of other locales are not recorded.
- Not recorded from an org: the note under a calculated field, the `change` event's detail beyond `value` and `checked`, the look in SLDS 2, `label-inline` and `label-hidden`.

## Quick action panel and record picker

They are built on the SLDS blueprints and the published combobox from the component reference, whose pages were read only as a search engine quotes them. So the look and the small behaviour may differ from the org's.

`lightning-quick-action-panel` has `header`, the body and the `footer` slot, laid out as the SLDS modal. In the quick action modal host the preview's own header gives way to it.

`lightning-record-picker` has `object-api-name`, `value`, `label`, `placeholder`, `variant="label-hidden"`, `field-level-help`, `required`, `disabled`, `message-when-value-missing`, `message-when-bad-input`, `display-info`, `matching-info` and `filter`; the `change`, `ready` and `error` events; and `clearSelection`, `focus`, `blur`, `checkValidity`, `reportValidity` and `setCustomValidity`.

- Searches run as the page's user, with their object access, field access and sharing. An unreadable field of `display-info` or `matching-info` is left out with a warning on the call.
- The calls are in the **Calls** tab as `lightning/recordPicker.record` (on load and for a `value`) and `lightning/recordPicker.search`, and can be mocked: the first answers `{"object": {"apiName", "label", "labelPlural"}, "record": {"id", "primary", "additional"} | null}`, the second `{"records": [{"id", "primary", "additional"}]}`.
- `filter` takes `eq`, `ne`, `lt`, `gt`, `lte`, `gte`, `like`, `in` and `nin` over text, number, date and datetime fields (`like` over text only), `eq`, `ne`, `in` and `nin` over Ids and lookups, and `eq` and `ne` over checkboxes, with `filterLogic` of `AND`, `OR`, `NOT` and parentheses. A date is `{"value": "2026-01-31"}` or `{"literal": "TODAY"}` (also `YESTERDAY`, `TOMORROW`, `THIS_`/`LAST_`/`NEXT_` `WEEK`, `MONTH`, `QUARTER`, `YEAR`, and `LAST_90_DAYS`/`NEXT_90_DAYS`).
- Anything else in a `filter` is a **Gap**, and the picker searches nothing: multi-select picklists (`includes`, `excludes`), date ranges, lookups of several objects in a path, other operators and properties. A filter that is wrong (a field the user cannot read, a value of another type, a `filterLogic` that does not name every criterion) is an `error` event with `ERR_RP005`.
- A click on the empty picker offers the first 10 records by name, under no heading. The org's standard lookup shows **Recent Items** there; the preview holds no recently viewed records, and the reference was not seen to say what the picker shows.
- Unlike the standard form's lookup, there is no "New ..." row, which the reference does not give the picker.
- A custom object has the icon `standard:record`, not its tab's.
- Not recorded from an org: the number of results, their order, the default placeholder and messages, "No matching records", that `clearSelection()` and a `value` set from outside fire no `change`, that `filter` is not applied to such a value, and every `error` other than the `ERR_RP005` code.

## For agents

Everything the panel sets has a flag or a URL parameter, except mocked answers (a state file, or `POST /api/draft`) and Reset data (`POST /api/reset`).

| Flag | URL parameter | What it sets |
| --- | --- | --- |
| `--state <name>` | `state` | A preview state of the component |
| `--record-id <id>` | `recordId` | The record |
| `--prop <name>=<value>` | `p.<name>` (`objectApiName` is its own parameter) | An `@api` property |
| `--width <pixels>` | `width` (and `device`: `phone`, `tablet` or `desktop`) | The component area |
| `--as <username>` | `user` | An existing user |
| `--as-profile <name>`, `--as-perms <a,b>`, `--as-psgs <a,b>`, `--as-role <name>` | `profile`, `permsets`, `psgs`, `role` | A made-up user |
| `--callout-mock <Class>` | `callout` | The `HttpCalloutMock` that answers callouts |
| `--host page\|modal` | `host` | A record page or a quick action modal |
| `--slds 1\|2` | `slds` | The design |

A state is kept in `napex-preview/<component>.json` at the project's root, outside the package directories. A state has any of `mocks`, `props`, `recordId`, `objectApiName`, `user` (`{"username"}` or `{"profile", "permissionSets", "permissionSetGroups", "role"}`) and `calloutMock`. A mock is by `Class.method`, or `lightning/module.name` for an adapter, and has `result`, `error` (a message or the whole body) or `never`, with an optional `delay` in milliseconds; `delay` alone delays the real answer.

```json
{
  "states": {
    "broken": {
      "recordId": "001000000000001AAA",
      "mocks": {
        "InvoiceController.getInvoices": { "result": [{ "Name": "INV-1" }] },
        "InvoiceController.send": { "error": "The mail server is down" },
        "lightning/uiRecordApi.getRecord": { "delay": 2000 }
      }
    }
  }
}
```

The panel's changes go through the server, as JSON:

- `POST /api/draft` with `{"component", "search", "changes"}` holds unsaved mocks: `search` is the page's query string, and `changes` maps a name to a mock, to `null` (the real answer) or to `"state"` (what the state says). It answers `{"draft": "<id>"}`, and `?draft=<id>` in the URL uses them. No `draft` in the answer means none are left.
- `POST /api/save` with `{"component", "search", "name", "props"}` writes what that URL shows as the state `name`, with `props` as JSON values over the state's.
- `POST /api/reset` with `{}` goes back to the seed data.


`napex preview <component> ...` prints the URL of that state. Before it does, it compiles the component, the components it loads and the Apex it imports, so broken code is told without opening the page. It warns of a `--prop` the component does not have and of a `--record-id` the data does not have.

When a preview of the project already runs, the command prints the URL on it, what is wrong with the component, and the last 20 log entries, and exits. It says so when the running one has another seed, other project flags or another port.

With `--json` the first line is `{"type":"ready","url",...,"warnings":[],"problems":[]}` (a second command adds `"running":true` and `"log"`). The running preview then writes one object per line: `load`, `call`, `job`, `running`, `toast`, `console`, `gap`, `navigate`, `message`, `compile` and `reload` entries.

`GET /api/state` on the server answers `{"log": [...], "problems": [...], "running": {...} | null}`: the last 500 entries, the compile problems now (each with `loadedBy`, the components that load the file) and the Apex that is taking long. `POST /api/stop` with `{"run": <running.run>}` stops it.

In the browser, the frame's `<html data-napex="ready">` (or `failed`) says the component has been created.

The server listens on `127.0.0.1` and refuses requests with a foreign `Host` or `Origin`, since it runs your project's code.
