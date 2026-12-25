// lightning/flowSupport: the flow screen events. There is no flow here, so each is only logged.

import { notice } from '../runtime.js';

const event = (name, detailOf) =>
  class extends CustomEvent {
    constructor(...args) {
      super(name, { bubbles: true, composed: true, detail: detailOf(...args) });
    }
  };

export const FlowAttributeChangeEvent = event('lightning__flowattributechange', (attributeName, value) => ({ attributeName, value }));
export const FlowNavigationNextEvent = event('lightning__flownavigationnext', () => ({}));
export const FlowNavigationBackEvent = event('lightning__flownavigationback', () => ({}));
export const FlowNavigationPauseEvent = event('lightning__flownavigationpause', () => ({}));
export const FlowNavigationFinishEvent = event('lightning__flownavigationfinish', () => ({}));

for (const name of ['attributechange', 'navigationnext', 'navigationback', 'navigationpause', 'navigationfinish']) {
  window.addEventListener(`lightning__flow${name}`, (e) => notice(`Flow ${name}: ${JSON.stringify(e.detail)}`));
}
