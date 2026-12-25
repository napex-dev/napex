// A trigger event under way: what its context variables hold, the trigger that is running and the Ids of its records.

import type { Value } from '@napex/apex-model';

export type TriggerOp = 'insert' | 'update' | 'delete' | 'undelete';

export interface TriggerContext {
  object: string;
  op: TriggerOp;
  before: boolean;
  trigger: string;
  ids: ReadonlySet<string>;
  newList: Value;
  oldList: Value;
  newMap: Value;
  oldMap: Value;
  size: number;
}
