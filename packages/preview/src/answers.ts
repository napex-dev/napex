// A call from a page as it is asked and answered, and what a mock answers in the org's place.

import type { CallOutcome, CallReport, Json } from '@napex/project';
import type { Mock } from './states.ts';

/** The page that calls: the component it shows and the query of its URL, which says the state, the changes and the user. */
export interface PageRef {
  component: string;
  search: string;
}

export interface CallRequest {
  /** An Apex call. */
  className?: string;
  method?: string;
  /** Or an adapter that is a Gap unless mocked: `lightning/uiRecordApi.getRecord`. */
  adapter?: string;
  args: { [name: string]: Json };
  wire: boolean;
  page?: PageRef;
}

/** `never` is a mock that does not answer; `unmocked` says an adapter has no mock, so it is a Gap. */
export type Outcome = CallOutcome | { kind: 'never' } | { kind: 'unmocked' };

export interface Answer extends Omit<CallReport, 'outcome'> {
  outcome: Outcome;
  /** A mock answered in the org's place. */
  mocked?: boolean;
  /** How long the page holds the answer back. */
  delay?: number;
}

export const answer = (outcome: Outcome): Answer => ({ outcome, debug: [], warnings: [], ms: 0 });

/** What the mock answers, or undefined when it only delays the real answer. A wire and a caller get an error as the org shapes it. */
export function mockedOutcome(mock: Mock): Outcome | undefined {
  if (mock.never) return { kind: 'never' };
  if (mock.error !== undefined) {
    const body = typeof mock.error === 'string' ? { message: mock.error } : mock.error;
    return { kind: 'error', error: { status: 500, statusText: 'Server Error', ok: false, headers: {}, body } };
  }
  return mock.result === undefined ? undefined : { kind: 'result', value: mock.result };
}
