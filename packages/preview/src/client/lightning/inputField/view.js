// What the template of `lightning-input-field` reads: which control it draws, and its label, options and shown value.

import { attributesOf, nameFieldsOf } from './compound.js';
import { editableOf, requiredOf, stepOf, targetsOf } from './control.js';

const TEXTUAL = ['text', 'email', 'tel', 'url', 'date', 'datetime', 'time'];
const NUMERIC = ['number', 'currency', 'percent'];
const FORMATTERS = { number: 'decimal', currency: 'currency', percent: 'percent-fixed' };

/** The component's base class with these getters over its fields. */
export const withView = (Base) =>
    class extends Base {
        get editable() {
            return !!this.info && editableOf(this.parts, this.createMode);
        }

        get isStatic() {
            return !!this.info && !this.editable;
        }

        get label() {
            return this.layoutLabel || this.info.label;
        }

        get helpText() {
            return this.info.inlineHelpText || undefined;
        }

        get isRequired() {
            return this._required || this.layoutRequired || requiredOf(this.parts);
        }

        /** The variant of the published component: as asked, else by the form's density. */
        get inputVariant() {
            return this._rawVariant ?? (this.alignment === 'horizontal' ? 'label-inline' : 'label-stacked');
        }

        get showStaticLabel() {
            return this.inputVariant !== 'label-hidden';
        }

        get staticClass() {
            const layout = this.inputVariant === 'label-inline' ? 'horizontal' : 'stacked';
            return `slds-form-element slds-form-element_${layout}`;
        }

        get isTextual() {
            return this.editable && TEXTUAL.includes(this.kind);
        }

        get isNumeric() {
            return this.editable && NUMERIC.includes(this.kind);
        }

        get isCheckbox() {
            return this.editable && this.kind === 'checkbox';
        }

        get isTextarea() {
            return this.editable && this.kind === 'textarea';
        }

        get isPicklist() {
            return this.editable && this.kind === 'picklist';
        }

        get isMultipicklist() {
            return this.editable && this.kind === 'multipicklist';
        }

        get isAddress() {
            return this.editable && this.kind === 'address';
        }

        get isName() {
            return this.editable && this.kind === 'name';
        }

        get isLookup() {
            return this.editable && this.kind === 'lookup' && !!this.target;
        }

        get isUnsupported() {
            if (!this.editable) return false;
            return this.kind === 'unsupported' || this.kind === 'richtext' || (this.kind === 'lookup' && !this.target);
        }

        get gapText() {
            const what = this.kind === 'richtext' ? 'rich text' : this.info.polymorphicForeignKey ? 'a lookup of several objects' : this.info.dataType;
            return `lightning-input-field ${this._fieldName}: ${what} is not supported in preview`;
        }

        get targets() {
            return targetsOf(this.info);
        }

        /** The object a lookup is picked from: the chosen one, else that of the record it holds, else the first. */
        get target() {
            const held = this.record?.fields[this.info.relationshipName]?.value?.apiName;
            const targets = this.targets;
            return [this.chosenObject, held].find((name) => targets.includes(name)) ?? targets[0];
        }

        get hasObjectChoice() {
            return this.isLookup && this.targets.length > 1;
        }

        get objectOptions() {
            return this.targets.map((name) => ({ label: name, value: name }));
        }

        get inputType() {
            return this.kind;
        }

        get formatter() {
            return FORMATTERS[this.kind];
        }

        get step() {
            return stepOf(this.info.scale);
        }

        get maxLength() {
            return this.info.length || undefined;
        }

        get text() {
            return this.state.current ?? '';
        }

        get checked() {
            return !!this.state.current;
        }

        get comboboxOptions() {
            return [{ label: '--None--', value: '' }, ...this.options.map(({ label, value }) => ({ label, value }))];
        }

        get comboboxDisabled() {
            return this._disabled || (!!this.info.controllerName && !this.options.length);
        }

        get listOptions() {
            return this.options.map(({ label, value }) => ({ label, value }));
        }

        get selected() {
            return this.state.current ? this.state.current.split(';') : [];
        }

        get uneditableChoice() {
            return this._disabled || this._readOnly;
        }

        get compoundValue() {
            return attributesOf(this.parts, this.state.current);
        }

        get nameFields() {
            return nameFieldsOf(this.parts);
        }

        get salutations() {
            return [{ label: '--None--', value: '' }, ...(this.picklists.Salutation?.values ?? [])];
        }

        // What a field that cannot be edited shows.

        get isStaticPlain() {
            return !['checkbox', 'lookup', 'richtext', 'address', 'name'].includes(this.kind);
        }

        get isStaticCheckbox() {
            return this.kind === 'checkbox';
        }

        get isStaticLookup() {
            return this.kind === 'lookup';
        }

        get isStaticRichText() {
            return this.kind === 'richtext';
        }

        get isStaticAddress() {
            return this.kind === 'address';
        }

        get isStaticName() {
            return this.kind === 'name';
        }

        get displayValue() {
            const held = this.record.fields[this._fieldName];
            if (this.kind === 'lookup') return this.record.fields[this.info.relationshipName]?.displayValue ?? this.state.current;
            return held?.displayValue ?? this.state.current;
        }

        get calculated() {
            return this.info.calculated;
        }
    };
