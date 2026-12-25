// A call from a page as it is asked and answered, and what a mock answers in the org's place.

import type { CallOutcome, CallReport, Json } from '@napex/project/live';
import type { Mock } from './states.ts';

export interface PageRef {
  component: string;
  search: string;
}

export interface CallRequest {
  className?: string;
  method?: string;
  adapter?: string;
  args: { [name: string]: Json };
  wire: boolean;
  page?: PageRef;
}

export type Outcome = CallOutcome | { kind: 'never' } | { kind: 'unmocked' };

export interface Answer extends Omit<CallReport, 'outcome'> {
  outcome: Outcome;
  mocked?: boolean;
  delay?: number;
}

export const answer = (outcome: Outcome): Answer => ({ outcome, debug: [], warnings: [], ms: 0 });

export function mockedOutcome(mock: Mock): Outcome | undefined {
  if (mock.never) return { kind: 'never' };
  if (mock.error !== undefined) {
    const body = typeof mock.error === 'string' ? { message: mock.error } : mock.error;
    return { kind: 'error', error: { status: 500, statusText: 'Server Error', ok: false, headers: {}, body } };
  }
  return mock.result === undefined ? undefined : { kind: 'result', value: mock.result };
}
