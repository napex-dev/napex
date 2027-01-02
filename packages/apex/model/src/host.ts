// What only the host's own classes ask the running program: the org's connection (apex-host) and the classes that start the org's engines. Other native classes need none of it.

import type { ApexException, Leavable, SourceLoc } from './errors.ts';
import type { ApexType, Value } from './values.ts';
import type { CachePartition, StandardLabels } from './sobject-schema.ts';
import type { FlowRunnerPort, FeatureParameter, NativeContext, RenderedEmail, RunnableTrigger, SeedRecord, TriggerEvent } from './contract.ts';
import type { InvocableAction } from './flows.ts';
import type { Census } from './census.ts';

export interface ProgramPort {
  classIsGlobal(type: ApexType): boolean | undefined;
  construction(type: ApexType): 'plain' | 'runsCode' | 'impossible';
  featureParameters(): ReadonlyMap<string, FeatureParameter>;
  hidesFields(): boolean;
  flowRunner(): FlowRunnerPort | undefined;
  invocable(className: string): InvocableAction | undefined;
  renderEmailTemplate(templateId: string | null, whoId: string | null, whatId: string | null): RenderedEmail;
  readonly census: Census | undefined;
  readonly tracing: boolean;
  customLabel(name: string): string | undefined;
  labelTranslated(key: string): boolean;
  projectNamespace(): string | undefined;
  customMetadata(type: string): readonly Readonly<Record<string, string | number | boolean | null>>[];
  cachePartitions(): readonly CachePartition[];
  standardLabels(language: string): StandardLabels | undefined;
  orgData(): readonly SeedRecord[];
  orgHolds(id: string): boolean;
  idCounters(): Map<string, number> | undefined;
  triggersOn(sobject: string, event?: TriggerEvent): RunnableTrigger[];
  copy(v: Value, cached?: boolean): Value;
  adopt(v: Value, types?: Set<string>): Value;
  stackTraceOf(err: ApexException): string;
  freshStatics(): void;
  checkStop(): void;
  leavesOut(what: Leavable, starts: () => boolean): boolean;
  onOwnStack(loc: SourceLoc, run: (ctx: NativeContext) => void): void;
}

export type HostContext = NativeContext & { readonly program: ProgramPort };

export const programOf = (ctx: NativeContext): ProgramPort => (ctx as HostContext).program;
