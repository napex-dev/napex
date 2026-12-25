# Component preview

## Live in a browser, over the seed data

Agents write Jest tests without trouble. What they cannot do is see a component work with its Apex. `napex preview` serves every component of the project, runs its Apex for real and reloads on save. It does not replace Jest, and it adds no screenshot or click command, because browsers and agents have those.

- **The URL is the state**: the record, properties, user, width and mocks. A person and an agent with one URL see the same thing.
- **A mock is always visible as one**, on the page and in the log. Named sets of mocks are **preview states**, kept in the project outside deployed source.
- **A Gap shows as a Gap**, even when the component catches the error.
- **A callout is never sent.** A click in a preview must not reach a live system.
- **It serves this machine only.** It runs the project's code and shows its data, so it listens on `127.0.0.1` and refuses a foreign `Host` or `Origin`.

## One org, many transactions

The preview keeps one org alive across calls and code changes. Each call and each job is a transaction of its own, with its own statics and limits, and is kept only if it succeeds. Setup records keep their Ids across reloads. The CSV files are never written.

A chosen user is a real User row. Class access is checked on the class a component calls, not on those it calls in turn. A profile that source does not hold leaves access unknown, and the call runs with a warning.

## Base components

Salesforce's published `lightning-base-components` are used as they are. The record forms come from Salesforce's archived [base-components-recipes](https://github.com/salesforce/base-components-recipes) (MIT). `input-field`, `record-picker` and `quick-action-panel` are in neither and are Napex's own, built from the documentation. Copies of Salesforce's `input-field` in public repositories have no licence from Salesforce: don't use them, and don't read them to write ours.

## The interface is built, the frame is plain

The pages around the component are React with shadcn components and Tailwind, in `packages/lightning/preview/ui`: menus and dialogs come accessible that way. The component runs in a frame of its own with Salesforce's design system, and no React or Tailwind gets near it.

It is the one part of Napex that is built. The npm package holds the build, a clone builds it when it is missing or old, and it is not committed. Ink is selection, red an error, green well, amber what is mocked or unsaved.

## Apex that takes long

The org runs in a thread of its own, so the page, hot reload and Ctrl-C work while Apex runs. After a few seconds the log shows the call with a **Stop** button, and after 60 seconds it stops by itself. A stopped call is rolled back and the data from before it stays. Saving Apex stops a call that is taking long. Should the org not answer a stop (a regular expression that never ends, say), its thread is ended and the log says the data went back to the seed.

## HTTP calls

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

## Differences from the org

### Records and object info

| Module | Answered |
| --- | --- |
| `uiRecordApi` | `getRecord`, `getRecords`, `getRecordUi`, `getRecordCreateDefaults`, `createRecord`, `updateRecord`, `deleteRecord`, `notifyRecordUpdateAvailable`, `getRecordNotifyChange`, `getFieldValue`, `getFieldDisplayValue`, `generateRecordInputForCreate`, `generateRecordInputForUpdate`, `createRecordInputFilteredByEditedFields` |
| `uiObjectInfoApi` | `getObjectInfo`, `getObjectInfos`, `getPicklistValues`, `getPicklistValuesByRecordType` |

- Calls run as the page's user, with their object and field access and sharing. An unreadable field in `fields` is an error, one in `optionalFields` is left out. A write is a real save (triggers, validation rules, flows, field history) that rolls back when it fails.
- Components on a page share one record cache: a write or a notify makes the wires that hold the record fetch it again, and `refreshApex` works on these wires. An Apex write alone refreshes nothing, as in the org.
- Each call is in the **Calls** tab under `lightning/<module>.<name>`, and can be mocked like Apex.
- `layoutTypes` and `getRecordCreateDefaults` read the layouts of your source: the page layout the user's profile assigns (or the object's only one) and the compact layout the object or record type assigns. Without one the call is a Gap.
- What the schema does not hold is left out with a warning on the call (theme and sort properties of object info) or is a Gap (the values of a picklist that are in no source). Error codes, messages and formatted `displayValue` texts are recorded in the UI API cases; what no recording pins down is a Gap, among it a required field that is none or unreadable, whose message holds the org's own query.

### Record forms

`lightning-record-form`, `record-edit-form`, `record-view-form`, `output-field` and `messages` are Salesforce's archived [base-components-recipes](../../../packages/lightning/preview/src/recipes/README.md), so their look may differ from today's org. Their events and values follow the browser recording (cases browser/probe). They read and write through the adapters above.

