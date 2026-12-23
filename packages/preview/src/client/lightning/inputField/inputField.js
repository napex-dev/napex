// `lightning-input-field`: Napex's own, written from the documented attributes and methods over published components.
// The methods a form calls are those the stub of @salesforce/sfdx-lwc-jest names and those the recipes' form code calls.

import { LightningElement, api, track } from 'lwc';
import { normalizeBoolean } from 'lightning/utilsPrivate';
import { gap } from '/client/runtime.js';
import { attributesOf, changedOf, partsOf, valuesOf } from './compound.js';
import { controlOf, editableOf } from './control.js';
import { messageFor } from './errors.js';
import { blank, clean, given, isDirty, loaded, reset, typed } from './state.js';
import { withView } from './view.js';

const CONTROLLING = ['picklist', 'multipicklist', 'checkbox'];

export default class InputField extends withView(LightningElement) {
    @api autocomplete;

    @track state = blank();
    @track info;
    @track options = [];
    /** The object chosen for a lookup of several. */
    chosenObject;

    parts = [];
    kind;
    picklists = {};
    record;
    layoutLabel;
    layoutRequired = false;
    alignment;
    createMode = false;
    wired = false;
    serverError = '';
    _fieldName;
    _rawVariant;
    _disabled = false;
    _readOnly = false;
    _required = false;

    @api get fieldName() {
        return this._fieldName;
    }
    set fieldName(value) {
        this._fieldName = value?.fieldApiName ?? value;
    }

    @api get value() {
        const value = this.state.current;
        if (!value || typeof value !== 'object') return value;
        // Only what the user may set of a compound field is submitted.
        return Object.fromEntries(
            Object.entries(value).filter(([name]) => {
                const part = this.parts.find((f) => f.apiName === name);
                return !part || editableOf([part], this.createMode);
            })
        );
    }
    set value(value) {
        const before = this.state.current;
        given(this.state, value);
        if (this.state.current !== before) this.tellDependents();
    }

    @api get variant() {
        return this._rawVariant ?? 'standard';
    }
    set variant(value) {
        this._rawVariant = value;
    }

    @api get disabled() {
        return this._disabled;
    }
    set disabled(value) {
        this._disabled = normalizeBoolean(value);
    }

    /** True too for a field that is not editable or not there: a form does not submit it. */
    @api get readOnly() {
        return this._readOnly || !this.editable;
    }
    set readOnly(value) {
        this._readOnly = normalizeBoolean(value);
    }

    @api get required() {
        return this._required;
    }
    set required(value) {
        this._required = normalizeBoolean(value);
    }

    @api get dirty() {
        return isDirty(this.state);
    }

    @api reset() {
        reset(this.state);
        this.setErrors({});
        this.tellDependents();
        // The controlling field, reset after this one, clears it: once all are reset, this one is reset again.
        if (this.info?.controllerName) queueMicrotask(() => reset(this.state));
    }

    @api clean() {
        clean(this.state);
    }

    @api reportValidity() {
        // A save's error is answered by the next save: it does not keep the form from being sent again.
        if (this.serverError) this.showError('');
        return this.control?.reportValidity?.() ?? true;
    }

    @api setErrors(error) {
        const message = messageFor(error, [this._fieldName, ...this.parts.map((f) => f.apiName)]);
        if (message || this.serverError) this.showError(message);
    }

