import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { builtInClasses } from '../packages/apex/classes/src/index.ts';
import type { NativeClassDef, Registry } from '../packages/apex/model/src/index.ts';
import { compileProblems, compileUnits, recordCompileCase } from '../packages/conformance/src/compile-case.ts';
import { listCases } from '../packages/conformance/src/kinds.ts';
import type { CompileRecording } from '../packages/conformance/src/recordings.ts';
import { inPoolTurn, openPool } from '../packages/conformance/src/scratch-orgs/pool.ts';
import { platformMethods } from '../packages/schema/src/index.ts';

const GIVEN = {
  first: ['String', 'Integer', 'Decimal', 'Boolean', 'Date', 'Datetime', 'Id', 'Blob', 'Account', 'Object', 'List<String>', 'Map<String, String>'],
  second: ['null', 'Long', 'Double', 'Time', 'SObject', 'Set<String>', 'Set<Id>', 'List<Id>', 'List<Account>', 'List<SObject>', 'Map<Id, Account>', 'Exception'],
};
const WRITTEN_BARE = new Set('blob boolean date datetime decimal double id integer long object string time list set map sobject'.split(' '));
const PROBES_A_CLASS = 200;
const ALSO = ' and ';
const BETWEEN = '\n// next class\n';

type Kind = 'agree' | 'napexMisses' | 'napexRefusesWrongly' | 'otherText';

interface Probe {
  call: string;
  line: string;
  org?: string;
  napex?: string;
  kind: Kind;
}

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

function classesOf(prefix: string, groups: { stem: string; probes: string[] }[]): string {
  let n = 0;
  const units: string[] = [];
  for (const { stem, probes } of groups)
    for (let from = 0; from < probes.length; from += PROBES_A_CLASS) {
      const name = `${`${prefix}_${stem.replace(/\W+/g, '_')}`.slice(0, 30).replace(/__+/g, '_').replace(/_$/, '')}_${n++}C`;
      units.push(`public class ${name} {\n${probes.slice(from, from + PROBES_A_CLASS).map((p, i) => `  void m${i}${p}`).join('\n')}\n}`);
    }
  return units.join(BETWEEN);
}

mkdirSync(join(folder, 'compile'), { recursive: true });
const stub = join(folder, 'compile', '001-native-calls.compile.cls');
if (!values.stored) writeFileSync(stub, classesOf('Sb_Nc', nativeClasses().map(([name, def]) => ({ stem: writtenName(name, def), probes: probesOf(name, def) }))));
const [hunt] = listCases(undefined, folder);
if (!values.stored) writeFileSync(hunt!.expectedPath, JSON.stringify(await inPoolTurn(await openPool(), (org) => recordCompileCase(hunt!, org))));

function messages(classes: CompileRecording['classes']): Map<string, Map<number | null, string>> {
  return new Map(
    classes.map((c) => {
      const lines = new Map<number | null, string>();
      for (const p of [...(c.problem ? [c.problem] : []), ...(c.others ?? [])]) lines.set(p.line, [...(lines.get(p.line)?.split(ALSO) ?? []), p.message].sort().join(ALSO));
      return [c.name, lines];
    }),
  );
}

const org = messages((JSON.parse(readFileSync(hunt!.expectedPath, 'utf8')) as CompileRecording).classes);
const napex = messages(compileProblems(hunt!));
const kindOf = (o?: string, n?: string): Kind => (o === n ? 'agree' : !n ? 'napexMisses' : !o ? 'napexRefusesWrongly' : 'otherText');
const compared = compileUnits(readFileSync(stub, 'utf8')).flatMap((unit) =>
  unit.body.split('\n').flatMap((text, i): Probe[] => {
    const line = /^ {2}void m\d+(\(.*)$/.exec(text)?.[1];
    if (!line) return [];
    const [o, n] = [org.get(unit.name)?.get(i + 1), napex.get(unit.name)?.get(i + 1)];
    const receiver = /\{ v\./.test(line) ? /^\(([^ ]+(?:, [^ ]+>)?) v/.exec(line)![1]! : '';
    const call = /\{ (.*?)\(/.exec(line)![1]!;
    return [{ call: `${receiver} ${call} ${line.slice(line.indexOf('{')).split(',').length}`, line, org: o, napex: n, kind: kindOf(o, n) }];
  }),
);
const usable = compared.filter((p) => !/Invalid type|Type is not visible|Variable does not exist|No type arguments provided/.test(p.org ?? ''));
const count = (kind: Kind) => usable.filter((p) => p.kind === kind).length;
console.log(`${usable.length} calls: ${count('agree')} agree, ${count('napexMisses')} only the org refuses, ${count('napexRefusesWrongly')} only Napex refuses, ${count('otherText')} with another text`);
writeFileSync(join(folder, 'differences.json'), JSON.stringify(usable.filter((p) => p.kind !== 'agree'), null, 1));

function thinned(probes: readonly Probe[]): string[] {
  const seen = new Map<string, number>();
  return probes.flatMap((p) => {
    const answer = p.org?.split(':')[0] ?? 'compiles';
    const key = `${p.call} ${answer}`;
    const n = (seen.get(key) ?? 0) + 1;
    seen.set(key, n);
    return n <= (answer.startsWith('Method does not exist') ? 2 : 1) ? [p.line] : [];
  });
}

if (values.keep) {
  const prefix = values.types === 'first' ? 'Sb_Na' : 'Sb_Nb';
  writeFileSync(values.keep, `${classesOf(prefix, [{ stem: 'Call', probes: thinned(usable.filter((p) => p.kind === 'agree')) }])}\n`);
}
