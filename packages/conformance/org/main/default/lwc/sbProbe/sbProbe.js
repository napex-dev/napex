import { LightningElement, wire } from 'lwc';
import { getRecord, createRecord, updateRecord, deleteRecord, notifyRecordUpdateAvailable } from 'lightning/uiRecordApi';
import { getObjectInfo, getPicklistValues } from 'lightning/uiObjectInfoApi';
import accountName from '@salesforce/apex/Sb_Probe.accountName';
import rename from '@salesforce/apex/Sb_Probe.rename';
import clean from '@salesforce/apex/Sb_Probe.clean';
import plain from '@salesforce/apex/Sb_Probe.plain';
import started from '@salesforce/apex/Sb_Probe.started';
import built from '@salesforce/apex/Sb_Probe.built';
import fields from '@salesforce/apex/Sb_Probe.fields';
import fail from '@salesforce/apex/Sb_Probe.fail';
import one from '@salesforce/apex/Sb_Probe.one';
import many from '@salesforce/apex/Sb_Probe.many';
import crowd from '@salesforce/apex/Sb_Probe.crowd';
import touch from '@salesforce/apex/Sb_Probe.touch';
import fixed from '@salesforce/apex/Sb_Probe.fixed';

const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const nextSecond = () => sleep(1000 - (Date.now() % 1000) + 50);
const keys = (value) => (value && typeof value === 'object' ? Object.getOwnPropertyNames(value).sort() : typeof value);
const copy = (value) => (value === undefined ? 'undefined' : JSON.parse(JSON.stringify(value)));

const refusal = (error) => ({
    keys: keys(error),
    status: error?.status,
    statusText: error?.statusText,
    ok: error?.ok,
    headers: error && keys(error.headers),
    errorType: error?.errorType,
    body: Array.isArray(error?.body) ? error.body.map((e) => ({ keys: keys(e), errorCode: e.errorCode })) : keys(error?.body),
    bodyId: typeof error?.body?.id === 'string' && error.body.id.replace(/[0-9]/g, '9'),
    bodyStatusCode: error?.body?.statusCode,
    errorCode: error?.body?.errorCode,
    outputKeys: error?.body?.output && keys(error.body.output),
    fieldErrors: error?.body?.output?.fieldErrors && keys(error.body.output.fieldErrors)
});

const settled = (promise) =>
    promise.then(
        (value) => ({ value: copy(value) }),
        (error) => ({ error: refusal(error), message: error?.body?.message })
    );

export default class SbProbe extends LightningElement {
    report;
    step;
    turn;
    wrong;
    searchPicker;
    matching = { primaryField: { fieldPath: 'Name', mode: 'startsWith' }, additionalFields: [{ fieldPath: 'Phone' }] };
    display = { additionalFields: ['Phone'] };
    noDisplay = { primaryField: 'Sb_Nope__c' };
    noMatching = { additionalFields: [{ fieldPath: 'Sb_Nope__c' }] };
    log = {};
    emitted = [];
    events = [];
    showPicker = false;
    showEdit = false;
    showView = false;
    showRecordForm = false;
    accountId;
    contactId;
    dataId;
    industryRecordType = '012000000000000AAA';
    pickId;
    missingId = '001000000000000AAA';
    formFields = ['Name', 'Whole__c'];
    filter;

    @wire(getRecord, { recordId: '$accountId', fields: ['Account.Name'] })
    wiredName(result) {
        this.emit('record', result, (data) => data.fields.Name.value);
    }

    @wire(getRecord, { recordId: '$accountId', fields: ['Account.Phone'] })
    wiredPhone(result) {
        this.emit('otherField', result, (data) => data.fields.Phone.value);
    }

    @wire(getRecord, { recordId: '$contactId', fields: ['Contact.Account.Name'] })
    wiredParent(result) {
        this.emit('parentOfContact', result, (data) => data.fields.Account.value?.fields.Name.value ?? null);
    }

    @wire(getRecord, { recordId: '$dataId', fields: ['Sb_UiData__c.Name'] })
    wiredData(result) {
        this.emit('unrelated', result, (data) => data.fields.Name.value);
    }

    @wire(accountName, { accountId: '$accountId' })
    wiredApex(result) {
        this.emit('apex', result, (data) => data);
    }

    @wire(getRecord, { recordId: '$pickId', fields: ['Account.Name'] })
    wiredHandover(result) {
        this.handover = result;
    }

