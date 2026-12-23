// Mapper: SOSL, inline or from a string — the FIND term, the search scope, RETURNING and the WITH and LIMIT clauses.

import type { FieldSpecContext, FieldSpecListContext, LimitClauseContext, SoslLiteralContext, SoslWithClauseContext } from '@apexdevtools/apex-parser';
import type { ParserRuleContext } from 'antlr4';
import type * as A from '../ast.ts';
import type { Mapper } from '../map.ts';
import { mapExpr } from './expressions.ts';

// A field name or path, or `toLabel(path)`, which the SOQL the search runs reads as a query does (case tests/Tst_SoslToLabel).
const PLAIN_FIELD = /^(\w+(\.\w+)*|toLabel\(\w+(\.\w+)*\))$/i;

/** The field specs of a RETURNING list, in order (the grammar nests the rest of the list to the right). */
function specsOf(list: FieldSpecListContext): FieldSpecContext[] {
  return [...(list.fieldSpec() ? [list.fieldSpec()] : []), ...list.fieldSpecList_list().flatMap(specsOf)];
}

const written = (c: ParserRuleContext) => c.start.getInputStream()!.getText(c.start.start, c.stop!.stop);


function mapLimit(c: LimitClauseContext): A.SoslClause {
  const n = c.IntegerLiteral();
  if (n) return { kind: 'limit', n: Number(n.getText()) };
  // `LIMIT :count`, a bound local or field (case tests/Tst_SoslOverallLimitShapes).
  const bound = c.boundExpression() ? /^:\s*(\w+)$/.exec(written(c.boundExpression())) : null;
  return bound ? { kind: 'limitBind', name: bound[1]! } : { kind: 'other', text: written(c) };
}

/** One WITH clause; the ones the org's search does not distinguish keep their text (`other`). */
function mapWith(c: SoslWithClauseContext): A.SoslClause {
  if (c.SPELL_CORRECTION()) return { kind: 'spellCorrection', on: c.BooleanLiteral().getText().toLowerCase() === 'true' };
  if (c.SNIPPET()) return { kind: 'snippet' };
  if (c.METADATA() && c.StringLiteral()) return { kind: 'metadata', value: c.StringLiteral().getText().slice(1, -1) };
  if (c.DIVISION()) return { kind: 'division' };
  if (c.DATA() && c.filteringExpression()) return { kind: 'dataCategory', group: c.filteringExpression().start.text ?? '' };
  if (c.PRICEBOOKID()) return { kind: 'pricebookId' };
  if (c.USER_MODE()) return { kind: 'mode', mode: 'user' };
  if (c.SYSTEM_MODE()) return { kind: 'mode', mode: 'system' };
  return { kind: 'other', text: written(c) };
}

/** `[FIND :term RETURNING Account(Id, Name), Contact]`. Search groups, WITH, LIMIT and UPDATE clauses are gaps; inside RETURNING the filter, ORDER BY, LIMIT and OFFSET are kept as text. */
export function mapSosl(mp: Mapper, s: SoslLiteralContext, loc: A.Loc): A.SoslExpr | A.Unsupported {
  const clauses = s.soslClauses();
  if (clauses.UPDATE()) return mp.unsupported('SOSL with UPDATE', s);
  const group = clauses.searchGroup();
  const scope = group ? (group.getText().toUpperCase().replace(/FIELDS$/, '') as A.SoslScope) : null;
  const withs = [...clauses.soslWithClause_list().map(mapWith), ...(clauses.limitClause() ? [mapLimit(clauses.limitClause())] : [])];
  const bound = s.boundExpression();
  const returning: A.SoslReturning[] = [];
  const list = clauses.fieldSpecList();
  for (const spec of list ? specsOf(list) : []) {
    const fields = spec.fieldList() ? spec.fieldList().getText().split(',') : ['Id'];
    if (!fields.every((f) => PLAIN_FIELD.test(f))) return mp.unsupported('SOSL RETURNING with a field that is not a plain name', s);
    // USING ListView does not change what the org returns (case tests/Tst_SoslReturningClauses).
    const filter = spec.WHERE() ? spec.logicalExpression() : null;
    const order = spec.fieldOrderList();
    const limit = spec.limitClause();
    const offset = spec.offsetClause();
    returning.push({
      object: spec.soslId_list()[0]!.getText(),
      fields,
      ...(filter && { where: written(filter) }),
      ...(order && { orderBy: written(order) }),
      ...(limit && { limit: written(limit).replace(/^limit\s+/i, '') }),
      ...(offset && { offset: written(offset).replace(/^offset\s+/i, '') }),
    });
  }
  return { kind: 'Sosl', find: bound ? mapExpr(mp, bound.expression()) : null, returning, scope, clauses: withs, loc };
}
