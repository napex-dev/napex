// What the Java regex translation returns and the group state it keeps while translating (cases regex/*).

export interface Translated {
  pattern: string;
  source: string;
  flags: string;
  groups: number;
  names: string[];
  anyCase: boolean;
  splitsPairs: boolean;
  asciiRefs: boolean;
  unicodeRefs: boolean;
  hasAnchors: boolean;
  hasLook: boolean;
  usesDollar: boolean;
  looseCaptures: boolean;
  usesLastMatch: boolean;
}

export interface Scope {
  s: boolean;
  m: boolean;
  x: boolean;
  i: boolean;
  u: boolean;
  closer: string;
  start: number;
  capStart: number;
  risky: boolean;
}
