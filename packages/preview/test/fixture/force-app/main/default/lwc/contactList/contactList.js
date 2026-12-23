import { LightningElement, api, wire } from 'lwc';
import getContacts from '@salesforce/apex/AccountController.getContacts';
import { initials } from 'c/format';

export default class ContactList extends LightningElement {
    @api accountId;
    contacts = [];
    error;

    @wire(getContacts, { accountId: '$accountId' })
    wired({ data, error }) {
        if (data) {
            this.contacts = data.map((contact) => ({ ...contact, initials: initials(contact.Name) }));
        }
        this.error = error?.body?.message;
    }
}
