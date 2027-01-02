// Order of execution, phase custom validation: the errors a trigger added to a row, then the validation rules, the required fields and the save path's own checks, on the record the before triggers left.

import { NotImplementedError, isPlatformEvent } from '@napex/apex-model';
import { noteEntries } from '../../records/index.ts';
import { checkedOrg } from '../checks/checked-org.ts';
import { fieldErrors, truncateText } from '../checks/field-checks.ts';
import { canonicalMultiPicklists } from '../order-of-execution/picklist-values.ts';
import { lookupFilterRefusals } from '../checks/lookup-filter.ts';
import { customValidationErrors } from '../checks/save-checks.ts';
import type { SaveCheck } from '../checks/checked.ts';
import { restrictedDeleteRefusal } from '../order-of-execution/delete-relations.ts';
import { addedErrors } from '../order-of-execution/fire.ts';
import { failRow } from '../order-of-execution/refusal.ts';
import { ownFields, sobject } from '../order-of-execution/rows.ts';
import { liveRows, type Attempt, type AttemptRow, type Phase } from '../order-of-execution/types.ts';

export function checkOf(at: Attempt, row: AttemptRow): SaveCheck {
  const incoming = sobject(row.incoming!);
  const insert = row.kind === 'insert';
  return { org: checkedOrg(at.host, at.store), describe: incoming.describe, insert, set: ownFields(row.record), fields: incoming.fields, prior: row.prior, id: insert ? null : row.id, sameCall: at.sameCall, options: at.options };
}

export const customValidation: Phase = (at) => {
  at.checked = liveRows(at);
  for (const row of at.checked) {
    if (row.kind === 'undelete') continue;
    const added = addedErrors(row.incoming ?? row.outgoing, row.kind);
    if (added) {
      if (isPlatformEvent(at.describe) && added.length > 1) throw new NotImplementedError('publishing a platform event that holds several errors', at.host.loc);
      failRow(at, row, added);
      continue;
    }
    if (!row.incoming) continue;
    const check = checkOf(at, row);
    const incoming = sobject(row.incoming);
    canonicalMultiPicklists(at.describe, row.incoming);
    noteEntries(at.host.run, at.describe, incoming.fields, 'tried');
    if (at.options?.allowFieldTruncation || sobject(row.record).allowFieldTruncation) truncateText(incoming);
    const failed = customValidationErrors(check, () => fieldErrors(check.org, incoming, at.entry === 'testData' ? sobject(row.record) : undefined, row.prior));
    const errors = failed.length ? failed : lookupFilterRefusals(check.org, incoming);
    if (errors.length) failRow(at, row, errors);
    else noteEntries(at.host.run, at.describe, incoming.fields, 'saved');
  }
};

export const deleteRestrictions: Phase = (at) => {
  for (const row of liveRows(at)) {
    const held = row.kind === 'delete' ? restrictedDeleteRefusal(at.host, at.store, row.id!) : null;
    if (!held) continue;
    failRow(at, row, [held]);
    at.abandoned = true;
  }
};
