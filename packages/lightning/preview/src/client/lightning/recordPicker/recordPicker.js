// lightning-record-picker, which is not published, built on lightning-grouped-combobox from the component reference.
import { LightningElement, api } from 'lwc';
import { iconOf, optionsOf } from './options.js';
import { errorOf, loadRecord, search } from './requests.js';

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

    config = {};
    recordId;
    isRequired = false;
    isDisabled = false;
    record;
    object;
    items = [];
    searching = false;
    term = '';
    custom = '';
    failure = '';
    unconfigured = false;
    isReady = false;
    loads = 0;
    searches = 0;

    @api
    get objectApiName() {
        return this.config.objectApiName;
    }
    set objectApiName(value) {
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
        if (this.unconfigured) throw new TypeError('a record picker of an object that is none has no validity');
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
        return { iconName: iconOf(this.config.objectApiName, this.object?.iconName), label: this.record.primary, iconAlternativeText: this.object?.label };
    }

    get shownDisabled() {
        return this.isDisabled || this.unconfigured;
    }

    get hasRecord() {
        return !!this.record;
    }

    get shownPlaceholder() {
        return this.placeholder ?? (this.object ? `Search ${this.object.labelPlural}...` : 'Search...');
    }

    get valueMissingMessage() {
        return this.messageWhenValueMissing || 'Complete this field.';
    }

    configure(key, value) {
        if (JSON.stringify(value) === JSON.stringify(this.config[key])) return;
        this.config = { ...this.config, [key]: value === undefined ? undefined : JSON.parse(JSON.stringify(value)) };
        this.searches++;
        this.items = [];
        this.schedule();
    }

    drop() {
        this.recordId = undefined;
        this.failure = '';
        this.record = undefined;
        this.reset();
    }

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

    sync() {
        const combobox = this.combobox;
        if (!combobox) return;
        combobox.value = this.record?.id ?? this.recordId ?? '';
        const badInput = this.term && !this.record ? this.messageWhenBadInput || 'Select a record from the list.' : '';
        combobox.setCustomValidity(this.failure || this.custom || badInput);
    }

    async schedule() {
        const turn = ++this.loads;
        await null;
        if (turn !== this.loads || !this.config.objectApiName) return;
        try {
            const answer = await loadRecord({ ...this.config, recordId: this.recordId });
            if (turn !== this.loads) return;
            const failed = !!this.failure;
            this.failure = '';
            this.unconfigured = false;
            this.object = answer.object;
            this.record = answer.record ?? undefined;
            await null;
            if (failed) this.reportValidity();
            this.ready();
        } catch (failure) {
            if (turn !== this.loads) return;
            if (!this.recordId) return this.fail(failure);
            this.report(failure);
            this.ready();
        }
    }

    ready() {
        if (this.isReady && !this.recordId) return;
        this.isReady = true;
        this.dispatchEvent(new CustomEvent('ready'));
    }

    fail(failure) {
        this.failure = errorOf(failure).message;
        this.unconfigured = errorOf(failure).errorCode === 'ERR_RP003';
        this.searching = false;
        this.items = [];
        this.report(failure);
        Promise.resolve().then(() => this.reportValidity());
    }

    report(failure) {
        this.record = undefined;
        this.dispatchEvent(new CustomEvent('error', { detail: { error: errorOf(failure) } }));
    }

    handleFocus() {
        if (!this.record && !this.term.trim() && !this.isDisabled && !this.failure) this.offer('');
    }

    handleInput(event) {
        this.term = event.detail.text;
        this.offer(this.term.trim() ? this.term : '');
    }

    offer(term) {
        clearTimeout(this.timer);
        const turn = ++this.searches;
        this.searching = !!term;
        this.timer = setTimeout(
            async () => {
                try {
                    const { records } = await search({ ...this.config, searchTerm: term, ...(!term && { recent: true }) });
                    if (turn !== this.searches) return;
                    this.items = optionsOf(records, term, this.config.objectApiName, this.object?.iconName);
                    this.searching = false;
                } catch (failure) {
                    if (turn !== this.searches) return;
                    if (term) this.fail(failure);
                    else this.items = [{ type: 'option-inline', text: errorOf(failure).message, value: '' }];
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
        this.recordId = null;
        this.changed();
        setTimeout(() => this.focus());
    }

    changed() {
        this.sync();
        this.combobox.reportValidity();
        this.dispatchEvent(new CustomEvent('change', { detail: { recordId: this.recordId } }));
    }
}
