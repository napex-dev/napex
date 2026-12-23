// Flow services: what the standard library lends the Flow runner, which depends on the plugin API only. One member per line.

import type { ApexObject, FlowServices, NativeContext } from '@napex/plugin-api';
import { flowClock } from './flow-clock.ts';
import { evaluateFlowFormula } from './flow-formulas.ts';
import { userRoleField } from './flow-user-role.ts';
import { counting } from './limits.ts';
import { queryMany } from './flow-query-many.ts';
import { save, type Verb } from './order-of-execution/index.ts';
import { runQuery } from './soql.ts';

/** A DML statement of the verb through the order of execution's one save entry, as any caller makes it. */
const dml = (verb: Verb) => (ctx: NativeContext, rows: ApexObject[]): void => void save(ctx, { verb, rows, allOrNone: true });

const countedQuery = counting(runQuery);

export const flowServices: FlowServices = {
  insert: dml('insert'),
  update: dml('update'),
  delete: dml('delete'),
  query: (ctx, q) => (countedQuery(ctx, q) as { v: { native: { items: { v: ApexObject }[] } } }).v.native.items.map((item) => item.v),
  queryMany,
  evaluateFormula: evaluateFlowFormula,
  flowClock,
  userRoleField,
};
