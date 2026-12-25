// Querying: SOQL, SOSL, and the rows the org computes for them.

export type { Querier } from './querier.ts';
export { bindNames } from './soql/bind-names.ts';
export { countedQuery, query } from './soql/query.ts';
export { queryMany } from './soql/query-many.ts';
export { find } from './sosl/find.ts';
export { meant, record, records, type Row } from './views/custom-metadata-rows.ts';
