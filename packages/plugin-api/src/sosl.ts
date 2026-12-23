// A SOSL search as the search engine gets it: parsed, whether it is inline or a string (Search.query). Mirrors the
// parser's SoslExpr without its source location, as Query mirrors the SOQL AST.

import type { Value } from './values.ts';

export type SoslScope = 'ALL' | 'NAME' | 'EMAIL' | 'PHONE' | 'SIDEBAR';

export type SoslClause =
  | { kind: 'limit'; n: number }
  | { kind: 'limitBind'; name: string }
  | { kind: 'spellCorrection'; on: boolean }
  | { kind: 'snippet' }
  | { kind: 'metadata'; value: string }
  | { kind: 'division' }
  | { kind: 'dataCategory'; group: string }
  | { kind: 'pricebookId' }
  | { kind: 'mode'; mode: 'user' | 'system' }
  | { kind: 'other'; text: string };

export interface SoslSearch {
  /** The scope written (`IN NAME FIELDS`); null when the search does not write one. */
  scope: SoslScope | null;
  returning: { object: string; fields: string[]; where?: string; orderBy?: string; limit?: string; offset?: string }[];
  clauses: SoslClause[];
  /** Inline SOSL: the values of the bind variables in the RETURNING clauses (lower-cased names), read where the search is written. Absent for a string. */
  binds?: Map<string, Value>;
  /** SOSL given as a string: the FIND term as written. */
  term?: string;
}
