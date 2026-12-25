// The live org of a component preview: one org store kept alive across a component's calls and code edits, each call a transaction of its own (docs/explanation/design/preview.md).

import type { DebugLine } from '@napex/apex-interpreter';
import type { Json, UiCall, UiOutcome } from '@napex/lightning-data';

export interface ApexCall {
  className: string;
  method: string;
  args: { [name: string]: Json };
  wire: boolean;
}

export type CallOutcome =
  | UiOutcome
  | { kind: 'gap'; message: string }
  | { kind: 'stopped'; message: string }
  | { kind: 'problem'; message: string; file?: string; line?: number };

export interface CallReport {
  outcome: CallOutcome;
  debug: DebugLine[];
  warnings: string[];
  ms: number;
}

export interface JobReport extends CallReport {
  name: string;
}

export interface LiveOrg {
  call(call: ApexCall): CallReport;
  uiCall(request: UiCall): CallReport;
  runJobs(): JobReport[];
  readonly pendingJobs: boolean;
  onJob?(listener: () => void): void;
  reload(): void;
  reset(): void;
  records(sobject: string, search?: string, limit?: number): FoundRecords;
  objectOf(id: string): FoundObject;
  check(className: string): CompileCheck | undefined;
  userChoices(): UserChoices;
  setUser(choice: UserChoice | undefined): { user: PreviewUser } | { refused: string };
  currentUser(): PreviewUser;
  setCalloutMock(className: string | undefined): { refused: string } | undefined;
  calloutMocks(): string[];
}

interface FoundRecords {
  records: { id: string; name: string }[];
  problem?: string;
}

interface FoundObject {
  sobject?: string;
  problem?: string;
}

export type UserChoice =
  | { username: string }
  | { profile: string; permissionSets?: string[]; permissionSetGroups?: string[]; role?: string };

export interface UserChoices {
  users: { username: string; name: string; profile: string }[];
  profiles: string[];
  permissionSets: string[];
  permissionSetGroups: string[];
  roles: string[];
  problem?: string;
}

export interface PreviewUser {
  id: string;
  username: string;
  name: string;
  profile: string;
  language?: string;
  customPermissions: string[];
  userPermissions: string[];
}

export interface CompileCheck {
  message: string;
  file?: string;
  line?: number;
}
