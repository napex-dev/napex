# Napex writes its own input field, record picker and quick action panel

## Context

These lightning components are not published, or are only stubs, so the preview has to provide them.

## Decision

They are written over published components from the documented attributes and methods, and follow what forms and recipes call.

## Consequences

Timing of validity reports, focus and resets is deliberate, because published inputs otherwise lose clicks or keep old messages.

## In the code

- `packages/lightning/preview/src/client/lightning/inputField/control.js`, `controlOf`: A record type is chosen before the form, not with a lookup.
- `packages/lightning/preview/src/client/lightning/inputField/control.js`, `CHOICE_LIMIT`: A lookup of more objects than this has no choice of object here.
- `packages/lightning/preview/src/client/lightning/inputField/inputField.js`: `lightning-input-field`: Napex's own, written from the documented attributes and methods over published components. The methods a form calls are those the stub of @salesforce/sfdx-lwc-jest names and those the recipes' form code calls.
- `packages/lightning/preview/src/client/lightning/inputField/inputField.js`, `InputField.readOnly`: True too for a field that is not editable or not there: a form does not submit it.
- `packages/lightning/preview/src/client/lightning/inputField/inputField.js`, `InputField.reset`: The controlling field, reset after this one, clears it: once all are reset, this one is reset again.
- `packages/lightning/preview/src/client/lightning/inputField/inputField.js`, `InputField.reportValidity`: A save's error is answered by the next save: it does not keep the form from being sent again.
- `packages/lightning/preview/src/client/lightning/inputField/inputField.js`, `InputField.wireRecordUi`: A field the user may not read is not in object info, and is left out.
- `packages/lightning/preview/src/client/lightning/inputField/inputField.js`, `InputField.wireRecordUi`: Until the form has asked for this field, the record does not hold it.
- `packages/lightning/preview/src/client/lightning/inputField/inputField.js`, `InputField.wirePicklistValues`: A dependent picklist offers nothing until the form has told it its controlling value.
- `packages/lightning/preview/src/client/lightning/inputField/inputField.js`, `InputField.updateDependentField`: @deprecated in the published stub; the form uses updateFieldOptions.
- `packages/lightning/preview/src/client/lightning/inputField/inputField.js`, `InputField.clearAnswered`: A published input keeps its message until it loses focus: going then, it moves what is below from under the click that took the focus, and that click is lost. Here it goes once the value answers it.
- `packages/lightning/preview/src/client/lightning/inputField/state.js`, `given`: The `value` attribute: before the record comes it is where the field starts, later it is an edit.
- `packages/lightning/preview/src/client/lightning/quickActionPanel/quickActionPanel.js`, `QuickActionPanel.connectedCallback`: The quick action modal of the frame gives its own header up for this one (frame.css).
- `packages/lightning/preview/src/client/lightning/recordPicker/recordPicker.js`, `RecordPicker.valueMissingMessage`: Without this the combobox says `required`.
- `packages/lightning/preview/src/client/lightning/recordPicker/recordPicker.js`, `RecordPicker.configure`: A getter of the parent gives an equal object again at each render: nothing to ask anew.
- `packages/lightning/preview/src/client/lightning/recordPicker/recordPicker.js`, `RecordPicker.sync`: What the combobox's validity depends on, set on it now rather than at the next render.
- `packages/lightning/preview/src/client/lightning/recordPicker/recordPicker.js`, `RecordPicker.schedule`: Asks for the object and the chosen record once the properties set together are all there.
- `packages/lightning/preview/src/client/lightning/recordPicker/recordPicker.js`, `RecordPicker.handleRemove`: The focus stays in the picker, on its input.
- `packages/lightning/preview/test/inputfield.test.ts`: A checkbox always has a value, so the form never asks for one.