    @wire(getRecord, { recordId: '$missingId', fields: ['Account.Name'] })
    wiredMissing({ error }) {
        if (error) this.log.missingRecord = refusal(error);
    }

    @wire(getObjectInfo, { objectApiName: 'Case' })
    wiredCase({ data }) {
        if (!data) return;
        this.log.lookupNameFields = Object.fromEntries(
            ['AccountId', 'ContactId'].map((name) => [name, copy(data.fields[name].referenceToInfos)])
        );
        this.log.objectInfoKeys = keys(data);
    }

    @wire(getPicklistValues, { recordTypeId: '$industryRecordType', fieldApiName: 'Sb_UiData__c.Kind__c' })
    wiredPicklist({ data }) {
        if (data) this.log.picklist = { keys: keys(data), valueKeys: keys(data.values[0]), defaultKeys: keys(data.defaultValue) };
    }

    emit(wireName, { data, error }, read) {
        if (data !== undefined && data !== null) this.emitted.push([wireName, read(data)]);
        else if (error) this.emitted.push([wireName, `error ${error.status}`]);
    }

    connectedCallback() {
        if (this.started) return;
        this.started = true;
        this.run().catch((error) => {
            this.log.stopped = `${error?.message ?? error?.body?.message ?? error}`;
            this.done();
        });
    }

    done() {
        this.report = JSON.stringify(this.log, null, 2);
    }

    async run() {
        await this.apexArguments();
        await clean();
        const account = await createRecord({ apiName: 'Account', fields: { Name: 'Sb Probe', Phone: '1' } });
        const contact = await createRecord({ apiName: 'Contact', fields: { LastName: 'Sb Probe', AccountId: account.id } });
        const data = await createRecord({
            apiName: 'Sb_UiData__c',
            fields: { Name: 'Sb Probe', Day__c: '2026-03-04', Stamp__c: '2026-03-04T15:06:07.000Z', At__c: '15:06:07.000Z', Money__c: 1234.5, Ratio__c: 12.5, Amount__c: 1234567.891, Whole__c: 7 }
        });
        try {
            await this.wires(account.id, contact.id, data.id);
            await this.handedOver(account.id);
            await this.picker(account.id);
            await this.pickerSearch();
            await this.pickerErrors();
            await this.editForm();
            await this.viewForm();
            await this.recordForm();
        } finally {
            this.showPicker = this.showEdit = this.showView = this.showRecordForm = false;
            await settled(deleteRecord(data.id));
        }
        await clean();
        this.done();
    }

    async apexArguments() {
        const sent = {
            empty: {},
            named: { name: 'a' },
            nulls: { name: null, count: null, tag: null, made: null, watched: null },
            all: { name: 'a', count: 9, tag: 'given', made: 'given', watched: 'w', hidden: 'given', sets: 5, unknown: 1 },
            otherCase: { NAME: 'a', Count: 2 }
        };
        const out = {};
        for (const [name, arg] of Object.entries(sent)) out[name] = await settled(one({ arg }));
        out.omitted = await settled(one({}));
        out.nullArgument = await settled(one({ arg: null }));
        out.list = await settled(many({ args: [{}, null, { name: 'b' }] }));
        out.noDefaultConstructor = await settled(fixed({ arg: { name: 'a' } }));
        out.thrown = await settled(fail());
        out.fields = await settled(fields({ arg: { name: 'a', count: 2, unmarked: 'u', other: 1 } }));
        out.fieldsOtherCase = await settled(fields({ arg: { NAME: 'a', Count: 2 } }));
        out.fieldsWrongType = await settled(fields({ arg: { name: 'a', count: 'two' } }));
        for (const [name, call] of Object.entries({ plain, started, built })) {
            out[name] = await settled(call({ arg: { name: 'a', count: 2, kept: 'k', other: 1 } }));
            out[`${name}Empty`] = await settled(call({ arg: {} }));
            out[`${name}OtherCase`] = await settled(call({ arg: { NAME: 'a', Count: 2 } }));
            out[`${name}WrongType`] = await settled(call({ arg: { name: 'a', count: 'two' } }));
        }
        this.log.apexArguments = out;
    }

    async after(name, write) {
        await nextSecond();
        this.emitted = [];
        const outcome = write ? await settled(write()) : undefined;
        await this.settle();
        this.log.wires[name] = { emitted: [...this.emitted].sort(([a], [b]) => a.localeCompare(b)), ...(outcome?.error && { refused: outcome.error }) };
    }

