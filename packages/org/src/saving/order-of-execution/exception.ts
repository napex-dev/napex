// Order of execution: the DmlException of an all-or-none save, with its message, rows, status codes and fields.

import { ApexException, NotImplementedError, putRecordError, type ApexObject, type SourceLoc } from '@napex/apex-model';
import { sobject } from './rows.ts';
import type { DmlRow, Verb } from './types.ts';

const VERB: Partial<Record<Verb, string>> = { insert: 'Insert', update: 'Update', upsert: 'Upsert', delete: 'Delete', undelete: 'Undelete', merge: 'Merge' };

export function dmlException(loc: SourceLoc, verb: Verb, errors: DmlRow[], rows: ApexObject[]): ApexException {
  const failed = errors.filter((e, i) => errors[i - 1]?.index !== e.index);
  const first = failed[0]!;
  const recordedUpsert = first.code.startsWith('INSUFFICIENT_ACCESS') || first.code === 'MISSING_ARGUMENT' || first.code === 'FIELD_CUSTOM_VALIDATION_EXCEPTION';
  if (verb === 'upsert' && first.id && !recordedUpsert) throw new NotImplementedError('the message of a failed upsert of a record with an Id', loc);
  const err = new ApexException(
    'System.DmlException',
    `${VERB[verb]} failed. First exception on row ${first.index}${first.id ? ` with id ${first.id}` : ''}; first error: ${first.code}, ${first.message}: [${first.fields.join(', ')}]`,
  );
  err.data = failed;
  if (first.chain) err.triggerChain = first.chain;
  for (const e of errors) if (e.fields.length) putRecordError(sobject(rows[e.index]!), e.fields[0]!, e.message);
  return err;
}