    @api wireRecordUi(data) {
        const info = data.objectInfo.fields[this._fieldName];
        this.wired = true;
        // A field the user may not read is not in object info, and is left out.
        if (!info) {
            this.info = undefined;
            return;
        }
        const kind = controlOf(info);
        const compound = kind === 'address' || kind === 'name';
        const parts = compound ? partsOf(data.objectInfo, info.apiName) : [info];
        const { record } = data;
        // Until the form has asked for this field, the record does not hold it.
        if (!parts.some((f) => record.fields[f.apiName])) return;

        this.info = info;
        this.kind = kind;
        this.parts = parts;
        this.record = record;
        this.createMode = !!data.createMode;
        this.layoutLabel = data.layoutFieldData?.[this._fieldName]?.label;
        this.layoutRequired = !!data.layoutFieldData?.[this._fieldName]?.required;
        this.alignment = data.labelAlignment;
        const held = compound ? valuesOf(parts, record) : record.fields[info.apiName].value;
        loaded(this.state, kind === 'checkbox' ? !!held : (held ?? this.picklistDefault()));
        if ((kind === 'unsupported' || kind === 'richtext') && !this.isStatic) gap(this.gapText);
        else if (kind === 'lookup' && !this.target && !this.isStatic) gap(this.gapText);
    }

    @api wirePicklistValues(values) {
        this.picklists = values;
        const own = values[this._fieldName];
        if (own) {
            // A dependent picklist offers nothing until the form has told it its controlling value.
            this.options = this.info?.controllerName ? [] : own.values;
            if (this.createMode && this.state.current === null) loaded(this.state, this.picklistDefault());
        }
        if (CONTROLLING.includes(this.kind)) {
            this.dispatch('registerfielddependency', {
                fieldName: this._fieldName,
                fieldElement: this.template.host
            });
        }
    }

    /** @deprecated in the published stub; the form uses updateFieldOptions. */
    @api updateDependentField() {}

    @api updateFieldOptions(fieldName, options) {
        if (fieldName === this._fieldName) this.options = options ?? [];
    }

    @api getFieldValue() {
        return this.state.current;
    }

    @api setFieldValue(value) {
        typed(this.state, value);
        this.dispatch('updatedependentfields', { fieldName: this._fieldName, value });
    }

    renderedCallback() {
        if (!this.wired) this.dispatch('registerinputfield', {});
    }

    /** The form gives the picklists this field controls their options. */
    tellDependents() {
        if (CONTROLLING.includes(this.kind)) this.dispatch('updatedependentfields', { fieldName: this._fieldName, value: this.state.current });
    }

    dispatch(type, detail) {
        this.dispatchEvent(new CustomEvent(type, { detail, bubbles: true, composed: true }));
    }

    picklistDefault() {
        return (this.createMode && this.picklists[this._fieldName]?.defaultValue?.value) || null;
    }

    showError(message) {
        this.serverError = message;
        const control = this.control;
        if (!control) return;
        if (this.kind === 'address' || this.kind === 'name') {
            const [first] = Object.keys(attributesOf(this.parts, {}));
            control.setCustomValidityForField?.(message, first);
        } else control.setCustomValidity?.(message);
        control.reportValidity?.();
    }

    handleChange(event) {
        event.stopPropagation();
        const detail = event.detail ?? {};
        let value = detail.value;
        if (this.kind === 'checkbox') value = detail.checked;
        else if (this.kind === 'lookup') value = detail.recordId;
        else if (this.kind === 'multipicklist') value = detail.value.join(';');
        else if (this.kind === 'address' || this.kind === 'name') value = changedOf(this.parts, this.state.current, detail);
        typed(this.state, value);
        this.tellDependents();
        this.clearAnswered();
        this.dispatch('change', this.kind === 'checkbox' ? { value, checked: value } : { value });
    }

    handleObject(event) {
        event.stopPropagation();
        this.chosenObject = event.detail.value;
        // The record chosen is of the object before.
        this.handleChange(new CustomEvent('change', { detail: { recordId: null } }));
    }

    /**
     * A published input keeps its message until it loses focus: going then, it moves what is below from under the click
     * that took the focus, and that click is lost. Here it goes once the value answers it.
     */
    clearAnswered() {
        Promise.resolve().then(() => {
            if (this.control?.checkValidity?.()) this.control.reportValidity();
        });
    }

    get control() {
        return this.template.querySelector('[data-control]');
    }
}
