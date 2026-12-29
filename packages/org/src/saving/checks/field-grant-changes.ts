// A changed or deleted FieldPermissions row, noted for the contexts running: the org keeps the permissions each began with (case tests/Tst_OwnFieldRevoke).

import type { SObjectState } from '@napex/apex-model';
import { noteGrantChange, stringField as text, type OrgRun, type StoredRecord } from '../../records/index.ts';

export function noteFieldGrantChange(run: OrgRun, held: StoredRecord, next: SObjectState | undefined): void {
  const same = (name: string) => next?.fields.get(name)?.value?.v === held.fields.get(name)?.value?.v;
  if (next && same('permissionsread') && same('permissionsedit')) return;
  noteGrantChange(run, `${text(held.fields, 'ParentId')} ${text(held.fields, 'Field')}`);
}
