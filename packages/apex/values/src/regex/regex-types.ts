// What the Java regex translation returns and the group state it keeps while translating (cases regex/*).

export interface Translated {
  pattern: string;
  source: string;
  flags: string;
  groups: number;
  names: string[];
  unicodeCase: boolean;
  hasAnchors: boolean;
  hasLook: boolean;
  usesDollar: boolean;
  looseCaptures: boolean;
  unpinnedEnds: boolean;
}

export interface Scope {
  s: boolean;
  m: boolean;
  x: boolean;
  mods: string[];
  closer: string;
  start: number;
  capStart: number;
  risky: boolean;
}
