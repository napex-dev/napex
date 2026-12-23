// What the preview's server says to its pages, as far as the interface reads it.

export interface Outcome {
  kind: 'result' | 'error' | 'gap' | 'stopped' | 'problem' | 'never';
  value?: unknown;
  error?: { body?: unknown };
  message?: string;
  file?: string;
  line?: number;
}

export interface Call {
  id: number;
  at: string;
  type: 'call' | 'job';
  /** A call's `Class.method` or `lightning/module.name`; a job has its `name`. */
  method?: string;
  name?: string;
  args?: unknown;
  wire?: boolean;
  mocked?: boolean;
  delay?: number;
  ms: number;
  outcome: Outcome;
  debug: (string | { line?: number; message?: string })[];
  warnings: string[];
}

export interface Event {
  id: number;
  at: string;
  type: 'console' | 'toast' | 'gap' | 'navigate' | 'message' | 'compile' | 'reload' | 'load' | 'running';
  level?: string;
  title?: string;
  message?: string;
  channel?: string;
  payload?: unknown;
  file?: string;
  line?: number;
  run?: number;
}

export type Entry = Call | Event;

export interface Mock {
  result?: unknown;
  error?: unknown;
  never?: boolean;
  delay?: number;
}

/** The URL's preview state as the server reads it. */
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

/** What the component's source and meta file declare. */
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
}

/** Changes of the URL: an empty value is removed, so the state's holds; null is kept empty: none, whatever the state says. */
export type Changes = Record<string, string | null | undefined>;
