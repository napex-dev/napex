// One run of the save attempts: the rows it saves and what it takes over from the save that started it.

import type { SaveHost } from '../save-host.ts';
import type { ApexObject } from '@napex/apex-model';
import type { Mark, StoredFields, UndoPoint } from '../../records/index.ts';
import type { SavePlan } from './save-plan.ts';
import type { TriggerOp, RowResult, SaveCall } from './types.ts';

export interface AttemptWork {
  kind: TriggerOp;
  rows: ApexObject[];
  indices: number[];
  results: RowResult[];
}

export interface AttemptLink {
  call?: UndoPoint;
  parentBaseline?: Mark;
  matched?: Map<number, string>;
  plan?: SavePlan;
  priorFields?: ReadonlyMap<string, StoredFields>;
  once?: true;
}

export type SaveAttempts = (host: SaveHost, call: SaveCall, work: AttemptWork, link?: AttemptLink) => void;
