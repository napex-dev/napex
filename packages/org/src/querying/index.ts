// Querying: SOQL, SOSL, and the rows the org computes for them.

export type { Querier } from './querier.ts';
export { inaccessibleFields } from './soql/inaccessible-fields.ts';
export { bindNames } from './soql/bind-names.ts';
export { countedQuery, query } from './soql/query.ts';
export { heldPage, heldRows, holdRows, type HeldPage, type HeldQuery } from './soql/held-rows.ts';
export { queryBatches, type Batches, type LoopedQuery } from './soql/query-loop.ts';
export { queryMany } from './soql/query-many.ts';
export { checkSearchText, find } from './sosl/find.ts';
export { meant, record, records, type Row } from './views/custom-metadata-rows.ts';