    async wires(accountId, contactId, dataId) {
        this.log.wires = {};
        await this.after('first', async () => {
            this.accountId = accountId;
            this.contactId = contactId;
            this.dataId = dataId;
        });
        await this.after('updateRecord', () => updateRecord({ fields: { Id: accountId, Name: 'Sb Probe 2' } }).then(() => null));
        await this.after('updateRecordSameValue', () => updateRecord({ fields: { Id: accountId, Name: 'Sb Probe 2' } }).then(() => null));
        await this.after('apexWrite', () => rename({ accountId, name: 'Sb Probe 3' }));
        await this.after('notifyRecordUpdateAvailable', () => notifyRecordUpdateAvailable([{ recordId: accountId }]));
        await this.after('refusedUpdate', () => updateRecord({ fields: { Id: accountId, Name: null } }));
        await this.after('createChild', () => createRecord({ apiName: 'Contact', fields: { LastName: 'Sb Probe child', AccountId: accountId } }).then(() => null));
        await this.after('deleteContact', () => deleteRecord(contactId));
    }

    async handedOver(accountId) {
        this.pickId = accountId;
        await this.settle();
        const { data } = this.handover;
        const out = { record: keys(data), field: keys(data?.fields?.Name) };
        try {
            data.fields.Name.value = 'x';
            out.assigned = data.fields.Name.value;
        } catch (error) {
            out.assigned = error.constructor.name;
        }
        out.created = keys(await createRecord({ apiName: 'Sb_UiData__c', fields: { Name: 'Sb Probe created' } }).then(async (made) => {
            await deleteRecord(made.id);
            return made;
        }));
        out.refusedCreate = await settled(createRecord({ apiName: 'Sb_UiData__c', fields: { Whole__c: 'x' } }));
        out.refusedUpdate = await settled(updateRecord({ fields: { Id: this.missingId, Name: 'x' } }));
        out.refusedDelete = await settled(deleteRecord(this.missingId));
        this.log.handover = out;
    }

    picked(event) {
        this.events.push([event.type, event.detail && keys(event.detail), event.detail?.recordId ? 'an id' : event.detail?.recordId]);
    }

    get picker_() {
        return this.template.querySelector('lightning-record-picker');
    }

    async during(out, name, act) {
        this.events = [];
        if (act) await act();
        await this.settle();
        const picker = this.picker_;
        out[name] = { events: [...this.events], value: picker.value ? 'an id' : picker.value ?? String(picker.value), valid: picker.checkValidity() };
    }

    settle() {
        return this.pause('settle');
    }

    async pause(step) {
        this.turn = (this.turn ?? 0) + 1;
        const reached = new Promise((done) => {
            this.resume = done;
        });
        this.step = step;
        await reached;
        this.step = undefined;
    }

    next() {
        this.resume?.();
    }

    async picker(accountId) {
        const out = (this.log.picker = {});
        this.showPicker = true;
        await this.during(out, 'first');
        await this.during(out, 'setValue', () => (this.picker_.value = accountId));
        await this.during(out, 'userClears', () => this.pause('clear-picker'));
        await this.during(out, 'setValueAgain', () => (this.picker_.value = accountId));
        await this.during(out, 'clearSelection', () => this.picker_.clearSelection());
        this.filter = { criteria: [{ fieldPath: 'Name', operator: 'eq', value: 'no such account' }] };
        await this.during(out, 'setValueOutsideFilter', () => (this.picker_.value = accountId));
        await this.during(out, 'setValueNull', () => (this.picker_.value = null));
        await this.during(out, 'setValueMissing', () => (this.picker_.value = this.missingId));
        this.showPicker = false;
    }

    async crowded() {
        const names = Array.from({ length: 105 }, (_, i) => `Zorv ${String(((i * 37) % 105) + 1).padStart(3, '0')}`);
        names.splice(3, 0, 'Mid Zorv Word');
        names.splice(7, 0, 'Abzorv Inside');
        await crowd({ names, phones: [] });
        await crowd({ names: ['Yarn Start', 'Qelm Name', 'Yarn Inside', 'Aqelm Name'], phones: ['Qelm 2', '1', '4 Qelm', '3'] });
        await sleep(1500);
        await touch({ names: ['Zorv 030', 'Zorv 005', 'Abzorv Inside'] });
    }

