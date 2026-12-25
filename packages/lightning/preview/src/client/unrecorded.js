// Properties of an answer that no recording gives: reading one shows a Gap and throws, and copying the answer leaves it out.
import { gap } from './runtime.js';

const MARK = 'napexUnrecorded';

export function withGaps(value) {
  if (!value || typeof value !== 'object') return value;
  for (const [key, held] of Object.entries(value)) {
    if (held?.[MARK] === undefined) withGaps(held);
    else
      Object.defineProperty(value, key, {
        enumerable: false,
        configurable: true,
        get() {
          const message = `Napex gap: ${held[MARK]} is not recorded`;
          gap(message);
          throw new Error(message);
        },
      });
  }
  return value;
}
