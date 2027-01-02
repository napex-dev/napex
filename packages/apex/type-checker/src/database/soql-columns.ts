// Checker: SOQL columns — the fields and relationships a query names that its object lacks, and the compile error the org shows for one (cases soql/319-336).

import { SHOWN_AROUND, dateFunctionOf, findRelationship, located, windowEnd, windowStart, type FieldDescribe, type SObjectDescribe } from '@napex/apex-model';
import type { Checker } from '../checker.ts';
import { field as fieldOf, sobjectDescribe } from './soql.ts';

export const custom = (kind: 'field' | 'relationship' | 'object', suffix: string) =>
  `If you are attempting to use a custom ${kind}, be sure to append the '${suffix}' after the custom ${kind} name. Please reference your WSDL or the describe call for the appropriate names.`;

const unknownColumn = (name: string, entity: string) => `No such column '${name}' on entity '${entity}'. ${custom('field', '__c')}`;
const unknownRelationship = (name: string) => `Didn't understand relationship '${name}' in field path. ${custom('relationship', '__r')}`;
export const unknownChildRelationship = (name: string) => `Didn't understand relationship '${name}' in FROM part of query call. ${custom('relationship', '__r')}`;

function columnShifts(before: string): boolean {
  const code = before.replace(/'(?:[^'\\]|\\.)*'/g, "''");
  return /(?<![\s<>=!])[<>=!]|[<>=!](?![\s<>=!])|:|\border\s+by\b[^()]*,/i.test(code);
}

function overLines(text: string, lead: string, at: number, message: string): string {
  const before = text.slice(0, at).replace(/\s+/g, ' ');
  const first = text.slice(0, text.indexOf('\n')).replace(/\r$/, '');
  if (columnShifts(before) || windowStart(before, before.length) || first.length > before.length + SHOWN_AROUND) return message;
  return located(lead + first, before.length, before.length + 1, message);
}

export function queryProblem({ text, lead = '' }: { text: string; lead?: string }, col: number, message: string): string {
  const at = col - 1;
  if (lead.includes('\n')) return message;
  if (text.includes('\n')) return overLines(text, lead, at, message);
  if (columnShifts(text.slice(0, at))) return message;
  const start = windowStart(text, at);
  return located((start ? '' : lead) + text.slice(start, windowEnd(text, at)), at - start, col, message);
}

const RELATIONSHIP_LEVELS = 5;
const TOO_DEEP = 'cannot query foreign key relationships more than 5 levels away from the root SObject';

const unprefixed = (d: SObjectDescribe, path: string[]): string[] => (path.length > 1 && path[0]!.toLowerCase() === d.name.toLowerCase() && !findRelationship(d, path[0]!) ? path.slice(1) : path);

export const columnKey = (d: SObjectDescribe, path: string[]): string => unprefixed(d, path).join('.').toLowerCase();

export interface Column {
  object: SObjectDescribe;
  field: FieldDescribe;
}

const readsName = (lookup: FieldDescribe): boolean => !!lookup.namePointing && !(lookup.referenceTo?.length === 1 && lookup.referenceTo[0] === 'PermissionSet');

export function lookupObject(ck: Checker, lookup: FieldDescribe): SObjectDescribe | undefined {
  if (readsName(lookup)) return sobjectDescribe(ck, 'Name');
  return lookup.referenceTo?.length === 1 ? sobjectDescribe(ck, lookup.referenceTo[0]!) : undefined;
}

type Walked = { column: Column } | { problem: string } | undefined;

function walk(ck: Checker, d: SObjectDescribe, path: string[]): Walked {
  let rest = unprefixed(d, path);
  if (rest.length > RELATIONSHIP_LEVELS + 1) return { problem: TOO_DEEP };
  let at: SObjectDescribe | undefined = d;
  while (at && !at.partial) {
    const [head, ...tail] = rest;
    if (!tail.length) {
      const field = fieldOf(ck, at, head!);
      return field ? { column: { object: at, field } } : { problem: unknownColumn(head!, at.name) };
    }
    const lookup = findRelationship(at, head!);
    if (!lookup) return { problem: unknownRelationship(head!) };
    if (readsName(lookup) && tail.length > 1) return undefined;
    at = lookupObject(ck, lookup);
    rest = tail;
  }
  return undefined;
}

export function columnProblem(ck: Checker, d: SObjectDescribe, path: string[]): string | undefined {
  if (dateFunctionOf(path)) return undefined;
  const walked = walk(ck, d, path);
  return walked && 'problem' in walked ? walked.problem : undefined;
}

export function columnOf(ck: Checker, d: SObjectDescribe, path: string[]): Column | undefined {
  const walked = walk(ck, d, path);
  return walked && 'column' in walked ? walked.column : undefined;
}
