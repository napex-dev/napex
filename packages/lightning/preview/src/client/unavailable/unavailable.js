// The box shown where a `lightning-*` component nobody publishes would be.
import { LightningElement } from 'lwc';
import { gap } from '/client/runtime.js';

export default class Unavailable extends LightningElement {
  connectedCallback() {
    gap(`<${this.tag}> is not available in preview`);
  }
}
