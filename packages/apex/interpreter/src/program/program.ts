// The loaded program: what every run of the same Apex shares, and none of it writes (docs/explanation/design/language.md).

import type * as A from '@napex/apex-parser';
import type { Choices, StaticTypes, UserClass } from '@napex/apex-type-checker';
import type { FeatureParameter, FlowRunnerPort, JobRunnerPort, OrgSchema } from '@napex/apex-model';
import { NativeRegistry } from './registry.ts';
import { World } from './world.ts';
import type { Later } from './later.ts';

export type LoadedTrigger = A.TriggerDecl & { readonly apiVersion?: number | null };

export type Natives = Readonly<Pick<NativeRegistry, 'findClass' | 'lineage' | 'typeNames' | 'hidesObject' | 'isNamespace' | 'namespaceRequired' | 'queryEngine' | 'queryLoop' | 'searchEngine' | 'statementHooks' | 'emailRenderer' | 'heapLimit'>>;

export interface ProgramParts {
  readonly natives: Natives;
  readonly classes: ReadonlyMap<string, UserClass>;
  readonly world: World;
  readonly types?: Pick<StaticTypes, 'get'>;
  readonly choices?: Pick<Choices, 'get'>;
  readonly triggers?: readonly LoadedTrigger[];
  readonly schema?: OrgSchema;
  readonly labels?: ReadonlyMap<string, string>;
  readonly translatedLabels?: ReadonlySet<string>;
  readonly namespace?: string;
  readonly featureParameters?: ReadonlyMap<string, FeatureParameter>;
  readonly pages?: ReadonlySet<string>;
  readonly flowRunner?: FlowRunnerPort;
  readonly jobs?: JobRunnerPort;
  readonly later?: Later;
}

export class Program {
  readonly natives: Natives;
  readonly classes: ReadonlyMap<string, UserClass>;
  readonly world: World;
  readonly types: Pick<StaticTypes, 'get'>;
  readonly choices: Pick<Choices, 'get'>;
  readonly triggers: readonly LoadedTrigger[];
  readonly schema: OrgSchema | undefined;
  readonly labels: ReadonlyMap<string, string> | undefined;
  readonly translatedLabels: ReadonlySet<string> | undefined;
  readonly namespace: string | undefined;
  readonly featureParameters: ReadonlyMap<string, FeatureParameter> | undefined;
  readonly pages: ReadonlySet<string> | undefined;
  readonly flowRunner: FlowRunnerPort | undefined;
  readonly jobs: JobRunnerPort | undefined;
  readonly later: Later | undefined;
  private readonly parts: ProgramParts;

  constructor(parts: ProgramParts) {
    this.parts = parts;
    this.natives = parts.natives;
    this.classes = parts.classes;
    this.world = parts.world;
    this.types = parts.types ?? new WeakMap();
    this.choices = parts.choices ?? new WeakMap();
    this.triggers = parts.triggers ?? [];
    this.schema = parts.schema;
    this.labels = parts.labels;
    this.translatedLabels = parts.translatedLabels;
    this.namespace = parts.namespace;
    this.featureParameters = parts.featureParameters;
    this.pages = parts.pages;
    this.flowRunner = parts.flowRunner;
    this.jobs = parts.jobs;
    this.later = parts.later;
  }

  withClasses(scriptClasses: ReadonlyMap<string, UserClass>): Program {
    const world = this.world.withScript(scriptClasses);
    return world === this.world ? this : new Program({ ...this.parts, world });
  }
}
