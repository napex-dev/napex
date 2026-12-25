// lightning-quick-action-panel, which is not published: a header, a body and a footer as the SLDS modal blueprint lays them out.
import { LightningElement, api } from 'lwc';

export default class QuickActionPanel extends LightningElement {
    @api header;
    hasFooter = false;

    connectedCallback() {
        this.classList.add('sbx-quick-action-panel');
    }

    handleFooter(event) {
        this.hasFooter = event.target.assignedElements().length > 0;
    }

    get footerClass() {
        return this.hasFooter ? 'slds-modal__footer' : 'slds-hide';
    }
}
