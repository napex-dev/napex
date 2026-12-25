// Order of execution: the rows a record-triggered flow failed. A flow's fault with no fault path fails the row's save as any refusal does (case dml/180, 181), and so does a Custom Error (cases dml/363, 364, 366, 368-371).

import type { RecordFlowFailure } from '@napex/apex-model';
import type { Attempt, AttemptRow } from '../order-of-execution/types.ts';

export function failRows(at: Attempt, rows: readonly AttemptRow[], failures: readonly RecordFlowFailure[]): void {
  for (const { row, errors } of failures) at.errors.set(rows[row]!.index, errors);
}
