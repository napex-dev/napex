// What jobs need from whatever runs them: the org run, and the port that runs Apex (docs/explanation/design/tests.md).

import type { ApexException, AsyncKind, SourceLoc, Value } from '@napex/apex-model';
import type { OrgRun } from '../records/index.ts';
import type { TriggerPort } from '../saving/index.ts';

export interface JobHost {
  readonly run: OrgRun;
  readonly loc: SourceLoc;
  readonly triggers: TriggerPort;
  call(target: Value, method: string, args: Value[]): Value;
  copy(value: Value): Value;
  instanceOf(value: Value, type: string): boolean;
  newObject(type: string, held: object): Value;
  emptyListLike(list: Value): Value;
  stackTrace(error: ApexException): string;
  onOwnStack(loc: SourceLoc, work: (at: JobHost) => void): void;
}

export interface Job {
  readonly kind: AsyncKind;
  readonly seq: number;
  readonly loc: SourceLoc;
  readonly name: string;
  run(at: JobHost): void;
  failed?(at: JobHost, error: string | undefined): void;
}
