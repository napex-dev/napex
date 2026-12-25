// Checker: SOQL columns — the fields and relationships a query names that its object lacks, and the compile error the org shows for one (cases soql/319-336).

import type * as A from '@napex/apex-parser';
import { dateFunctionOf, findField, findRelationship, relationshipType, type SObjectDescribe } from '@napex/apex-model';
import type { Checker } from '../checker.ts';
import { sobjectDescribe } from './soql.ts';

const SHOWN_AROUND = 31;
const SEPARATOR = /[\s,]/;

const custom = (kind: 'field' | 'relationship', suffix: string) =>
  `If you are attempting to use a custom ${kind}, be sure to append the '${suffix}' after the custom ${kind} name. Please reference your WSDL or the describe call for the appropriate names.`;

const unknownColumn = (name: string, entity: string) => `No such column '${name}' on entity '${entity}'. ${custom('field', '__c')}`;
const unknownRelationship = (name: string) => `Didn't understand relationship '${name}' in field path. ${custom('relationship', '__r')}`;
export const unknownChildRelationship = (name: string) => `Didn't understand relationship '${name}' in FROM part of query call. ${custom('relationship', '__r')}`;

function columnShifts(before: string): boolean {
  const code = before.replace(/'(?:[^'\\]|\\.)*'/g, "''");
  return /(?<![\s<>=!])[<>=!]|[<>=!](?![\s<>=!])|:|\border\s+by\b[^()]*,/i.test(code);
}

const located = (shown: string, at: number, column: number, message: string) => `\n${shown}\n${' '.repeat(at)}^\nERROR at Row:1:Column:${column}\n${message}`;

const windowStart = (text: string, at: number): number => {
  const head = at > SHOWN_AROUND ? text.slice(0, at - SHOWN_AROUND + 1) : '';
  return Math.max(head.lastIndexOf(' '), head.lastIndexOf(','), head.lastIndexOf('\t')) + 1;
};

function overLines(text: string, lead: string, at: number, message: string): string {
  const before = text.slice(0, at).replace(/\s+/g, ' ');
  const first = text.slice(0, text.indexOf('\n')).replace(/\r$/, '');
  if (columnShifts(before) || windowStart(before, before.length) || first.length > before.length + SHOWN_AROUND) return message;
  return located(lead + first, before.length, before.length + 1, message);
}

export function queryProblem({ text, lead = '' }: A.SoqlExpr, col: number, message: string): string {
  const at = col - 1;
  if (lead.includes('\n')) return message;
  if (text.includes('\n')) return overLines(text, lead, at, message);
  if (columnShifts(text.slice(0, at))) return message;
  const start = windowStart(text, at);
  const cut = text.slice(at + SHOWN_AROUND).search(SEPARATOR);
  const end = cut < 0 ? text.length : at + SHOWN_AROUND + cut;
  return located((start ? '' : lead) + text.slice(start, end), at - start, col, message);
}

export function columnProblem(ck: Checker, d: SObjectDescribe, path: string[]): string | undefined {
  if (dateFunctionOf(path)) return undefined;
  const prefixed = path.length > 1 && path[0]!.toLowerCase() === d.name.toLowerCase() && !findRelationship(d, path[0]!);
  let rest = prefixed ? path.slice(1) : path;
  let at: SObjectDescribe | undefined = d;
  while (at && !at.partial) {
    const [head, ...tail] = rest;
    if (!tail.length) return findField(at, head!) ? undefined : unknownColumn(head!, at.name);
    const lookup = findRelationship(at, head!);
    if (!lookup) return unknownRelationship(head!);
    if (lookup.referenceTo?.length !== 1) return undefined;
    at = sobjectDescribe(ck, relationshipType(lookup));
    rest = tail;
  }
  return undefined;
}
