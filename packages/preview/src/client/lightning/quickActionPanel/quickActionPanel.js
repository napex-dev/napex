// lightning-quick-action-panel, which is not published: a header, a body and a footer as the SLDS modal blueprint lays them out.
import { LightningElement, api } from 'lwc';

export default class QuickActionPanel extends LightningElement {
    @api header;
    hasFooter = false;

    connectedCallback() {
        // The quick action modal of the frame gives its own header up for this one (frame.css).
        this.classList.add('sbx-quick-action-panel');
    }

    handleFooter(event) {
        this.hasFooter = event.target.assignedElements().length > 0;
    }

    get footerClass() {
        return this.hasFooter ? 'slds-modal__footer' : 'slds-hide';
    }
}
