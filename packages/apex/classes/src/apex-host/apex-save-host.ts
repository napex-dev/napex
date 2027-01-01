// The save's ports as a running Apex program fills them: its triggers, the Flow runner it was given, and its schema and values.

import { programOf } from '@napex/apex-model/host';
import {
  type Census,
  type NativeContext,
  type OrgSettings,
  type SObjectDescribe,
  type SourceLoc,
  type Value,
} from '@napex/apex-model';
import type { FormulaHost } from '@napex/org/formulas';
import { type OrgRun } from '@napex/org/records';
import { formulaHostOf, orgRun } from './apex-org-run.ts';
import { type DeliveryHost, type FlowPort, type SaveHost, type TriggerPort } from '@napex/org/saving';

class ApexSaveHost implements SaveHost, DeliveryHost {
  private readonly ctx: NativeContext;
  readonly run: OrgRun;
  readonly triggers: TriggerPort;
  private formulaHost: FormulaHost | undefined;

  constructor(ctx: NativeContext) {
    this.ctx = ctx;
    this.run = orgRun(ctx);
    this.triggers = { on: (object, event) => programOf(ctx).triggersOn(object, event) };
  }
  get loc(): SourceLoc {
    return this.ctx.loc;
  }
  get census(): Census | undefined {
    return programOf(this.ctx).census;
  }
  get caller(): NativeContext {
    return this.ctx;
  }
  get formulas(): FormulaHost {
    return (this.formulaHost ??= formulaHostOf(this.ctx));
  }
  get flows(): FlowPort | undefined {
    const { ctx } = this;
    const runner = programOf(ctx).flowRunner();
    return runner && { run: (run) => runner.runRecordFlows(ctx, run), runOnEvents: (run) => runner.runEventFlow(ctx, run), unbuiltActs: (start) => runner.unbuiltFlowActs(ctx, start) };
  }
  get trace(): ((line: string) => void) | undefined {
    const { ctx } = this;
    return programOf(ctx).tracing ? (line) => ctx.debug('TRACE', line) : undefined;
  }
  sobject(name: string): SObjectDescribe | undefined {
    return this.ctx.sobject(name);
  }
  orgSettings(): OrgSettings {
    return this.ctx.orgSettings();
  }
  orgHolds(id: string): boolean {
    return programOf(this.ctx).orgHolds(id);
  }
  runningTest(): boolean {
    return this.ctx.runningTest();
  }
  hidesFields(): boolean {
    return programOf(this.ctx).hidesFields();
  }
  leavesOut(...asked: Parameters<SaveHost['leavesOut']>): boolean {
    return programOf(this.ctx).leavesOut(...asked);
  }
  freshStatics(): void {
    programOf(this.ctx).freshStatics();
  }
  warn(message: string): void {
    this.ctx.warn(message);
  }
  textOf(value: Value): string {
    return this.ctx.toString(value);
  }
  equals(a: Value, b: Value): boolean {
    return this.ctx.equals(a, b);
  }
}

export const saveHost = (ctx: NativeContext): SaveHost & DeliveryHost => new ApexSaveHost(ctx);
