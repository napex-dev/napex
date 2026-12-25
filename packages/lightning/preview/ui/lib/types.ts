// What the preview's server says to its pages, in the server's own types where it says it in a push.

import type { Logged } from '../../src/session/index.ts';

type KeysOf<U> = U extends unknown ? keyof U : never;
type HeldAt<U, K> = U extends unknown ? (K extends keyof U ? U[K] : never) : never;
type AnyOf<U> = Pick<U, keyof U> & { [K in Exclude<KeysOf<U>, keyof U>]?: HeldAt<U, K> };

type LoggedCall = Extract<Logged, { type: 'call' | 'job' }>;
export type Call = AnyOf<LoggedCall>;
export type Event = AnyOf<Exclude<Logged, LoggedCall>>;
export type Entry = Call | Event;
export type Outcome = AnyOf<LoggedCall['outcome']>;

export interface Mock {
  result?: unknown;
  error?: unknown;
  never?: boolean;
  delay?: number;
}

export interface Scenario {
  states: string[];
  state?: string;
  unsaved?: boolean;
  mocks: Record<string, Mock>;
  props: Record<string, unknown>;
  imported: string[];
  warnings: string[];
  user?: { username?: string; profile?: string; permissionSets?: string[]; permissionSetGroups?: string[]; role?: string };
  previewUser?: { name: string };
  calloutMock?: string;
  problem?: { message: string; line?: number };
  refused?: string;
  draftGone?: boolean;
  recordId?: string;
  objectApiName?: string;
}

export interface Prop {
  name: string;
  type: 'string' | 'number' | 'boolean' | 'date' | 'datetime' | 'color' | 'json' | 'unknown';
  label?: string;
  default?: string;
  options?: string[];
}

export interface Info {
  name: string;
  props: Prop[];
  objects: string[];
  targets: string[];
  suggestions: string[];
  slds2?: boolean;
}

export interface Choices {
  users: { username: string; name: string; profile?: string }[];
  profiles: string[];
  permissionSets: string[];
  permissionSetGroups: string[];
  roles: string[];
  calloutMocks?: string[];
  problem?: string;
}

export type Changes = Record<string, string | null | undefined>;
