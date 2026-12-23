// Mapper: soql-from — the FROM clause: its object, the aliases it gives the object and parent paths, and the field paths written with them (cases soql/236-242).

import type { FromNameListContext } from '@apexdevtools/apex-parser';
import type * as A from '../ast.ts';

// Words SOQL reserves: the grammar takes one of them for an alias where the org reads a clause.
const RESERVED = new Set(['and', 'asc', 'desc', 'excludes', 'first', 'from', 'group', 'having', 'in', 'includes', 'last', 'like', 'limit', 'not', 'null', 'nulls', 'or', 'select', 'where', 'with']);

const noRelationship = (name: string) =>
  `Didn't understand relationship '${name}' in field path. If you are attempting to use a custom relationship, be sure to append the '__r' after the custom relationship name. Please reference your WSDL or the describe call for the appropriate names.`;

/** What FROM names: the object, each alias with the path it stands for (empty for the object itself), and the parent paths joined after the object. */
export interface FromClause {
  from: string;
  aliases: Map<string, string[]>;
  joins: NonNullable<A.SoqlQuery['joins']>;
  /** A form the org refuses, with its message. */
  refused?: string;
  /** A form napex does not run. */
  unsupported?: string;
}

export function mapSoqlFrom(list: FromNameListContext): FromClause {
  const names = list.fieldName_list();
  const written = list.soqlId_list();
  const aliasAfter = (i: number) =>
    written.find((a) => a.start.start > names[i]!.stop!.stop && (i + 1 === names.length || a.start.start < names[i + 1]!.start.start))?.getText();
  const clause: FromClause = { from: names[0]?.getText() ?? '', aliases: new Map(), joins: [] };
  for (const [i, name] of names.entries()) {
    const alias = aliasAfter(i);
    if (alias && RESERVED.has(alias.toLowerCase())) clause.unsupported ??= `the reserved word ${alias} as an alias in FROM`;
    if (i === 0) {
      if (alias) clause.aliases.set(alias.toLowerCase(), []);
      continue;
    }
    const [head, ...rest] = name.soqlId_list().map((id) => id.getText());
    if (!rest.length) {
      clause.refused ??= `A driving SObject type has already been set, all other entity types in the FROM clause must be relationships to the initial object.  The driving object is ${clause.from}.`;
      continue;
    }
    const prefix = clause.aliases.get(head!.toLowerCase()) ?? (head!.toLowerCase() === clause.from.toLowerCase() ? [] : undefined);
    if (!prefix) clause.refused ??= noRelationship(head!);
    else if (!alias) clause.unsupported ??= 'a second FROM entry without an alias';
    else {
      const path = [...prefix, ...rest];
      clause.joins.push({ written: name.getText(), path });
      clause.aliases.set(alias.toLowerCase(), path);
    }
  }
  return clause;
}

const DATE_FUNCTION = /^(\w+)\((.+)\)$/;

/** Every field path of the query's own clauses, replaced by what `change` returns. Subqueries keep theirs. */
function eachPath(q: A.SoqlQuery, change: (path: string[]) => string[]): void {
  const one = (path: string[]): string[] => {
    const fn = path.length === 1 ? DATE_FUNCTION.exec(path[0]!) : null;
    return fn ? [`${fn[1]}(${change(fn[2]!.split('.')).join('.')})`] : change(path);
  };
  const condition = (c: A.SoqlCondition | undefined): void => {
    if (!c) return;
    if (c.kind === 'compare') c.path = one(c.path);
    else if (c.kind === 'not') condition(c.item);
    else c.items.forEach(condition);
  };
  for (const s of q.select) if (s.kind === 'field' || s.kind === 'aggregate' || s.kind === 'typeof') s.path = one(s.path);
  condition(q.where);
  condition(q.having);
  for (const o of q.orderBy) o.path = one(o.path);
  if (q.groupBy) q.groupBy = q.groupBy.map(one);
}

/** The subqueries in WHERE. */
function semiJoins(c: A.SoqlCondition | undefined): A.SoqlQuery[] {
  if (!c) return [];
  if (c.kind === 'compare') return c.value.kind === 'subquery' ? [c.value.query] : [];
  return c.kind === 'not' ? semiJoins(c.item) : c.items.flatMap(semiJoins);
}

/**
 * Writes the query's paths without its aliases, so that everything after the mapper sees field paths only.
 * A child subquery sees the alias of the query around it: in its FROM it is that object, in a field path it is out of scope.
 * A name that is no alias stays, and is refused as a relationship the object does not have.
 */
export function resolveAliases(q: A.SoqlQuery, clause: FromClause): void {
  if (!clause.aliases.size) return;
  q.aliases = [...clause.aliases.keys()];
  if (clause.joins.length) q.joins = clause.joins;
  eachPath(q, (path) => {
    const prefix = path.length > 1 ? clause.aliases.get(path[0]!.toLowerCase()) : undefined;
    return prefix ? [...prefix, ...path.slice(1)] : path;
  });
  const outer = (name: string) => clause.aliases.has(name.toLowerCase());
  for (const s of q.select) {
    if (s.kind !== 'children') continue;
    const child = s.query;
    const [head, ...rest] = child.from.split('.');
    if (rest.length && outer(head!)) child.from = rest.join('.');
    if (child.aliases?.some(outer)) q.refused ??= 'FROM expression already contains alias.';
    eachPath(child, (path) => {
      if (path.length > 1 && outer(path[0]!)) q.refused ??= `filter must only reference objects within scope: ${path[0]}`;
      return path;
    });
  }
  for (const sub of semiJoins(q.where)) {
    const [head, ...rest] = sub.from.split('.');
    if (rest.length && outer(head!)) q.refused ??= 'First SObject of the FROM statement must be a valid SObject type.';
  }
}
