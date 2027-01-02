// Mapper: SOSL, inline or from a string — the FIND term, the search scope, RETURNING and the WITH and LIMIT clauses.

import { feature } from '@napex/apex-model';
import { BoundExpressionContext, type FieldSpecContext, type FieldSpecListContext, type FieldListContext, type SoslIdContext, type LimitClauseContext, type SoslLiteralContext, type SoslWithClauseContext } from '@apexdevtools/apex-parser';
import type { ParserRuleContext } from 'antlr4';
import type * as A from '../ast.ts';
import type { Mapper } from './mapper.ts';
import { mapExpr } from './expressions.ts';
import { filterAsQueryText, refuseInFind, unreadString } from './string-escapes.ts';
import { mapSoqlHaving, mapSoqlPath } from './soql.ts';

const LEAD_LOOKBACK = 200;
const PLAIN_FIELD = /^(\w+(\.\w+)*|toLabel\(\w+(\.\w+)*\))$/i;

function specsOf(list: FieldSpecListContext): FieldSpecContext[] {
  return [...(list.fieldSpec() ? [list.fieldSpec()] : []), ...list.fieldSpecList_list().flatMap(specsOf)];
}

const written = (c: ParserRuleContext) => c.start.getInputStream()!.getText(c.start.start, c.stop!.stop);

function idsOf(list: FieldListContext): SoslIdContext[] {
  return [...list.soslId_list(), ...list.fieldList_list().flatMap(idsOf)];
}


function mapLimit(c: LimitClauseContext): A.SoslClause {
  const n = c.IntegerLiteral();
  if (n) return { kind: 'limit', n: Number(n.getText()) };
  const bound = c.boundExpression() ? /^:\s*(\w+)$/.exec(written(c.boundExpression())) : null;
  return bound ? { kind: 'limitBind', name: bound[1]! } : { kind: 'other', text: written(c) };
}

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

function bindsIn(mp: Mapper, node: ParserRuleContext): A.SoslExpr['boundNames'] {
  if (node instanceof BoundExpressionContext) {
    const name = /^:\s*(\w+)/.exec(written(node))?.[1];
    return name ? [{ name, line: mp.pos(node).line }] : [];
  }
  return (node.children ?? []).flatMap((child) => ('children' in child ? bindsIn(mp, child as ParserRuleContext) : []));
}

export function mapSosl(mp: Mapper, s: SoslLiteralContext, loc: A.Loc): A.SoslExpr | A.Unsupported {
  const clauses = s.soslClauses();
  for (const c of clauses.soslWithClause_list()) if (c.StringLiteral()) unreadString(c.StringLiteral().getText(), 'WITH METADATA', loc);
  if (clauses.UPDATE()) return mp.unsupported(feature`SOSL with UPDATE`, s);
  const group = clauses.searchGroup();
  const scope = group ? (group.getText().toUpperCase().replace(/FIELDS$/, '') as A.SoslScope) : null;
  const withs = [...clauses.soslWithClause_list().map(mapWith), ...(clauses.limitClause() ? [mapLimit(clauses.limitClause())] : [])];
  const bound = s.boundExpression();
  const term = /'(.*)'$/s.exec(s.FindLiteral()?.getText() ?? '')?.[1];
  if (term) refuseInFind(mp, term, s);
  const returning: A.SoslReturning[] = [];
  const boundNames: A.SoslExpr['boundNames'] = [];
  const list = clauses.fieldSpecList();
  const whole = written(s);
  const text = whole.replace(/^\[\s*|\s*\]$/g, '');
  const start = s.start.start + whole.length - whole.replace(/^\[\s*/, '').length;
  for (const spec of list ? specsOf(list) : []) {
    const fields = spec.fieldList() ? spec.fieldList().getText().split(',') : ['Id'];
    if (!fields.every((f) => PLAIN_FIELD.test(f))) return mp.unsupported(feature`SOSL RETURNING with a field that is not a plain name`, s);
    const filter = spec.WHERE() ? spec.logicalExpression() : null;
    const order = spec.fieldOrderList();
    const limit = spec.limitClause();
    const offset = spec.offsetClause();
    const from = spec.soslId_list()[0]!;
    const col = (ctx: ParserRuleContext) => ctx.start.start - start + 1;
    const bind = (c: { boundExpression(): BoundExpressionContext | null } | null): A.SoqlValue | undefined => (c?.boundExpression() ? { kind: 'bind', expr: mapExpr(mp, c.boundExpression()!.expression()) } : undefined);
    const query: A.SoqlQuery = {
      from: from.getText(),
      fromCol: col(from),
      select: (spec.fieldList() ? idsOf(spec.fieldList()) : []).map((f) => ({ kind: 'field', path: f.getText().split('.'), col: col(f) })),
      orderBy: (order?.fieldOrder_list() ?? []).flatMap((o) => (o.fieldName() ? [{ path: mapSoqlPath(mp, o.fieldName()), col: col(o.fieldName()), desc: !!o.DESC(), nullsLast: !!o.LAST() }] : [])),
      ...(filter && { where: mapSoqlHaving(mp, filter, col, () => {}) }),
      ...(bind(limit) && { limit: bind(limit) }),
      ...(bind(offset) && { offset: bind(offset) }),
    };
    for (const clause of [filter, limit, offset]) if (clause) boundNames.push(...bindsIn(mp, clause));
    returning.push({
      query,
      object: spec.soslId_list()[0]!.getText(),
      fields,
      ...(filter && { where: filterAsQueryText(filter) }),
      ...(order && { orderBy: written(order) }),
      ...(limit && { limit: written(limit).replace(/^limit\s+/i, '') }),
      ...(offset && { offset: written(offset).replace(/^offset\s+/i, '') }),
    });
  }
  const stream = s.start.getInputStream()!;
  const lead = /\[(\s*)$/.exec(stream.getText(Math.max(0, s.start.start - LEAD_LOOKBACK), s.start.start - 1))?.[1];
  const limit = clauses.limitClause()?.boundExpression();
  return { kind: 'Sosl', text, ...(lead && { lead }), ...(limit && { limit: { kind: 'bind' as const, expr: mapExpr(mp, limit.expression()) } }), find: bound ? mapExpr(mp, bound.expression()) : null, returning, scope, clauses: withs, boundNames, loc };
}
