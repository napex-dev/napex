// Order of execution, records a plan creates: a platform-created record is saved through the save entry with a plan of its own, one level deeper than the save that makes it (docs/explanation/design/saves.md).

import type { SaveHost } from '../save-host.ts';
import { NotImplementedError, type Value } from '@napex/apex-model';
import { countDml } from '../../records/index.ts';
import type { SaveAttempts } from './attempt-work.ts';
import { createdPlanFor } from './choose-plan.ts';
import { severalAdded, underFirstFields } from './fire.ts';
import { nested } from './once-per-call.ts';
import { record } from './rows.ts';
import type { CreatedFields, RowResult } from './types.ts';

export function saveCreated(
  host: SaveHost,
  now: Value,
  run: SaveAttempts,
  by: string,
  object: string,
  kind: 'insert' | 'update',
  records: readonly CreatedFields[],
): RowResult[] {
  const { plan, dml } = createdPlanFor(host, by, object, kind);
  const describe = host.sobject(object);
  if (!describe) throw new NotImplementedError(`${object}, created by ${by}, is not in the schema`, host.loc, 'project-data');
  const rows = records.map((fields) => record(describe, fields));
  const results: RowResult[] = rows.map(() => ({ id: null, errors: [] }));
  if (dml) countDml(host.run, rows.length, host.loc);
  nested(host, () => run(host, { verb: kind, allOrNone: false, now }, { kind, rows, indices: rows.map((_, i) => i), results }, { plan }));
  return results.map((result) => {
    if (!severalAdded(result.errors)) return result;
    if (by !== 'ContentVersion' || object !== 'ContentDocumentLink') throw new NotImplementedError(`a ${object} created by ${by} whose triggers add several errors to it`, host.loc);
    return { ...result, errors: underFirstFields(result.errors) };
  });
}
