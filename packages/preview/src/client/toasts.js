// A component's ShowToastEvent, shown by the published `lightning/toastContainer` and `lightning/toast`, and logged.

// First: the toast's own modules read the form factor this one sets.
import { log } from './runtime.js';
import LightningToast from '/m/b/toast';
import ToastContainer from '/m/b/toastContainer';
import { platformToast } from './toastmodes.js';

/** The published toast with a mode's lifetime in place of its own. */
const lasting = (ms, closable) =>
  class extends LightningToast {
    renderedCallback() {
      const first = this.firstRender;
      // Sticky, so that the component starts no timer of its own.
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

// Before the container hears it on the body: the container takes a platform toast as attributes and a toast class.
window.addEventListener(
  'lightning__showtoast',
  (event) => {
    const { detail } = event;
    // One with a class is `lightning/toast`'s own, which the container knows.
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
