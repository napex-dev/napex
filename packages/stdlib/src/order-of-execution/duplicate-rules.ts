// Order of execution, phase duplicate rules: the duplicate rules and the unique fields of each row that passed custom validation, one row after the next so a row sees the ones before it.

import { NotImplementedError } from '@napex/plugin-api';
import type { StoredFields } from './stored-row.ts';
import { uniqueErrors } from '../unique-fields.ts';
import { duplicateRuleErrors, type PendingRow } from '../save-checks.ts';
import { checkOf, failRow } from './custom-validation.ts';
import { nextId, sobject } from './rows.ts';
import type { AttemptRow, Phase } from './types.ts';

/**
 * A row sees the rows this attempt stores before it, though the write stores them after the checks (case dml/139): the
 * rows that passed ahead of it are pending, as they will be stored. The rows still to come are `later`: a unique value
 * one of them gives up is free (case dml/147). A refused row whose value an earlier row took is not recorded: a Gap.
 */
export const duplicateRules: Phase = (at) => {
  const { ctx, store, describe: d } = at;
  const entering = at.checked ?? [];
  const later = new Map(entering.flatMap((r): [string, StoredFields][] => (r.kind === 'update' ? [[r.id!,sobject(r.incoming!).fields]] : [])));
  const gaveUp = new Set<string>();
  const pending: PendingRow[] = [];
  const reserve = (row: AttemptRow) => () => (row.reserved ??= nextId(ctx, store, d));
  for (const row of entering) {
    const id = row.id;
    later.delete(id ?? '');
    let failed = at.errors.get(row.index) ?? [];
    if (!failed.length && row.incoming) {
      // An undelete meets only the unique fields: a value another record took meanwhile (case dml/147).
      failed = row.kind === 'undelete' ? uniqueErrors({ ...checkOf(at, row), set: new Set(), pending }) : duplicateRuleErrors({ ...checkOf(at, row), later, gaveUp, pending });
      if (failed.length) failRow(at, row, failed);
    }
    if (failed.length) {
      // The value it was to give up is taken already and it keeps it: what the org then does is not recorded.
      if (!at.allOrNone && gaveUp.has(id ?? '')) throw new NotImplementedError('a refused row whose unique value an earlier row of the call took', ctx.loc);
      continue;
    }
    if (row.kind === 'delete') continue;
    pending.push({ id: row.kind === 'undelete' ? () => id! : reserve(row), fields: sobject(row.incoming!).fields, replaces: row.kind === 'update' ? id! : undefined });
    if (row.kind === 'update') at.sameCall.add(id!);
  }
};
