// lightning-record-picker, which is not published, built on lightning-grouped-combobox from the component reference.
import { LightningElement, api } from 'lwc';
import { iconOf, optionsOf } from './options.js';
import { errorOf, loadRecord, search } from './requests.js';

/** How long typing rests before a search. */
const DEBOUNCE = 250;

const booleanOf = (value) => value === '' || !!value;

export default class RecordPicker extends LightningElement {
    static delegatesFocus = true;

    @api label;
    @api placeholder;
    @api variant;
    @api fieldLevelHelp;
    @api messageWhenValueMissing;
    @api messageWhenBadInput;

    /** The properties the server is asked with. */
    config = {};
    recordId = null;
    isRequired = false;
    isDisabled = false;
    record;
    object;
    items = [];
    searching = false;
    /** What is typed and not chosen. */
    term = '';
    custom = '';
    /** Why the picker cannot work: its object, configuration or record. */
    failure = '';
    isReady = false;
    /** The requests made, so that only the latest answer counts. */
    loads = 0;
    searches = 0;

    @api
    get objectApiName() {
        return this.config.objectApiName;
    }
    set objectApiName(value) {
        // The record chosen so far is of the object before.
        if (this.config.objectApiName && this.config.objectApiName !== value) this.drop();
        this.configure('objectApiName', value);
    }

    @api
    get displayInfo() {
        return this.config.displayInfo;
    }
    set displayInfo(value) {
        this.configure('displayInfo', value);
    }

    @api
    get matchingInfo() {
        return this.config.matchingInfo;
    }
    set matchingInfo(value) {
        this.configure('matchingInfo', value);
    }

    @api
    get filter() {
        return this.config.filter;
    }
    set filter(value) {
        this.configure('filter', value);
    }

    @api
    get value() {
        return this.recordId;
    }
    set value(value) {
        const next = value || null;
        if (next === this.recordId) return;
        this.drop();
        this.recordId = next;
        this.schedule();
    }

    @api
    get required() {
        return this.isRequired;
    }
    set required(value) {
        this.isRequired = booleanOf(value);
    }

    @api
    get disabled() {
        return this.isDisabled;
    }
    set disabled(value) {
        this.isDisabled = booleanOf(value);
    }

    @api
    clearSelection() {
        // Whether the org fires `change` here is not recorded: it is not fired.
        this.drop();
    }

    @api
    focus() {
        this.combobox?.focus();
    }

    @api
    blur() {
        this.combobox?.blur();
    }

    @api
    checkValidity() {
        this.sync();
        return this.isDisabled || (this.combobox?.checkValidity() ?? true);
    }

    @api
    reportValidity() {
        this.sync();
        return this.combobox?.reportValidity() ?? true;
    }

    @api
    setCustomValidity(message) {
        this.custom = message ?? '';
        this.sync();
    }

    get combobox() {
        return this.template.querySelector('lightning-grouped-combobox');
    }

    get pill() {
        if (!this.record) return undefined;
        return { iconName: iconOf(this.config.objectApiName), label: this.record.primary, iconAlternativeText: this.object?.label };
    }

    get hasRecord() {
        return !!this.record;
    }

    get shownPlaceholder() {
        // The org's default is not recorded.
        return this.placeholder ?? (this.object ? `Search ${this.object.labelPlural}...` : 'Search...');
    }

    /** Without this the combobox says `required`. */
    get valueMissingMessage() {
        return this.messageWhenValueMissing || 'Complete this field.';
    }

    configure(key, value) {
        // A getter of the parent gives an equal object again at each render: nothing to ask anew.
        if (JSON.stringify(value) === JSON.stringify(this.config[key])) return;
        this.config = { ...this.config, [key]: value === undefined ? undefined : JSON.parse(JSON.stringify(value)) };
        // What was offered was found another way.
        this.searches++;
        this.items = [];
        this.schedule();
    }

    drop() {
        this.recordId = null;
        this.record = undefined;
        this.reset();
    }

    /** Forgets what was typed and offered. */
    reset() {
        clearTimeout(this.timer);
        this.searches++;
        this.term = '';
        this.items = [];
        this.searching = false;
    }

    connectedCallback() {
        this.schedule();
    }

    disconnectedCallback() {
        clearTimeout(this.timer);
    }

    renderedCallback() {
        this.sync();
    }

    /** What the combobox's validity depends on, set on it now rather than at the next render. */
    sync() {
        const combobox = this.combobox;
        if (!combobox) return;
        combobox.value = this.record?.id ?? this.recordId ?? '';
        const badInput = this.term && !this.record ? this.messageWhenBadInput || 'Select a record from the list.' : '';
        combobox.setCustomValidity(this.failure || this.custom || badInput);
    }

    /** Asks for the object and the chosen record once the properties set together are all there. */
    async schedule() {
        const turn = ++this.loads;
        await null;
        if (turn !== this.loads || !this.config.objectApiName) return;
        try {
            const answer = await loadRecord({ ...this.config, recordId: this.recordId });
            if (turn !== this.loads) return;
            const failed = !!this.failure;
            this.failure = '';
            this.object = answer.object;
            this.record = answer.record ?? undefined;
            await null;
            if (failed) this.reportValidity();
            if (!this.isReady) {
                this.isReady = true;
                this.dispatchEvent(new CustomEvent('ready'));
            }
        } catch (failure) {
            if (turn === this.loads) this.fail(failure);
        }
    }

    fail(failure) {
        const error = errorOf(failure);
        this.failure = error.message;
        this.record = undefined;
        this.searching = false;
        this.items = [];
        this.dispatchEvent(new CustomEvent('error', { detail: { error } }));
        Promise.resolve().then(() => this.reportValidity());
    }

    handleFocus() {
        if (!this.record && !this.term.trim() && !this.isDisabled && !this.failure) this.offer('');
    }

    handleInput(event) {
        this.term = event.detail.text;
        this.offer(this.term.trim());
    }

    /**
     * Offers what a term finds. Without a term these are the first records by name, under no heading: the preview holds
     * no recently viewed records to stand there.
     */
    offer(term) {
        clearTimeout(this.timer);
        const turn = ++this.searches;
        this.searching = !!term;
        this.timer = setTimeout(
            async () => {
                try {
                    const { records } = await search({ ...this.config, searchTerm: term });
                    if (turn !== this.searches) return;
                    this.items = optionsOf(records, term, this.config.objectApiName);
                    this.searching = false;
                } catch (failure) {
                    if (turn === this.searches) this.fail(failure);
                }
            },
            term ? DEBOUNCE : 0,
        );
    }

    handleSelect(event) {
        const id = event.detail.value;
        const option = this.items.find((item) => item.value === id);
        if (!id || !option) return;
        const textOf = (text) => (Array.isArray(text) ? text.map((part) => part.text).join('') : text);
        this.reset();
        this.recordId = id;
        this.record = { id, primary: textOf(option.text), additional: textOf(option.subText) };
        this.changed();
    }

    handleRemove() {
        this.drop();
        this.changed();
        // The focus stays in the picker, on its input.
        setTimeout(() => this.focus());
    }

    changed() {
        this.sync();
        // A message shown before goes, or says what is wrong now.
        this.combobox.reportValidity();
        this.dispatchEvent(new CustomEvent('change', { detail: { recordId: this.recordId } }));
    }
}