    async pickerSearch() {
        await this.crowded();
        for (const name of ['plain', 'matching']) {
            this.searchPicker = name;
            await this.settle();
            await this.pause(`search-${name}`);
        }
        this.searchPicker = undefined;
    }

    get plainSearch() {
        return this.searchPicker === 'plain';
    }

    get matchingSearch() {
        return this.searchPicker === 'matching';
    }

    failed(event) {
        const error = event.detail?.error;
        this.events.push(error ? [event.type, keys(event.detail), keys(error), error.errorCode] : [event.type]);
    }

    async pickerErrors() {
        const out = (this.log.pickerErrors = {});
        for (const name of ['object', 'displayField', 'matchingField']) {
            this.events = [];
            this.wrong = name;
            await this.settle();
            const loaded = [...this.events];
            this.events = [];
            await this.pause(`wrong-${name}`);
            await this.settle();
            let valid;
            try {
                valid = this.picker_.checkValidity();
            } catch (failure) {
                valid = failure.constructor.name;
            }
            out[name] = { loaded, searched: [...this.events], valid };
            this.wrong = undefined;
            await sleep(500);
        }
    }

    get wrongObject() {
        return this.wrong === 'object';
    }

    get wrongDisplayField() {
        return this.wrong === 'displayField';
    }

    get wrongMatchingField() {
        return this.wrong === 'matchingField';
    }

    formed(event) {
        const detail = event.detail ?? {};
        this.events.push([
            event.type,
            keys(detail),
            event.type === 'submit' ? { fields: keys(detail.fields), prevented: event.defaultPrevented } : event.type === 'error' ? { body: keys(detail), outputKeys: keys(detail.output), fieldErrors: keys(detail.output?.fieldErrors), errors: detail.output?.errors?.length } : event.type === 'success' ? { apiName: detail.apiName, id: detail.id ? 'an id' : detail.id, fields: keys(detail.fields).includes?.('Name') } : event.type === 'load' ? { records: typeof detail.records, objectInfos: typeof detail.objectInfos, record: typeof detail.record, picklistValues: typeof detail.picklistValues } : null
        ]);
    }

    fielded(event) {
        const sent = event.detail?.checked === undefined ? copy(event.detail?.value) : copy(event.detail);
        this.events.push(['change', event.target.dataset.id, keys(event.detail), sent]);
    }

    input(name) {
        return this.template.querySelector(`lightning-input-field[data-id="${name}"]`);
    }

    fieldState() {
        return Object.fromEntries(
            ['name', 'whole', 'kind', 'yes'].map((name) => {
                const field = this.input(name);
                return [name, { value: copy(field.value), dirty: copy(field.dirty), valid: copy(field.reportValidity?.()) }];
            })
        );
    }

    async step_(out, name, act) {
        this.events = [];
        if (act) await act();
        await this.settle();
        out[name] = { events: [...this.events], fields: this.showEdit ? this.fieldState() : undefined };
    }

    async editForm() {
        const out = (this.log.editForm = {});
        const form = () => this.template.querySelector('lightning-record-edit-form');
        this.showEdit = true;
        await this.step_(out, 'first');
        await this.step_(out, 'setValue', () => {
            this.input('whole').value = 9;
            this.input('yes').value = true;
        });
        await this.step_(out, 'userTypes', () => this.pause('type-name'));
        await this.step_(out, 'clean', () => this.input('whole').clean?.());
        await this.step_(out, 'reset', () => ['name', 'whole', 'kind', 'yes'].forEach((name) => this.input(name).reset()));
        await this.step_(out, 'submitMissingName', () => form().submit());
        await this.step_(out, 'submitFields', () => form().submit({ Name: 'Sb Probe form' }));
        await this.step_(out, 'submitRefused', () => form().submit({ Name: 'Sb Probe form', Whole__c: 'x' }));
        this.showEdit = false;
    }

    async viewForm() {
        this.showView = true;
        await this.settle();
        await this.pause('read-view');
        this.showView = false;
    }

    async recordForm() {
        const out = (this.log.recordForm = {});
        this.events = [];
        this.showRecordForm = true;
        await this.settle();
        out.view = { events: [...this.events] };
        this.events = [];
        await this.pause('edit-record-form');
        await this.settle();
        out.savedByUser = { events: [...this.events] };
        this.showRecordForm = false;
    }
}
