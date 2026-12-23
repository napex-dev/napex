// The stand-in for an import nothing provides: a wire adapter or a function that a mock can answer, and else a Gap and an error.

import { adapters } from './adapters.js';
import { mockable } from './apex.js';

export const gapAdapter = (name) => adapters[name] ?? mockable(name);
