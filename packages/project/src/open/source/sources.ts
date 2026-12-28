// A project's source: the Project types, and loading the classes, triggers, labels and flows of the source folders (parsing a class waits for its first use).

import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { ApexSyntaxError, parseTrigger, parseTypeDecl, type ClassDecl, type TriggerDecl, type Unsupported } from '@napex/apex-parser';
import { diskTree, flowDefinitionsUnder, unmanagedTokens, type FlowDefinition, type SourceFile, type SourceFolder } from '@napex/schema';
import { readLabels, readTranslatedLabels } from './labels.ts';
import { readFeatureParameters } from './feature-parameters.ts';
import type { FeatureParameter } from '@napex/apex-model';
import type { DataWeaveScript, VisualforceComponent } from '@napex/apex-classes';
import { readComponents, readPages } from './pages.ts';

export function apiVersionOf(file: SourceFile): number | null {
  const version = /<apiVersion>\s*([\d.]+)\s*<\/apiVersion>/.exec(file.sibling(`${file.fileName}-meta.xml`)?.text() ?? '')?.[1];
  return version === undefined ? null : Number(version);
}

export interface ProjectConfig {
  sources: { path: string; namespace?: string }[];
  packages?: ManagedPackage[];
}

export interface ManagedPackage {
  namespace: string;
  signatures: string;
  fake?: string;
}

export interface SourceClass {
  kind: 'class';
  name: string;
  namespace: string | null;
  file: string;
  source: string;
  apiVersion: number | null;
  decl: ClassDecl | Unsupported | null;
  parseError: ApexSyntaxError | null;
}

export interface SourceTrigger {
  kind: 'trigger';
  name: string;
  namespace: string | null;
  file: string;
  source: string;
  apiVersion: number | null;
  decl: TriggerDecl | null;
  parseError: ApexSyntaxError | null;
}

export type SourceUnit = SourceClass | SourceTrigger;

export interface Project {
  config: ProjectConfig;
  sources: SourceFolder[];
  classes: Map<string, SourceClass>;
  triggers: SourceTrigger[];
  labels: ReadonlyMap<string, string>;
  translatedLabels: ReadonlySet<string>;
  featureParameters: ReadonlyMap<string, FeatureParameter>;
  pages: ReadonlySet<string>;
  components: readonly VisualforceComponent[];
  flows: ReadonlyMap<string, FlowDefinition>;
  dataWeaveScripts: readonly DataWeaveScript[];
  base: string;
}

export interface ProjectUser {
  locale?: string;
  timeZone?: string;
  currency?: string;
}

export const expand = (p: string, base: string) => resolve(base, p.startsWith('~/') ? join(homedir(), p.slice(2)) : p);

function sourceFolder({ path, namespace }: { path: string; namespace?: string }, base: string): SourceFolder {
  const tree = diskTree(expand(path, base));
  if (!tree.exists) throw new Error(`no such folder: ${tree.root}`);
  return { tree, namespace };
}

export function loadSources(config: ProjectConfig, base: string): Project {
  const classes = new Map<string, SourceClass>();
  const sourceVersion = sourceApiVersionOf(base);
  const triggers = new Map<string, SourceTrigger>();
  const sources = config.sources.map((s) => sourceFolder(s, base));
  const fakes = (config.packages ?? []).flatMap((p) => (p.fake ? [sourceFolder({ path: p.fake, namespace: p.namespace }, base)] : []));
  for (const { tree, namespace } of [...sources, ...fakes]) {
    for (const file of tree.files('class')) {
      const cls = lazyClass(file.name, namespace ?? null, file.path, unmanagedTokens(file.text()), apiVersionOf(file) ?? sourceVersion);
      const held = classes.get(file.name.toLowerCase());
      if (!namespace || !held || held.namespace === namespace) classes.set(file.name.toLowerCase(), cls);
      if (namespace) classes.set(`${namespace}.${file.name}`.toLowerCase(), cls);
    }
    for (const file of tree.files('trigger')) triggers.set(`${namespace ?? ''}.${file.name}`.toLowerCase(), readTrigger(file.name, file.path, unmanagedTokens(file.text()), namespace ?? null, apiVersionOf(file) ?? sourceVersion));
  }
  const labels = readLabels([...sources, ...fakes]);
  const translatedLabels = readTranslatedLabels([...sources, ...fakes]);
  const flows = new Map<string, FlowDefinition>();
  for (const { tree, namespace } of sources) {
    for (const [name, flow] of flowDefinitionsUnder(tree, namespace)) flows.set(name, flow);
  }
  const pages = readPages(sources.map((s) => s.tree));
  const components = readComponents(sources.map((s) => s.tree));
  const featureParameters = readFeatureParameters(sources);
  const dataWeaveScripts = sources.flatMap(({ tree, namespace }) => tree.files('dataWeave').map((file) => ({ name: file.name, ...(namespace && { namespace }) })));
  return { config, sources, classes, triggers: [...triggers.values()], labels, translatedLabels, featureParameters, pages, components, flows, dataWeaveScripts, base };
}

function sourceApiVersionOf(base: string): number | null {
  try {
    const version = (JSON.parse(readFileSync(join(base, 'sfdx-project.json'), 'utf8')) as { sourceApiVersion?: string }).sourceApiVersion;
    return version === undefined || Number.isNaN(Number(version)) ? null : Number(version);
  } catch {
    return null;
  }
}

function lazyClass(name: string, namespace: string | null, file: string, source: string, apiVersion: number | null): SourceClass {
  let parsed: Pick<SourceClass, 'decl' | 'parseError'> | undefined;
  const parse = () => {
    if (!parsed) {
      try {
        parsed = { decl: parseTypeDecl(source, file), parseError: null };
      } catch (err) {
        if (!(err instanceof ApexSyntaxError)) throw err;
        parsed = { decl: null, parseError: err };
      }
    }
    return parsed;
  };
  return {
    kind: 'class',
    name,
    namespace,
    file,
    source,
    apiVersion,
    get decl() {
      return parse().decl;
    },
    get parseError() {
      return parse().parseError;
    },
  };
}

function readTrigger(name: string, file: string, source: string, namespace: string | null, apiVersion: number | null): SourceTrigger {
  const unit = { kind: 'trigger' as const, name, namespace, file, source, apiVersion };
  try {
    return { ...unit, decl: parseTrigger(source, file), parseError: null };
  } catch (err) {
    if (!(err instanceof ApexSyntaxError)) throw err;
    return { ...unit, decl: null, parseError: err };
  }
}
