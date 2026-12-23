// lightning/navigation: another component of the project opens; any other target is announced and logged, and the page stays.

import { log, notice } from '../runtime.js';

const boot = window.__boot;
const Navigate = Symbol('Navigate');
const GenerateUrl = Symbol('GenerateUrl');

/** The project component a page reference names, if one. */
function targetOf(reference) {
  const attributes = reference?.attributes ?? {};
  const named = reference?.type === 'standard__component' ? attributes.componentName : reference?.type === 'standard__navItemPage' ? attributes.apiName : undefined;
  if (!named) return undefined;
  const bare = String(named).replace(/^c(__|:)/, '').toLowerCase();
  return boot.components.find((c) => c.toLowerCase() === bare);
}

function urlOf(reference, page) {
  const name = targetOf(reference);
  if (!name) {
    if (reference?.type === 'standard__webPage') return reference.attributes?.url ?? '#';
    const { recordId, objectApiName, actionName } = reference?.attributes ?? {};
    return `/lightning/${recordId ? `r/${objectApiName ?? 'sObject'}/${recordId}/${actionName ?? 'view'}` : `o/${objectApiName ?? reference?.type}/${actionName ?? 'home'}`}`;
  }
  const query = new URLSearchParams();
  const { recordId, objectApiName } = reference.attributes ?? {};
  if (recordId) query.set('recordId', recordId);
  if (objectApiName) query.set('objectApiName', objectApiName);
  for (const [key, value] of Object.entries(reference.state ?? {})) if (value !== undefined && value !== null) query.set(`s.${key}`, value);
  return `/${page}/${name}${query.size ? `?${query}` : ''}`;
}

export const NavigationMixin = Object.assign(
  (Base) =>
    class extends Base {
      [Navigate](reference) {
        if (targetOf(reference)) {
          const panel = window.parent !== window;
          (panel ? window.parent : window).location.href = urlOf(reference, panel ? 'c' : 'frame');
          return;
        }
        const message = `navigate to ${reference?.type} ${JSON.stringify(reference?.attributes ?? {})}`;
        log({ type: 'navigate', message, pageReference: reference });
        notice(`Would ${message}`);
      }

      [GenerateUrl](reference) {
        return Promise.resolve(urlOf(reference, 'c'));
      }
    },
  { Navigate, GenerateUrl },
);

export class CurrentPageReference {
  constructor(emit) {
    this.emit = emit;
  }

  connect() {
    const query = new URLSearchParams(location.search);
    const recordId = query.get('recordId') ?? undefined;
    const state = Object.fromEntries([...query].flatMap(([k, v]) => (k.startsWith('s.') ? [[k.slice(2), v]] : [])));
    const reference = recordId
      ? { type: 'standard__recordPage', attributes: { recordId, objectApiName: query.get('objectApiName') ?? undefined, actionName: 'view' }, state }
      : { type: 'standard__component', attributes: { componentName: `c__${boot.name}` }, state };
    this.emit(Object.freeze(reference));
  }

  update() {}
  disconnect() {}
}
