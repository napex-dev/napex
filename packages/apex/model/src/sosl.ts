// A SOSL search as the search engine gets it, inline or Search.query: the parser's SoslExpr without its source location.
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
  scope: SoslScope | null;
  returning: { object: string; fields: string[]; where?: string; orderBy?: string; limit?: string; offset?: string }[];
  clauses: SoslClause[];
  binds?: Map<string, Value>;
  term?: string;
}
