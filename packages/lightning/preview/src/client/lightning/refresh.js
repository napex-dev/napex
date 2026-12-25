// lightning/refresh: a refresh event calls the handlers registered on the page.

const handlers = new Map();
let next = 1;

export class RefreshEvent extends CustomEvent {
  constructor() {
    super('lightning__refresh', { bubbles: true, composed: true });
  }
}

export function registerRefreshHandler(component, handler) {
  handlers.set(next, () => handler.call(component));
  return next++;
}

export function unregisterRefreshHandler(id) {
  handlers.delete(id);
}

window.addEventListener('lightning__refresh', () => {
  for (const handler of handlers.values()) handler();
});
