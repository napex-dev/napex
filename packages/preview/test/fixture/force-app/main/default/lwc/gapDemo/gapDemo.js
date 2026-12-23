import { LightningElement, api, wire } from 'lwc';
import { getRecord } from 'lightning/uiRecordApi';
import LightningConfirm from 'lightning/confirm';
import { NavigationMixin } from 'lightning/navigation';

export default class GapDemo extends NavigationMixin(LightningElement) {
    @api recordId;
    @api size = 3;
    answer = '';
    recordError = '';
    choices = [{ label: 'One', value: '1' }, { label: 'Two', value: '2' }];
    rows = [{ id: 'a', name: 'Acme', amount: 1200 }];
    columns = [{ label: 'Name', fieldName: 'name' }, { label: 'Amount', fieldName: 'amount', type: 'currency' }];

    @wire(getRecord, { recordId: '$recordId', fields: ['Account.Name'] })
    wired({ error }) {
        // Swallowed on purpose: the Gap still has to show.
        this.recordError = error ? 'caught' : '';
    }

    async handleConfirm() {
        this.answer = String(await LightningConfirm.open({ label: 'Sure?', message: 'Really do it?' }));
    }

    handleOpen() {
        this[NavigationMixin.Navigate]({ type: 'standard__component', attributes: { componentName: 'c__accountCard' }, state: { c__from: 'gapDemo' } });
    }

    handleAway() {
        this[NavigationMixin.Navigate]({ type: 'standard__recordPage', attributes: { recordId: '001000000000001AAA', actionName: 'view' } });
    }
}
