// Order of execution: the DmlException of an all-or-none save, with its message, rows, status codes and fields.

import { ApexException, NotImplementedError, putRecordError, type ApexObject, type NativeContext } from '@napex/plugin-api';
import { sobject } from './rows.ts';
import type { DmlRow, Verb } from './types.ts';

const VERB: Partial<Record<Verb, string>> = { insert: 'Insert', update: 'Update', upsert: 'Upsert', delete: 'Delete', undelete: 'Undelete', merge: 'Merge' };

/** The DmlException of an all-or-none operation, for its failed rows in order (cases dml/004, triggers/006). */
export function dmlException(ctx: NativeContext, verb: Verb, failed: DmlRow[], rows: ApexObject[]): ApexException {
  const first = failed[0]!;
  // An upsert of a record with an Id names it like the other verbs do. Recorded: a refusal for sharing (case tests/Tst_Sharing)
  // and a row without a key (case dml/308); other failures are not.
  const recordedUpsert = first.code.startsWith('INSUFFICIENT_ACCESS') || first.code === 'MISSING_ARGUMENT';
  if (verb === 'upsert' && first.id && !recordedUpsert) throw new NotImplementedError('the message of a failed upsert of a record with an Id', ctx.loc);
  const err = new ApexException(
    'System.DmlException',
    `${VERB[verb]} failed. First exception on row ${first.index}${first.id ? ` with id ${first.id}` : ''}; first error: ${first.code}, ${first.message}: [${first.fields.join(', ')}]`,
  );
  err.data = failed;
  // A save the trigger depth ended, or the refusal that wrapped it, tells the trigger frames above how to pass it on (case triggers/023).
  if (first.chain) err.triggerChain = first.chain;
  // The failed records keep a field's error (cases sobjects/060, 068).
  for (const f of failed) if (f.fields.length) putRecordError(sobject(rows[f.index]!), f.fields[0]!, f.message);
  return err;
}
