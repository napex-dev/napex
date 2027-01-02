// The runtime a case runs in: what the cases of a run share, the schema, each source file read once, and per case folder the natives and each class checked once.

import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { runtimeFactory, type Runtime } from '@napex/apex-interpreter';
import { diskFile, diskTree, flowDefinitionsUnder, slashed } from '@napex/schema';
import { apiVersionOf, connectedPorts, readComponents, readPages, readFeatureParameters, readLabels, readLightningComponents, readSignatures, signedClasses } from '@napex/project';
import { builtInClasses, dataWeaveScriptClasses, packageStub, visualforceComponentsOf } from '@napex/apex-classes';
import { CheckCache, type ProjectNames } from '@napex/apex-type-checker';
import { ORG_DATA_DIR, ORG_SOURCE_DIR, VARIANT_SOURCE_DIR, scratchSchema } from './schema.ts';
import { variantNamespace } from '../scratch-orgs/variants.ts';
import type { Case } from '../case.ts';

export const SCRATCH_USER = { timeZone: 'America/Los_Angeles', locale: 'en_US' };
export const DANISH_USER = { timeZone: 'Europe/Paris', locale: 'da_DK' };
const ORG_TRIGGERS_DIR = join(ORG_SOURCE_DIR, 'default', 'triggers');

export type Knowledge = 'labels' | 'flows' | 'orgTypes' | 'names';

const ASYNC_LIB_TRIGGER = 'btcdev.asyncbatchfailuretrigger';
const ASYNC_LIB_COMPONENTS = new Set(['asyncbadgestyles', 'asyncchainmap', 'asyncjobsequence', 'asyncjobstep', 'asyncjobtimeline', 'asyncjobtimelinemodel']);

interface SourceFile {
  path: string;
  text: string;
  apiVersion: number | null;
}

const schemas = new Map<string, ReturnType<typeof scratchSchema>>();
const factories = new Map<string, () => Runtime>();
const folders = new Map<string, readonly SourceFile[]>();
let orgSource: ReturnType<typeof readOrgSource> | undefined;

function readOrgSource() {
  const tree = diskTree(ORG_SOURCE_DIR);
  const signatures = readSignatures('packages/btcdev.json', ORG_DATA_DIR);
  const packageClasses = signedClasses(signatures);
  const components = readLightningComponents([tree]);
  return {
    labels: readLabels([{ tree }]),
    ports: connectedPorts(flowDefinitionsUnder(tree)),
    featureParameters: readFeatureParameters([{ tree }]),
    components: visualforceComponentsOf(readComponents([tree])),
    pages: readPages([tree]),
    scripts: scriptsIn(ORG_SOURCE_DIR),
    asyncLib: packageStub(signatures),
    names: {
      hasPackageClass: (name) => packageClasses.has(name.toLowerCase()),
      hasTrigger: (name) => name.toLowerCase() === ASYNC_LIB_TRIGGER,
      hasLightningComponent: (namespace, name) => (namespace ? namespace.toLowerCase() === signatures.namespace.toLowerCase() && ASYNC_LIB_COMPONENTS.has(name.toLowerCase()) : components.has(name.toLowerCase())),
    } satisfies ProjectNames,
  };
}

const scriptsIn = (dir: string) => diskTree(dir).files('dataWeave').map(({ name }) => ({ name }));

const variantLabels = (variant: string) => readLabels([{ tree: diskTree(join(VARIANT_SOURCE_DIR, variant)) }]);

export function sourceFilesIn(dir: string | undefined, extension: '.cls' | '.trigger'): readonly SourceFile[] {
  if (!dir) return [];
  const key = `${dir}\0${extension}`;
  let files = folders.get(key);
  if (!files) {
    files = readdirSync(dir)
      .filter((f) => f.endsWith(extension))
      .sort()
      .map((f) => join(dir, f))
      .map((path) => ({ path, text: readFileSync(path, 'utf8'), apiVersion: apiVersionOf(diskFile(path)) }));
    folders.set(key, files);
  }
  return files;
}

export const userFor = (source: string) => (/^\/\/\s*user\s*:\s*da_DK$/im.test(source) ? DANISH_USER : SCRATCH_USER);

function factoryFor(c: Case, casesDir: string, unknown?: Knowledge): () => Runtime {
  const user = c.user ?? SCRATCH_USER;
  const schemaKey = `${c.variant}|${c.switched.map((w) => `${w.setting}=${w.value}`).join(',')}`;
  const key = `${dirname(c.path)}|${schemaKey}|${c.coverage}|${user.locale}|${unknown}`;
  let factory = factories.get(key);
  if (!factory) {
    let schema = schemas.get(schemaKey);
    if (!schema) schemas.set(schemaKey, (schema = scratchSchema(c.variant, casesDir, Object.fromEntries(c.switched.map((w) => [w.setting, w.value])))));
    const { labels, ports, featureParameters, components, pages, scripts, asyncLib, names } = (orgSource ??= readOrgSource());
    const namespace = variantNamespace(c.variant);
    const dataWeave = dataWeaveScriptClasses(namespace ? scriptsIn(join(VARIANT_SOURCE_DIR, c.variant)) : scripts, namespace);
    const made = runtimeFactory({ nativeClasses: [...builtInClasses, components, dataWeave, asyncLib], orgTypes: schema.org, setupData: schema.setup, user, labels: namespace ? variantLabels(c.variant) : labels, namespace, featureParameters, pages, names: { ...names, namespace }, ...ports, coverage: c.coverage, heap: 'strict', checkCache: new CheckCache(), ...(unknown && { [unknown]: undefined }) });
    factories.set(key, (factory = () => made()));
  }
  return factory;
}

export function runtimeForCase(c: Case, casesDir: string, unknown?: Knowledge): Runtime {
  const runtime = factoryFor(c, casesDir, unknown)();
  const namespace = variantNamespace(c.variant);
  const nameOf = (path: string) => slashed(relative(casesDir, path));
  for (const f of sourceFilesIn(ORG_TRIGGERS_DIR, '.trigger')) runtime.loadTrigger(f.text, nameOf(f.path));
  for (const f of sourceFilesIn(c.classesDir, '.cls')) runtime.loadClass(f.text, nameOf(f.path), namespace, f.apiVersion);
  for (const f of sourceFilesIn(c.classesDir, '.trigger')) runtime.loadTrigger(f.text, nameOf(f.path), f.apiVersion);
  return runtime;
}
