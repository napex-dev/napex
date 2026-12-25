// A component's ShowToastEvent, shown by the published `lightning/toastContainer` and `lightning/toast`, and logged.

import { log } from './runtime.js';
import LightningToast from '/m/b/toast';
import ToastContainer from '/m/b/toastContainer';
import { platformToast } from './toastmodes.js';

const lasting = (ms, closable) =>
  class extends LightningToast {
    renderedCallback() {
      const first = this.firstRender;
      if (first) this._mode = 'sticky';
      super.renderedCallback();
      if (!first) return;
      if (!closable) this.template.host.classList.add('sbx-pester');
      if (ms) this.timeoutId = setTimeout(() => this.close(), ms);
    }
  };

const classes = new Map();
function classFor({ ms, closable }) {
  const key = `${ms} ${closable}`;
  if (!classes.has(key)) classes.set(key, lasting(ms, closable));
  return classes.get(key);
}

ToastContainer.instance();

window.addEventListener(
  'lightning__showtoast',
  (event) => {
    const { detail } = event;
    if (!detail || detail.toast) return;
    const { attributes, ms, closable } = platformToast(detail);
    ToastContainer.instance();
    event.toastAttributes = attributes;
    Object.defineProperty(detail, 'toast', { value: classFor({ ms, closable }), configurable: true });
    const message = attributes.message.replace(/\{(\w+)\}/g, (all, key) => attributes.messageData[key]?.label ?? attributes.messageData[key]?.url ?? all);
    log({ type: 'toast', variant: attributes.type ?? 'info', title: attributes.title, message });
  },
  true,
);
