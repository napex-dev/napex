// A project's source: the Project types, and loading the classes, triggers, labels and flows of the source folders (parsing a class waits for its first use).

import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { ApexSyntaxError, parseTrigger, parseTypeDecl, type ClassDecl, type TriggerDecl, type Unsupported } from '@napex/parser';
import { diskTree, flowDefinitionsUnder, unmanagedTokens, type FlowDefinition, type SourceFolder } from '@napex/mirror';
import { readLabels } from './labels.ts';
import { readFeatureParameters } from './feature-parameters.ts';
import type { FeatureParameter } from '@napex/plugin-api';
import type { VisualforceComponent } from '@napex/stdlib';
import { readComponents, readPages } from './pages.ts';
import { apiVersionOf } from './setup-metadata-views.ts';

/** What a project is made of: the source folders and the packages stubbed for it. `openProject` builds it from sfdx-project.json and the flags. */
export interface ProjectConfig {
  sources: { path: string; namespace?: string }[];
  /** Managed packages: their source is hidden, so they run as stubs and fakes (docs/explanation/design/project.md). */
  packages?: ManagedPackage[];
}

export interface ManagedPackage {
  namespace: string;
  /** The package's signatures file, from `napex package add --output`. */
  signatures: string;
  /** Optional folder of Apex classes under the namespace that override the stub's members. */
  fake?: string;
}

export interface SourceClass {
  kind: 'class';
  name: string;
  namespace: string | null;
  file: string;
  source: string;
  /** The `apiVersion` of the class's `-meta.xml`, else the project's `sourceApiVersion`; null when neither names one. */
  apiVersion: number | null;
  decl: ClassDecl | Unsupported | null;
  parseError: string | null;
}

/** A .trigger file of the project's sources (docs/explanation/design/saves.md). */
export interface SourceTrigger {
  kind: 'trigger';
  name: string;
  namespace: string | null;
  file: string;
  source: string;
  /** As `SourceClass.apiVersion`. */
  apiVersion: number | null;
  decl: TriggerDecl | null;
  parseError: string | null;
}

/** A class or a trigger. */
export type SourceUnit = SourceClass | SourceTrigger;

export interface Project {
  config: ProjectConfig;
  /** The source folders of the config, each walked once: what every reader of the project's source reads. */
  sources: SourceFolder[];
  /** Lowercase class name → class. Namespaced classes are also under "ns.name". */
  classes: Map<string, SourceClass>;
  /** Every trigger, in file order. */
  triggers: SourceTrigger[];
  /** The custom labels of the source folders, by lowercase name. */
  labels: ReadonlyMap<string, string>;
  /** The feature parameters of the source folders, by lowercase name. */
  featureParameters: ReadonlyMap<string, FeatureParameter>;
  /** The Visualforce pages of the source folders, by lowercase name: what `Page.<name>` can name. */
  pages: ReadonlySet<string>;
  /** The Visualforce components of the source folders: what `Component.c.<name>` can name. */
  components: readonly VisualforceComponent[];
  /** The flows of the source folders, whatever their status, parsed and read-only, by lowercase API name (`ns__name` for a library's). */
  flows: ReadonlyMap<string, FlowDefinition>;
  /** The project's folder; config paths are relative to it. */
  base: string;
}

/** The org's and the running user's defaults a run was given; what is not given has the runtime's default (GMT, en_US). */
export interface ProjectUser {
  locale?: string;
  timeZone?: string;
  currency?: string;
}

/** `p` against `base`, with a leading `~/` meaning the home folder. */
export const expand = (p: string, base: string) => resolve(base, p.startsWith('~/') ? join(homedir(), p.slice(2)) : p);

/** A source folder as its tree. Throws when there is none. */
function sourceFolder({ path, namespace }: { path: string; namespace?: string }, base: string): SourceFolder {
  const tree = diskTree(expand(path, base));
  if (!tree.exists) throw new Error(`no such folder: ${tree.root}`);
  return { tree, namespace };
}

/** The classes, triggers and labels of the config's source folders (relative to `base`) and package fakes. Touches no cache and writes nothing. */
export function loadSources(config: ProjectConfig, base: string): Project {
  const classes = new Map<string, SourceClass>();
  const sourceVersion = sourceApiVersionOf(base);
  // One trigger of a name per namespace: a later folder's replaces an earlier one's.
  const triggers = new Map<string, SourceTrigger>();
  const sources = config.sources.map((s) => sourceFolder(s, base));
  // A fake is Apex under the package's namespace, loaded like library source.
  const fakes = (config.packages ?? []).flatMap((p) => (p.fake ? [sourceFolder({ path: p.fake, namespace: p.namespace }, base)] : []));
  for (const { tree, namespace } of [...sources, ...fakes]) {
    for (const file of tree.files('class')) {
      const cls = lazyClass(file.name, namespace ?? null, file.path, unmanagedTokens(file.text()), apiVersionOf(file) ?? sourceVersion);
      // A library's class takes the bare name only when no other namespace's class has it.
      const held = classes.get(file.name.toLowerCase());
      if (!namespace || !held || held.namespace === namespace) classes.set(file.name.toLowerCase(), cls);
      if (namespace) classes.set(`${namespace}.${file.name}`.toLowerCase(), cls);
    }
    for (const file of tree.files('trigger')) triggers.set(`${namespace ?? ''}.${file.name}`.toLowerCase(), readTrigger(file.name, file.path, unmanagedTokens(file.text()), namespace ?? null, apiVersionOf(file) ?? sourceVersion));
  }
  const labels = readLabels([...sources, ...fakes]);
  const flows = new Map<string, FlowDefinition>();
  for (const { tree, namespace } of sources) {
    for (const [name, flow] of flowDefinitionsUnder(tree, namespace)) flows.set(name, flow);
  }
  const pages = readPages(sources.map((s) => s.tree));
  const components = readComponents(sources.map((s) => s.tree));
  const featureParameters = readFeatureParameters(sources);
  return { config, sources, classes, triggers: [...triggers.values()], labels, featureParameters, pages, components, flows, base };
}

/** The `sourceApiVersion` of the project's sfdx-project.json: the version of a class with no meta file; null when the file or key is missing. */
function sourceApiVersionOf(base: string): number | null {
  try {
    const version = (JSON.parse(readFileSync(join(base, 'sfdx-project.json'), 'utf8')) as { sourceApiVersion?: string }).sourceApiVersion;
    return version === undefined || Number.isNaN(Number(version)) ? null : Number(version);
  } catch {
    return null;
  }
}

/**
 * A class whose parse happens on first use of `decl` or `parseError`: most runs
 * reach a fraction of the project, and reachability reads only the source text.
 */
function lazyClass(name: string, namespace: string | null, file: string, source: string, apiVersion: number | null): SourceClass {
  let parsed: { decl: SourceClass['decl']; parseError: string | null } | undefined;
  const parse = () => {
    if (!parsed) {
      try {
        parsed = { decl: parseTypeDecl(source, file), parseError: null };
      } catch (err) {
        if (!(err instanceof ApexSyntaxError)) throw err;
        parsed = { decl: null, parseError: err.message };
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
    return { ...unit, decl: null, parseError: err.message };
  }
}
