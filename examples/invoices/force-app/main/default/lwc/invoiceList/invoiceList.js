import { LightningElement, api, wire } from 'lwc';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';
import { refreshApex } from '@salesforce/apex';
import openInvoices from '@salesforce/apex/InvoiceService.openInvoices';
import markPaid from '@salesforce/apex/InvoiceService.markPaid';

export default class InvoiceList extends LightningElement {
    @api title = 'Open invoices';

    @wire(openInvoices)
    invoices;

    get rows() {
        return this.invoices.data ?? [];
    }

    get summary() {
        return `${this.rows.length} open`;
    }

    async pay(event) {
        try {
            await markPaid({ invoiceId: event.target.dataset.id });
            this.dispatchEvent(new ShowToastEvent({ title: 'Invoice paid', variant: 'success' }));
            await refreshApex(this.invoices);
        } catch (error) {
            this.dispatchEvent(new ShowToastEvent({ title: 'Not paid', message: error.body.message, variant: 'error' }));
        }
    }
}