`lightning-input-field` is Napex's own, written from the documented attributes (`field-name`, `value`, `variant`, `disabled`, `read-only`, `required`, `dirty`), methods (`reset`, `clean`, `reportValidity`) and `change` event, over the published inputs, combobox, dual listbox and Napex's record picker.

- Labels, help text, required, length, scale and picklist values come from object info. A field the user may not edit is shown read-only, one they may not read is left out.
- A lookup of two or three objects has a choice of object above the picker. It has no **Recent Items** heading and no "New ..." row.
- A **Gap**: rich text fields, location fields, lookups of more than three objects, and `record-form` where `layout-type` finds no fields.
- A form needs a page layout in your source wherever the org would read one: `layout-type`, and creating a record.
- Compared with a standard SLDS 1 edit form from an org: required text and its error, picklist, date, checkbox, text area and lookup. The date input is brought to it in two places: a date of a digits-only pattern is written by the pattern, not by `Intl`, and the calendar icon has the size of its room (SLDS 1 only). The date and number formats of nine locales are the org's (cases browser/i18n); in another locale a component that reads one stops with a **Gap**.
- Appearance not compared with an org: the note under a calculated field, the look in SLDS 2, `label-inline` and `label-hidden`.

### Quick action panel and record picker

They are built on the SLDS blueprints and the published combobox from the component reference, whose pages were read only as a search engine quotes them. So the look and the small behaviour may differ from the org's.

`lightning-quick-action-panel` has `header`, the body and the `footer` slot, laid out as the SLDS modal. In the quick action modal host the preview's own header gives way to it.

`lightning-record-picker` has `object-api-name`, `value`, `label`, `placeholder`, `variant="label-hidden"`, `field-level-help`, `required`, `disabled`, `message-when-value-missing`, `message-when-bad-input`, `display-info`, `matching-info` and `filter`; the `change`, `ready` and `error` events; and `clearSelection`, `focus`, `blur`, `checkValidity`, `reportValidity` and `setCustomValidity`.

- Searches run as the page's user, with their object access, field access and sharing. A field of `display-info` or `matching-info` that the user cannot read is a **Gap**.
- The calls are in the **Calls** tab as `lightning/recordPicker.record` (on load and for a `value`) and `lightning/recordPicker.search`, and can be mocked: the first answers `{"object": {"apiName", "label", "labelPlural"}, "record": {"id", "primary", "additional"} | null}`, the second `{"records": [{"id", "primary", "additional"}]}`.
- `filter` takes `eq`, `ne`, `lt`, `gt`, `lte`, `gte`, `like`, `in` and `nin` over text, number, date and datetime fields (`like` over text only), `eq`, `ne`, `in` and `nin` over Ids and lookups, and `eq` and `ne` over checkboxes, with `filterLogic` of `AND`, `OR`, `NOT` and parentheses. A date is `{"value": "2026-01-31"}` or `{"literal": "TODAY"}` (also `YESTERDAY`, `TOMORROW`, `THIS_`/`LAST_`/`NEXT_` `WEEK`, `MONTH`, `QUARTER`, `YEAR`, and `LAST_90_DAYS`/`NEXT_90_DAYS`).
- Anything else in a `filter` is a **Gap**, and the picker searches nothing: multi-select picklists (`includes`, `excludes`), date ranges, lookups of several objects in a path, other operators and properties. A filter that is wrong (a field the user cannot read, a value of another type, a `filterLogic` that does not name every criterion) is a Gap, and so is more than one additional field of `display-info`.
- A click on the empty picker raises a **Gap** and offers nothing: the org's standard lookup shows **Recent Items** there, the preview holds no recently viewed records, and what the picker itself shows is not recorded. A custom object's icon is its tab's (`motif` of the CustomTab in source); without one it is `standard:record`, and a standard object's is guessed from its name.
- Unlike the standard form's lookup, there is no "New ..." row, which the reference does not give the picker.
- As recorded (`cases/browser/probe.expected.json`): a search offers the first 100 matches by Id, which for records made locally is the order they were made (the org's picker asks for no order), takes the term as typed, spaces and `%` `_` included, and matches inside a word unless `matching-info` says `startsWith`. An object that is none gives `error` with `ERR_RP003` when the picker loads; a `display-info` or `matching-info` field that is none gives `ERR_RP008` at the search.
- Not recorded from an org: the default placeholder and messages, "No matching records", what an unreadable field of `display-info` or `matching-info` does in the org, that `clearSelection()` and a `value` set from outside fire no `change`, that `filter` is not applied to such a value, and every other `error` of the component.
