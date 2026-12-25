// The email invocations and capacity a transaction has used; Test.startTest counts afresh.

import type { OrgRun } from './run-state.ts';

export const startTestEmail = ({ email }: OrgRun): void => void email.counts.push(0);

export function stopTestEmail({ email }: OrgRun): void {
  if (email.counts.length > 1) email.counts.pop();
}

export const emailInvocations = ({ email }: OrgRun): number => email.counts.at(-1)!;
