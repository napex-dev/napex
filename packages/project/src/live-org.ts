// The live org of a component preview: one org store kept alive across a component's calls and code edits, each call a transaction of its own (docs/explanation/design/preview.md).

import type { DebugLine } from '@napex/runtime';

/** A value as it crosses to the component: plain JSON. */
export type Json = null | boolean | number | string | Json[] | { [key: string]: Json };

/** A component's call of an `@AuraEnabled` method, as `@salesforce/apex/[ns.]Class.method` names it. */
export interface ApexCall {
  /** `InvoiceController`, or `ns.InvoiceController`. */
  className: string;
  method: string;
  /** The argument object the component passed. */
  args: { [name: string]: Json };
  /** Called through `@wire`, which the org allows only for `cacheable=true` methods. */
  wire: boolean;
}

/** The error object a component catches, or gets as a wire's `error`. */
export interface CallError {
  status: number;
  statusText: string;
  ok: false;
  headers: { [name: string]: string };
  body: Json;
}

/** What a call came to. A Gap is never an error of the Apex. A method that returns nothing answers null. */
export type CallOutcome =
  | { kind: 'result'; value: Json }
  | { kind: 'error'; error: CallError }
  | { kind: 'gap'; message: string }
  /** The host asked it to stop: rolled back, so nothing it changed is kept. */
  | { kind: 'stopped'; message: string }
  /** The project's code does not compile, or the class or method is not there or not `@AuraEnabled`. */
  | { kind: 'problem'; message: string; file?: string; line?: number };

export interface CallReport {
  outcome: CallOutcome;
  debug: DebugLine[];
  /** What a save could not run. */
  warnings: string[];
  ms: number;
}

/** An async job that ran after the call that queued it. */
export interface JobReport extends CallReport {
  /** The job's class and kind, for the log: `InvoiceQueueable (Queueable)`. */
  name: string;
}

/** A component's call of a `lightning/ui*Api` adapter or function, `lightning/uiRecordApi.getRecord`, with its config or arguments. */
export interface UiCall {
  adapter: string;
  args: { [name: string]: Json };
}

export interface LiveOrg {
  call(call: ApexCall): CallReport;
  /** The UI API's answer, as the same user over the same records. */
  uiCall(request: UiCall): CallReport;
  /** Runs the async jobs queued since the last time, each in a transaction of its own, and those they queue. */
  runJobs(): JobReport[];
  /** Whether jobs wait for `runJobs`. */
  readonly pendingJobs: boolean;
  /** `listener` is called before each queued job starts and after the last one ends, whatever ran them, so a host can time each by itself. */
  onJob?(listener: () => void): void;
  /** The project's source changed: later calls run the new code, over the records as they are now. */
  reload(): void;
  /** Back to the seed data. */
  reset(): void;
  /** Records of one object, for the side panel's record picker: Id and name field, first `limit`, filtered on the name. */
  records(sobject: string, search?: string, limit?: number): { id: string; name: string }[];
  /** The object of the record with this Id in the data as it is now; undefined when there is none. */
  objectOf(id: string): string | undefined;
  /** Why the project cannot be opened, or a class (`Cls` or `ns.Cls`) and what it reaches does not compile; undefined when nothing is wrong. */
  check(className: string): CompileCheck | undefined;
  /** What the user picker offers, from the project's source, the built-in setup records and the seed. */
  userChoices(): UserChoices;
  /** Who later calls and jobs run as; undefined is the user of the project flags. Kept across reload and reset. Refused with a message when the choice names what is not there. */
  setUser(choice: UserChoice | undefined): { user: PreviewUser } | { refused: string };
  /** Who calls run as now. */
  currentUser(): PreviewUser;
  /** The `HttpCalloutMock` class of the project that answers callouts of later calls and jobs; undefined answers none. Kept across reload and reset. */
  setCalloutMock(className: string | undefined): { refused: string } | undefined;
  /** The project's classes that implement `HttpCalloutMock` and can be made without arguments. */
  calloutMocks(): string[];
}

/** An existing user by username, or a made-up one with a profile, permission sets, permission set groups and a role (names as Apex sees them). */
export type UserChoice =
  | { username: string }
  | { profile: string; permissionSets?: string[]; permissionSetGroups?: string[]; role?: string };

export interface UserChoices {
  users: { username: string; name: string; profile: string }[];
  profiles: string[];
  permissionSets: string[];
  permissionSetGroups: string[];
  roles: string[];
}

/** The user as a component may ask about them (`@salesforce/user`, `userPermission`, `customPermission`). */
export interface PreviewUser {
  id: string;
  username: string;
  name: string;
  profile: string;
  /** User.LanguageLocaleKey: `da`, `en_US`. */
  language?: string;
  /** The custom permissions they hold, by API name. */
  customPermissions: string[];
  /** The user permissions they hold, by API name (`ViewSetup`), as far as the project's metadata says. */
  userPermissions: string[];
}

export interface CompileCheck {
  message: string;
  file?: string;
  line?: number;
}
