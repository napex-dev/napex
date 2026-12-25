// Which raised errors Apex code may catch.

import { ApexException } from '@napex/apex-model';

const UNCATCHABLE_TYPES = new Set(['system.limitexception', 'system.assertexception']);

export function isUncatchable(e: ApexException): boolean {
  return e.uncatchable || UNCATCHABLE_TYPES.has(e.type.toLowerCase());
}

export function endsTriggerAsDmlError(e: unknown): e is ApexException {
  return e instanceof ApexException && (e.type.toLowerCase() === 'system.finalexception' || !isUncatchable(e));
}
