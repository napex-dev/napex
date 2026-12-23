// lightning/toast: the published LightningToast, and each one shown is logged as the page's other toasts are.

import { log } from '../runtime.js';
import LightningToast from '/m/b/toast';

export * from '/m/b/toast';

export default class Toast extends LightningToast {
  static show(config, source) {
    log({ type: 'toast', variant: config?.variant ?? 'info', title: String(config?.label ?? ''), message: String(config?.message ?? '') });
    // An object of its own, without what a `ShowToastEvent` would carry.
    super.show({ ...config }, source);
  }
}
