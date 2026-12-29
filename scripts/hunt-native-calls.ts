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
const { values, positionals } = parseArgs({ allowPositionals: true, options: { types: { type: 'string', default: 'first' }, stored: { type: 'boolean' }, connectapi: { type: 'boolean' }, keep: { type: 'string' } } });
const [folder] = positionals;
if (!folder || !(values.types in GIVEN)) {
  console.error('usage: node --experimental-transform-types --stack-size=4000 scripts/hunt-native-calls.ts <folder> [--types first|second] [--connectapi] [--stored] [--keep <file>]');
  process.exit(2);
}
const CONNECT_API_GIVEN = {
  first: ['ConnectApi.Credential', 'ConnectApi.CalloutStatus'],
  second: ['ConnectApi.CredentialInput', 'ConnectApi.NamedCredentialType', 'ConnectApi.NotFoundException'],
};
const ENUM_METHODS = { statics: { values: [{ params: [] }], valueOf: [{ params: ['String'] }] }, instance: { name: [{ params: [] }], ordinal: [{ params: [] }], equals: [{ params: ['Object'] }], hashCode: [{ params: [] }] } };
const ELSEWHERE = [
  ...['values', 'valueOf', 'getBuildVersion', 'clone', 'equals', 'hashCode', 'toString', 'name', 'ordinal'],
  ...['getMessage', 'getCause', 'getTypeName', 'getLineNumber', 'getStackTraceString', 'getErrorCode', 'getInaccessibleFields', 'foo'],
].map((name) => [name]).concat([['setMessage', 'String'], ['initCause', 'Exception']]);
const side = values.types as keyof typeof GIVEN;
const given = [...GIVEN[side], ...(values.connectapi ? CONNECT_API_GIVEN[side] : [])];

function nativeClasses(): [string, NativeClassDef][] {
  const defs: [string, NativeClassDef][] = [];
  const skip = () => {};
  const registry = { defineClass: (name: string, def: NativeClassDef) => void defs.push([name, def]), defineQueryEngine: skip, defineSearchEngine: skip, defineStatementHooks: skip, defineHeapLimit: skip, defineEmailRenderer: skip } as unknown as Registry;
  for (const classes of builtInClasses) classes.register(registry);
  return defs.filter(([name, def]) => !name.includes('$') && (def.namespace === 'ConnectApi' || /^ConnectApi\./i.test(name)) === !!values.connectapi);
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
  const methods = def.enumValues && values.connectapi ? (ENUM_METHODS as unknown as NativeClassDef) : def;
  const overArguments = (right: string[], add: (types: string[]) => void) => {
    add(right);
    add([...right, 'String']);
    if (right.length) add(right.slice(0, -1));
    right.forEach((_, i) => given.forEach((g) => add(right.with(i, g))));
  };
  const call = (own: string[], expression: string, types: string[]) => {
    const params = [...own, ...types.flatMap((t, i) => (t === 'null' ? [] : [`${t} p${i}`]))];
    probes.add(`(${params.join(', ')}) { ${expression}(${types.map((t, i) => (t === 'null' ? t : `p${i}`)).join(', ')}); }`);
  };
  if (values.connectapi) {
    for (const params of [[], ...((def.constructors ?? []) as { params: string[] }[]).map((c) => c.params)]) overArguments(params, (types) => call([], `new ${full}`, types));
    for (const [name, ...types] of ELSEWHERE) {
      call([], `${full}.${name}`, types);
      call([`${type} v`], `v.${name}`, types);
    }
  }
  for (const side of ['static', 'instance'] as const) {
    const add = (method: string) => (types: string[]) => call(side === 'instance' ? [`${type} v`] : [], `${side === 'instance' ? 'v' : full}.${method}`, types);
    for (const [method, overloads] of Object.entries((side === 'static' ? methods.statics : methods.instance) ?? {})) {
      if (!/^[a-z]\w*$/i.test(method)) continue;
      const built = ([overloads].flat() as { params: string[] }[]).map((o) => o.params);
      for (const params of [...built, ...(listed?.[method.toLowerCase()]?.[side] ?? [])]) overArguments(params.map(concrete), add(method));
    }
  }
  return [...probes];
}

const sortOfType = new Map(nativeClasses().map(([name, def]) => [name, def.enumValues ? 'Enum' : /Input$/.test(name) ? 'Input' : /Exception$/.test(name) ? name : 'Output']));

function callOf({ line: written }: Probe): string {
  const line = values.connectapi ? written.replace(/ConnectApi\.\w+/g, (name) => sortOfType.get(name) ?? name) : written;
  const receiver = /\{ v\./.test(line) ? /^\(([^ ]+(?:, [^ ]+>)?) v/.exec(line)![1]! : '';
  return `${receiver} ${/\{ (.*?)\(/.exec(line)![1]!} ${line.slice(line.indexOf('{')).split(',').length}`;
}

const groups = () => nativeClasses().map(([name, def]) => ({ stem: writtenName(name, def), probes: probesOf(name, def) }));
const compared = await answersTo(folder, values.connectapi ? 'connectapi-calls' : 'native-calls', () => classesOf(values.connectapi ? 'Sb_Cc' : 'Sb_Nc', groups()), values.stored);
const usable = compared.filter((p) => !/Invalid type|Type is not visible|Variable does not exist|No type arguments provided/.test(p.org ?? ''));
report(folder, usable);

if (values.keep) {
  const prefix = `Sb_${values.connectapi ? 'C' : 'N'}${values.types === 'first' ? 'a' : 'b'}`;
  writeFileSync(values.keep, `${classesOf(prefix, [{ stem: 'Call', probes: thinned(usable.filter((p) => p.kind === 'agree'), callOf, (answer) => (answer.startsWith('Method does not exist') ? 2 : 1)) }])}\n`);
}
