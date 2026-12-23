// lightning/messageService: publish and subscribe between the components on the page.

import { log } from '../runtime.js';

export const APPLICATION_SCOPE = Symbol('APPLICATION_SCOPE');

const subscribers = new Set();
const nameOf = (channel) => channel?.messageChannel ?? String(channel);

export function publish(_context, channel, message) {
  const payload = message === undefined ? null : JSON.parse(JSON.stringify(message));
  log({ type: 'message', channel: nameOf(channel), payload });
  for (const s of subscribers) if (s.channel === nameOf(channel)) queueMicrotask(() => s.listener(structuredClone(payload)));
}

export function subscribe(context, channel, listener) {
  const subscription = { channel: nameOf(channel), listener, context };
  subscribers.add(subscription);
  return subscription;
}

export function unsubscribe(subscription) {
  subscribers.delete(subscription);
}

export const createMessageContext = () => ({});

export function releaseMessageContext(context) {
  for (const s of subscribers) if (s.context === context) subscribers.delete(s);
}

export class MessageContext {
  constructor(emit) {
    this.emit = emit;
    this.context = createMessageContext();
  }

  connect() {
    this.emit(this.context);
  }

  update() {}

  disconnect() {
    releaseMessageContext(this.context);
  }
}
