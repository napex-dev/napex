import { writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { builtInClasses } from '../packages/apex/classes/src/index.ts';
import type { NativeClassDef, Registry } from '../packages/apex/model/src/index.ts';
import { platformMethods } from '../packages/schema/src/index.ts';
import { answersTo, classesOf, report, thinned, type Probe } from './compile-hunt.ts';

const GIVEN = {
  first: ['String', 'Integer', 'Decimal', 'Boolean', 'Date', 'Datetime', 'Id', 'Blob', 'Account', 'Object', 'List<String>', 'Map<String, String>'],
  second: ['null', 'Long', 'Double', 'Time', 'SObject', 'Set<String>', 'Set<Id>', 'List<Id>', 'List<Account>', 'List<SObject>', 'Map<Id, Account>', 'Exception'],
};
const WRITTEN_BARE = new Set('blob boolean date datetime decimal double id integer long object string time list set map sobject'.split(' '));
const { values, positionals } = parseArgs({ allowPositionals: true, options: { types: { type: 'string', default: 'first' }, stored: { type: 'boolean' }, keep: { type: 'string' } } });
const [folder] = positionals;
if (!folder || !(values.types in GIVEN)) {
  console.error('usage: node --experimental-transform-types --stack-size=4000 scripts/hunt-native-calls.ts <folder> [--types first|second] [--stored] [--keep <file>]');
  process.exit(2);
}
const given = GIVEN[values.types as keyof typeof GIVEN];

function nativeClasses(): [string, NativeClassDef][] {
  const defs: [string, NativeClassDef][] = [];
  const skip = () => {};
  const registry = { defineClass: (name: string, def: NativeClassDef) => void defs.push([name, def]), defineQueryEngine: skip, defineSearchEngine: skip, defineStatementHooks: skip, defineHeapLimit: skip, defineEmailRenderer: skip } as unknown as Registry;
  for (const classes of builtInClasses) classes.register(registry);
  return defs.filter(([name, def]) => def.namespace !== 'ConnectApi' && !/^ConnectApi\.|\$/i.test(name));
}

function writtenName(name: string, def: NativeClassDef): string {
  const bare = name.replace(/^System\./i, '');
  if (WRITTEN_BARE.has(bare.toLowerCase())) return bare;
  return def.namespace && !name.includes('.') ? `${def.namespace}.${name}` : name;
}

function probesOf(name: string, def: NativeClassDef): string[] {
  const full = writtenName(name, def);
  const generic = def.typeParams ?? [];
  const type = generic.length ? `${full}<${generic.map(() => 'String').join(', ')}>` : full;
  const concrete = (param: string) => generic.reduce((t, p) => t.replace(new RegExp(`\\b${p}\\b`, 'g'), 'String'), param);
  const listed = generic.length ? undefined : platformMethods('68.0')[(name.includes('.') ? name : `${def.namespace ?? 'System'}.${name}`).toLowerCase()];
  const probes = new Set<string>();
  for (const side of ['static', 'instance'] as const) {
    const add = (method: string, types: string[]) => {
      const own = side === 'instance' ? [`${type} v`] : [];
      const params = [...own, ...types.flatMap((t, i) => (t === 'null' ? [] : [`${t} p${i}`]))];
      probes.add(`(${params.join(', ')}) { ${side === 'instance' ? 'v' : full}.${method}(${types.map((t, i) => (t === 'null' ? t : `p${i}`)).join(', ')}); }`);
    };
    for (const [method, overloads] of Object.entries((side === 'static' ? def.statics : def.instance) ?? {})) {
      if (!/^[a-z]\w*$/i.test(method)) continue;
      const built = ([overloads].flat() as { params: string[] }[]).map((o) => o.params);
      for (const params of [...built, ...(listed?.[method.toLowerCase()]?.[side] ?? [])]) {
        const right = params.map(concrete);
        add(method, right);
        add(method, [...right, 'String']);
        if (right.length) add(method, right.slice(0, -1));
        right.forEach((_, i) => given.forEach((g) => add(method, right.with(i, g))));
      }
    }
  }
  return [...probes];
}

function callOf({ line }: Probe): string {
  const receiver = /\{ v\./.test(line) ? /^\(([^ ]+(?:, [^ ]+>)?) v/.exec(line)![1]! : '';
  return `${receiver} ${/\{ (.*?)\(/.exec(line)![1]!} ${line.slice(line.indexOf('{')).split(',').length}`;
}

const groups = () => nativeClasses().map(([name, def]) => ({ stem: writtenName(name, def), probes: probesOf(name, def) }));
const compared = await answersTo(folder, 'native-calls', () => classesOf('Sb_Nc', groups()), values.stored);
const usable = compared.filter((p) => !/Invalid type|Type is not visible|Variable does not exist|No type arguments provided/.test(p.org ?? ''));
report(folder, usable);

if (values.keep) {
  const prefix = values.types === 'first' ? 'Sb_Na' : 'Sb_Nb';
  writeFileSync(values.keep, `${classesOf(prefix, [{ stem: 'Call', probes: thinned(usable.filter((p) => p.kind === 'agree'), callOf, (answer) => (answer.startsWith('Method does not exist') ? 2 : 1)) }])}\n`);
}
