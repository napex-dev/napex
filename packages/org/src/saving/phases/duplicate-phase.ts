// Order of execution, phase duplicate rules: the duplicate rules and the unique fields of each row that passed custom validation, one row after the next so a row sees the ones before it.

import { NotImplementedError } from '@napex/apex-model';
import type { StoredFields } from '../../records/index.ts';
import { uniqueErrors } from '../checks/unique-fields.ts';
import { PendingRows } from '../checks/checked.ts';
import { uniqueFieldsOf } from '../../records/index.ts';
import { duplicateRuleErrors } from '../checks/save-checks.ts';
import { checkOf } from './custom-validation.ts';
import { failRow } from '../order-of-execution/refusal.ts';
import { nextId, sobject } from '../order-of-execution/rows.ts';
import type { AttemptRow, Phase } from '../order-of-execution/types.ts';

export const duplicateRules: Phase = (at) => {
  const { host, store, describe: d } = at;
  const entering = at.checked ?? [];
  const later = new Map(entering.flatMap((r): [string, StoredFields][] => (r.kind === 'update' ? [[r.id!,sobject(r.incoming!).fields]] : [])));
  const gaveUp = new Set<string>();
  const pending = new PendingRows();
  const reserve = (row: AttemptRow) => () => (row.reserved ??= nextId(host, store, d));
  for (const row of entering) {
    const id = row.id;
    later.delete(id ?? '');
    let failed = at.errors.get(row.index) ?? [];
    if (!failed.length && row.incoming) {
      failed = row.kind === 'undelete' ? uniqueErrors({ ...checkOf(at, row), set: new Set(), pending }) : duplicateRuleErrors({ ...checkOf(at, row), later, gaveUp, pending });
      if (failed.length) failRow(at, row, failed);
    }
    if (failed.length) {
      if (!at.allOrNone && gaveUp.has(id ?? '')) throw new NotImplementedError('a refused row whose unique value an earlier row of the call took', host.loc);
      continue;
    }
    if (row.kind === 'delete') continue;
    pending.add({ id: row.kind === 'undelete' ? () => id! : reserve(row), fields: sobject(row.incoming!).fields, replaces: row.kind === 'update' ? id! : undefined }, uniqueFieldsOf(d));
    if (row.kind === 'update') at.sameCall.add(id!);
  }
};
