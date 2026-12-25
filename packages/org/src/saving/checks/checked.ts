// What the save checks are given: the row they check, its schema, and what they read beside the two.

import type { FieldDescribe, SObjectDescribe, SourceLoc, Value, ValidationRule } from '@napex/apex-model';
import type { RecordStore, StoredFields, StoredRecord, UniqueField } from '../../records/index.ts';
import type { SaveOptions } from '../order-of-execution/types.ts';

export interface CheckedOrg {
  readonly loc: SourceLoc;
  readonly records: Pick<RecordStore, 'get' | 'rowsOf' | 'holdersOf' | 'filledOnCreate'>;
  sobject(name: string): SObjectDescribe | undefined;
  orgHolds(id: string): boolean;
  userId(): string;
  hidesFields(): boolean;
  runningTest(): boolean;
  textOf(value: Value): string;
  read(describe: SObjectDescribe, fields: StoredFields, field: FieldDescribe): Value;
  validationFailures(check: SaveCheck): (rule: ValidationRule) => boolean;
}

export interface SaveCheck {
  org: CheckedOrg;
  describe: SObjectDescribe;
  insert: boolean;
  set: ReadonlySet<string>;
  fields: StoredFields;
  prior?: StoredRecord;
  id: string | null;
  sameCall: ReadonlySet<string>;
  later?: ReadonlyMap<string, StoredFields>;
  pending?: PendingRows;
  gaveUp?: Set<string>;
  options?: SaveOptions;
}

export interface PendingRow {
  id: () => string;
  fields: StoredFields;
  replaces?: string;
}

export class PendingRows {
  private readonly replaced = new Map<string, StoredFields>();
  private readonly held = new Map<string, PendingRow[]>();

  add(row: PendingRow, unique: readonly UniqueField[]): void {
    if (row.replaces) this.replaced.set(row.replaces, row.fields);
    for (const f of unique) {
      const key = f.keyOf(row.fields);
      if (key === null) continue;
      const entry = `${f.name}\0${key}`;
      const rows = this.held.get(entry);
      if (rows) rows.push(row);
      else this.held.set(entry, [row]);
    }
  }

  replacement(id: string): StoredFields | undefined {
    return this.replaced.get(id);
  }

  holding(field: UniqueField, key: string): readonly PendingRow[] {
    return this.held.get(`${field.name}\0${key}`) ?? [];
  }
}
