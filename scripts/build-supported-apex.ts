import { readFileSync, writeFileSync } from 'node:fs';
import { builtInClasses } from '../packages/apex/classes/src/index.ts';
import type { NativeClassDef, Registry } from '../packages/apex/model/src/index.ts';
import { openDocs } from '../packages/cli/src/commands/docs/index.ts';
import { namespaceOf, typeNameOf } from '../packages/cli/src/commands/docs/members.ts';

const OUT = new URL('../website/src/data/supported-apex.json', import.meta.url);
const GUIDE = 'salesforce_apex_reference_guide';

const RUN_BY_THE_LANGUAGE = new Map([
  ['id', ['to15', 'getSObjectType', 'addError']],
  ['object', ['equals', 'hashCode', 'toString']],
  ['system', ['runAs']],
]);
const SPLIT_IN_THE_GUIDE = new Map([['GroupStructures', 'describeDataCategoryGroupStructures']]);

const native = new Map<string, NativeClassDef[]>();
const keyOf = (name: string) => name.replace(/^System\./i, '').toLowerCase();
const registry: Registry = {
  defineClass(name, def) {
    for (const each of [name, ...(def.aliases ?? [])]) {
      const key = keyOf(def.namespace ? `${def.namespace}.${each}` : each);
      native.set(key, [...(native.get(key) ?? []), def]);
    }
  },
  defineQueryEngine() {},
  defineSearchEngine() {},
  defineStatementHooks() {},
  defineHeapLimit() {},
  defineEmailRenderer() {},
};
for (const classes of builtInClasses) classes.register(registry);

const alwaysRefuses = (method: { impl: unknown }) => /^\([^)]*\)\s*=>\s*\{\s*throw new NotImplementedError/.test(String(method.impl));

function methodsOf(key: string): Set<string> {
  const names = (native.get(key) ?? []).flatMap((def) => [
    ...[def.statics, def.instance].flatMap((methods) => Object.entries(methods ?? {}).flatMap(([name, overloads]) => ([overloads].flat().every(alwaysRefuses) ? [] : [name]))),
    ...(def.superclass ? methodsOf(keyOf(def.superclass)) : []),
  ]);
  return new Set([...names, ...(RUN_BY_THE_LANGUAGE.get(key) ?? [])].map((name) => name.toLowerCase()));
}

const { index } = openDocs();
const documented = new Map<string, { namespace: string; name: string; contract: boolean; methods: Set<string> }>();
for (const topic of index.topics) {
  const title = topic.guide === GUIDE ? typeNameOf(topic.title) : null;
  const namespace = title && namespaceOf(topic);
  if (!title || !namespace) continue;
  const name = title.startsWith(`${namespace}.`) ? title.slice(namespace.length + 1) : title;
  documented.set(`${namespace}.${name}`, { namespace, name, contract: / Interface$/i.test(topic.title), methods: new Set() });
}
for (const member of index.members) {
  const type = documented.get(`${member.namespace}.${member.className}`);
  if (!type || !member.params) continue;
  const name = SPLIT_IN_THE_GUIDE.get(member.name) ?? member.name, isNamed = (other: string | undefined) => other?.toLowerCase() === name.toLowerCase();
  const isConstructor = /^[A-Z]/.test(name) && isNamed(type.name.split('.').at(-1));
  if (!isConstructor && ![...type.methods].some(isNamed)) type.methods.add(name);
}

interface ClassSupport {
  name: string;
  runs: string[];
  missing: string[];
  built: boolean;
}
const namespaces = new Map<string, ClassSupport[]>();
for (const { namespace, name, contract, methods } of documented.values()) {
  const key = [keyOf(`${namespace}.${name}`), keyOf(`${namespace}.${name.split('.').at(-1)}`)].find((each) => native.has(each) || RUN_BY_THE_LANGUAGE.has(each));
  const have = key ? methodsOf(key) : new Set<string>();
  const all = [...methods].sort();
  const runs = all.filter((method) => (key && contract) || have.has(method.toLowerCase()));
  const missing = all.filter((method) => !runs.includes(method));
  namespaces.set(namespace, [...(namespaces.get(namespace) ?? []), { name, runs, missing, built: !!key }]);
}

const schema = JSON.parse(readFileSync(new URL(`../packages/schema/standard/default/v${index.version}.manifest.json`, import.meta.url), 'utf8')) as { objects: unknown[] };
const started = [...namespaces].filter(([, classes]) => classes.some(({ built }) => built));
const report = {
  objects: schema.objects.length,
  namespaces: started.map(([name, classes]) => ({ name, classes: classes.sort((a, b) => a.name.localeCompare(b.name)) })),
  untouched: [...namespaces.keys()].filter((name) => !started.some(([other]) => other === name)).sort((a, b) => a.localeCompare(b)),
};
writeFileSync(OUT, `${JSON.stringify(report, null, 1)}\n`);
const runs = report.namespaces.flatMap(({ classes }) => classes.flatMap((each) => each.runs)).length;
console.log(`supported Apex  ${runs} methods in ${report.namespaces.length} namespaces`);
