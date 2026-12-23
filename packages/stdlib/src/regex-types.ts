// What the Java regex translation returns and the group state it keeps while translating (cases regex/*).

/** A Java pattern as JS: source, flags (`i`, `u`, `v`), and the JS group name of every Java group. */
export interface Translated {
  pattern: string;
  source: string;
  flags: string;
  groups: number;
  /** names[n - 1] is the JS group name of Java group n. */
  names: string[];
  /** `(?u)`: case-insensitive matching is Unicode aware, not ASCII-only. */
  unicodeCase: boolean;
  /** The pattern has ^, $, \A, \z or \Z, which bind to a region's bounds. */
  hasAnchors: boolean;
  /** The pattern looks around the match (lookaround, \b, \B), which a region's bounds can hide. */
  hasLook: boolean;
  /** The pattern has `$`, which may match before a final line terminator. */
  usesDollar: boolean;
  /** A repeated group with an optional or alternative capture: the match is Java's, what its groups hold may not be (case regex/072). */
  looseCaptures: boolean;
  /** A construct whose hitEnd and requireEnd the cases do not pin: lookaround, \b, ^, \A and \Z (case regex/010). */
  unpinnedEnds: boolean;
}

export interface Scope {
  s: boolean;
  m: boolean;
  x: boolean;
  /** Modifier groups `(?i:` opened by a mid-pattern flag; they close with this scope. */
  mods: string[];
  /** What closes the group in the output. */
  closer: string;
  /** Where the group starts in the output. */
  start: number;
  /** Capture groups opened before this one, and whether it (or a group in it) has an alternation or optional part. */
  capStart: number;
  risky: boolean;
}
