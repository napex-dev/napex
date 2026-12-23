import { LightningElement, api, wire } from 'lwc';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';
import { refreshApex, getSObjectValue } from '@salesforce/apex';
import getAccount from '@salesforce/apex/AccountController.getAccount';
import rename from '@salesforce/apex/AccountController.rename';
import cardTitle from '@salesforce/label/c.Account_Card_Title';
import logo from '@salesforce/resourceUrl/logo';
import NAME_FIELD from '@salesforce/schema/Account.Name';

export default class AccountCard extends LightningElement {
    @api recordId;
    @api heading = cardTitle;
    @api showContacts = false;
    logo = logo;
    clicks = 0;
    draft = '';

    @wire(getAccount, { accountId: '$recordId' })
    account;

    get name() {
        return this.account?.data ? getSObjectValue(this.account.data, NAME_FIELD) : '';
    }

    get errorMessage() {
        return this.account?.error?.body?.message;
    }

    handleDraft(event) {
        this.draft = event.target.value;
    }

    handleClick() {
        this.clicks += 1;
    }

    async handleRename() {
        try {
            await rename({ accountId: this.recordId, name: this.draft });
            await refreshApex(this.account);
            this.dispatchEvent(new ShowToastEvent({ title: 'Saved', message: 'Account renamed', variant: 'success' }));
        } catch (error) {
            this.dispatchEvent(new ShowToastEvent({ title: 'Not saved', message: error.body.message, variant: 'error' }));
        }
    }
}
