// The jobs' port as a running Apex program fills it: its calls, values and stacks.

import { programOf } from '@napex/apex-model/host';
import type { ApexException, NativeContext, SourceLoc, Value } from '@napex/apex-model';
import type { JobHost } from '@napex/org/jobs';
import { type OrgRun } from '@napex/org/records';
import { orgRun } from './apex-org-run.ts';
import type { TriggerPort } from '@napex/org/saving';
import { saveHost } from './apex-save-host.ts';

class ApexJobHost implements JobHost {
  private readonly ctx: NativeContext;
  readonly run: OrgRun;

  constructor(ctx: NativeContext) {
    this.ctx = ctx;
    this.run = orgRun(ctx);
  }
  get loc(): SourceLoc {
    return this.ctx.loc;
  }
  get triggers(): TriggerPort {
    return saveHost(this.ctx).triggers;
  }
  call(target: Value, method: string, args: Value[]): Value {
    return this.ctx.call(target, method, args);
  }
  copy(value: Value): Value {
    return programOf(this.ctx).copy(value);
  }
  instanceOf(value: Value, type: string): boolean {
    return this.ctx.instanceOf(value, type);
  }
  newObject(type: string, held: object): Value {
    return this.ctx.newObject({ name: type, args: [] }, held);
  }
  emptyListLike(list: Value): Value {
    return this.ctx.construct((list as { v: { type: Parameters<NativeContext['construct']>[0] } }).v.type, []);
  }
  stackTrace(error: ApexException): string {
    return programOf(this.ctx).stackTraceOf(error);
  }
  onOwnStack(loc: SourceLoc, work: (at: JobHost) => void): void {
    programOf(this.ctx).onOwnStack(loc, (there) => work(new ApexJobHost(there)));
  }
}

export const jobHost = (ctx: NativeContext): JobHost => new ApexJobHost(ctx);
