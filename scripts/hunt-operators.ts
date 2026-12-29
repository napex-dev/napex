import { writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { builtInClasses } from '../packages/apex/classes/src/index.ts';
import type { NativeClassDef, Registry } from '../packages/apex/model/src/index.ts';
import { answersTo, classesOf, report, type Group, type Probe } from './compile-hunt.ts';

const BETWEEN = '\n// next class\n';

const SETS = {
  first: {
    prefix: 'Sb_Oa',
    holder: 'Sb_H',
    shown: 'Sb_Z',
    helpers: ['public virtual class Sb_P {}', 'public virtual class Sb_C extends Sb_P implements Sb_I {}', 'public interface Sb_I {}', 'public virtual class Sb_U {}', 'public enum Sb_E { A, B }'],
    types: ['Integer', 'Long', 'Decimal', 'String', 'Boolean', 'Date', 'Datetime', 'Id', 'Blob', 'Object', 'SObject', 'Account', 'List<String>', 'List<Account>', 'Map<String,String>', 'Set<Integer>', 'Sb_P', 'Sb_C', 'Sb_I', 'Sb_U', 'Sb_E', 'Exception', 'LoggingLevel', 'HttpRequest'],
    literals: ['null', '1', "'a'", 'true', '1.5'],
  },
  second: {
    prefix: 'Sb_Ob',
    holder: 'Sb_K',
    shown: 'Sb_W',
    helpers: ['public virtual class Sb_Q {}', 'public virtual class Sb_R extends Sb_Q implements Sb_J {}', 'public class Sb_R2 extends Sb_R {}', 'public interface Sb_J {}', 'public abstract class Sb_V {}', 'public enum Sb_F { C, D }', 'public class Sb_XException extends Exception {}'],
    types: ['Double', 'Time', 'Contact', 'List<SObject>', 'List<Object>', 'List<Id>', 'Set<Id>', 'Set<String>', 'Map<Id,Account>', 'Map<String,Object>', 'List<List<String>>', 'List<Integer>', 'List<Long>', 'Iterable<String>', 'Schema.SObjectType', 'Schema.SObjectField', 'Type', 'DmlException', 'Sb_XException', 'Sb_Q', 'Sb_R', 'Sb_R2', 'Sb_J', 'Sb_V', 'Sb_F'],
    literals: ['null', '1L', '1.5d'],
  },
};

const GROUPS = ['assign', 'operators', 'types', 'results'] as const;
const { values, positionals } = parseArgs({ allowPositionals: true, options: { types: { type: 'string', default: 'first' }, group: { type: 'string', default: 'assign' }, stored: { type: 'boolean' }, keep: { type: 'string' } } });
const [folder] = positionals;
const group = values.group as (typeof GROUPS)[number];
if (!folder || !(values.types in SETS) || !GROUPS.includes(group)) {
  console.error('usage: node --experimental-transform-types --stack-size=4000 scripts/hunt-operators.ts <folder> [--types first|second] [--group assign|operators|types|results] [--stored] [--keep <file>]');
  process.exit(2);
}
const set = SETS[values.types as keyof typeof SETS];
const { types, literals, holder, shown } = set;
const at = (type: string) => types.indexOf(type);

const RECORD_FIELDS = values.types === 'first' ? ['Id', 'Name', 'NumberOfEmployees', 'AnnualRevenue', 'IsDeleted', 'CreatedDate', 'Parent', 'Type'] : ['BillingLatitude', 'Rating', 'LastActivityDate', 'Owner', 'Contacts', 'MasterRecord', 'CreatedBy', 'LastModifiedBy', 'Cases'];

interface Operand {
  what: string;
  params: string[];
  expr: string;
}

const variable = (type: string, name: string): Operand => ({ what: type, params: [`${type} ${name}`], expr: name });
const literal = (text: string): Operand => ({ what: text, params: [], expr: text });
const operands = (name: string): Operand[] => [...types.map((t) => variable(t, name)), ...literals.map(literal)];

const sourced = (type: string): Operand[] => [
  { what: `${type} method`, params: [], expr: `${holder}.g${at(type)}()` },
  { what: `${type} field`, params: [`${holder} h`], expr: `h.f${at(type)}` },
  { what: `${type} index`, params: [`List<${type}> l`], expr: 'l[0]' },
  { what: `${type} get`, params: [`List<${type}> l`], expr: 'l.get(0)' },
];
const fromRecord = RECORD_FIELDS.map((f): Operand => ({ what: `Account.${f}`, params: ['Account rec'], expr: `rec.${f}` }));

const probes = new Map<string, Map<string, string>>();
const what = new Map<string, string>();

function probe(form: string, subject: string, line: string) {
  let of = probes.get(form);
  if (!of) probes.set(form, (of = new Map()));
  of.set(line, line);
  what.set(line, `${form} ${subject}`);
}

const method = (params: string[], body: string) => `(${[...new Set(params)].join(', ')}) { ${body} }`;

const BINARY = ['+', '-', '*', '/', '==', '!=', '===', '!==', '<', '<=', '>', '>=', '&&', '||', '&', '|', '^', '<<', '>>', '>>>', '??'];
const COMPOUND = ['+=', '-=', '*=', '/=', '&=', '|=', '^=', '<<=', '>>=', '>>>='];
const UNARY = ['-x', '+x', '!x', '~x', '++x', '--x', 'x++', 'x--'];

function assignProbes() {
  const sources = (from: string) => [variable(from, 'a'), ...(at(from) >= 0 ? sourced(from) : [])];
  for (const to of types) {
    const target = variable(to, 'b');
    for (const from of [...operands('a'), ...fromRecord]) {
      probe('init', to, method(from.params, `${to} r = ${from.expr};`));
      probe('assign', to, method([...from.params, ...target.params], `b = ${from.expr};`));
      probe('return', to, `${to.replace(/ /g, '')}${method(from.params, `return ${from.expr};`)}`);
      probe('argument', to, method(from.params, `${holder}.t${at(to)}(${from.expr});`));
      probe('into field', to, method([...from.params, `${holder} h`], `h.f${at(to)} = ${from.expr};`));
    }
    for (const t of types) for (const from of sources(t).slice(1)) probe(`init ${from.what.split(' ').at(-1)}`, to, method(from.params, `${to} r = ${from.expr};`));
  }
  for (const to of RECORD_FIELDS) for (const from of operands('a')) probe('into record field', to, method([...from.params, 'Account rec'], `rec.${to} = ${from.expr};`));
}

function operatorProbes() {
  for (const op of BINARY)
    for (const a of operands('a'))
      for (const b of operands('b')) probe(op, `${a.what} ${b.what}`, method([...a.params, ...b.params], `${shown} r = ${a.expr} ${op} ${b.expr};`));
  for (const op of COMPOUND)
    for (const to of types) for (const b of operands('b')) probe(op, `${to} ${b.what}`, method([`${to} a`, ...b.params], `a ${op} ${b.expr};`));
  for (const form of UNARY)
    for (const x of [...operands('a'), ...types.flatMap(sourced), ...fromRecord]) probe(form, x.what, method(x.params, `${shown} r = ${form.replace('x', x.expr)};`));
  for (const op of BINARY)
    for (const x of [...types.flatMap(sourced), ...fromRecord])
      for (const other of [literal('null'), literals.length > 3 ? literal('1') : literal('1L'), ...(x.expr.startsWith('rec') ? operands('b') : [variable(x.what.split(' ')[0]!, 'b')])]) {
        probe(`${op} sourced`, `${x.what} ${other.what}`, method([...x.params, ...other.params], `${shown} r = ${x.expr} ${op} ${other.expr};`));
      }
}

function typeProbes() {
  for (const from of [...operands('a'), ...types.flatMap(sourced), ...fromRecord])
    for (const to of types) {
      probe('cast', `${to} ${from.what}`, method(from.params, `${shown} r = (${to}) ${from.expr};`));
      probe('instanceof', `${to} ${from.what}`, method(from.params, `Boolean r = ${from.expr} instanceof ${to};`));
    }
  for (const a of operands('a'))
    for (const b of operands('b')) {
      probe('ternary', `${a.what} ${b.what}`, method(['Boolean x', ...a.params, ...b.params], `${shown} r = x ? ${a.expr} : ${b.expr};`));
      if (at(a.what) >= 0) probe('ternary assigned', `${a.what} ${b.what}`, method(['Boolean x', ...a.params, ...b.params], `${a.what} r = x ? ${a.expr} : ${b.expr};`));
      if (at(a.what) >= 0) probe('?? assigned', `${a.what} ${b.what}`, method([...a.params, ...b.params], `${a.what} r = ${a.expr} ?? ${b.expr};`));
    }
  for (const x of [...operands('a'), ...types.flatMap(sourced)]) {
    probe('if', x.what, method(x.params, `if (${x.expr}) {}`));
    probe('while', x.what, method(x.params, `while (${x.expr}) {}`));
    probe('for', x.what, method(x.params, `for (; ${x.expr};) {}`));
    probe('condition', x.what, method(x.params, `Object r = ${x.expr} ? 1 : 2;`));
  }
}

function nativeClasses(): [string, NativeClassDef][] {
  const defs: [string, NativeClassDef][] = [];
  const skip = () => {};
  const registry = { defineClass: (name: string, def: NativeClassDef) => void defs.push([name, def]), defineQueryEngine: skip, defineSearchEngine: skip, defineStatementHooks: skip, defineHeapLimit: skip, defineEmailRenderer: skip } as unknown as Registry;
  for (const classes of builtInClasses) classes.register(registry);
  return defs.filter(([name, def]) => def.namespace !== 'ConnectApi' && !/^ConnectApi\.|\$/i.test(name));
}

const RETURNED = /sobject|^list|^set|^map|^object|^iterator|^iterable/i;

const LOOSE = /^(System\.)?(SObject|Object|List<(System\.)?SObject>)$/i;

function resultProbes() {
  for (const [name, def] of nativeClasses()) {
    if (def.typeParams?.length) continue;
    const full = def.namespace && !name.includes('.') ? `${def.namespace}.${name}` : name.replace(/^System\./i, '');
    for (const side of ['statics', 'instance'] as const)
      for (const [called, overloads] of Object.entries(def[side] ?? {})) {
        if (!/^[a-z]\w*$/i.test(called)) continue;
        for (const { params, returns } of [overloads].flat() as { params: string[]; returns: string }[]) {
          if (!returns || !RETURNED.test(returns.replace(/^\w+\./, '')) || params.some((p) => /^[A-Z]$|<[A-Z]\b/.test(p))) continue;
          const own = side === 'instance' ? [`${full} v`] : [];
          const declared = [...own, ...params.map((p, i) => `${p} p${i}`)];
          const value = `${side === 'instance' ? 'v' : full}.${called}(${params.map((_, i) => `p${i}`).join(', ')})`;
          probe(called, `${full}/${params.length}`, method(declared, `${shown} r = ${value};`));
          if (LOOSE.test(returns)) for (const to of ['Account', 'List<Account>', 'String']) probe(`${called} into ${to}`, `${full}/${params.length}`, method(declared, `${to} r = ${value};`));
        }
      }
  }
}

const helpers = () =>
  [
    ...set.helpers,
    `public class ${shown} {}`,
    `public class ${holder} {\n${types.map((t, i) => `  public ${t} f${i};\n  public static ${t} g${i}() { return null; }\n  public static void t${i}(${t} x) {}`).join('\n')}\n}`,
  ].map((unit) => `// helper\n${unit}`);

const source = () => {
  ({ assign: assignProbes, operators: operatorProbes, types: typeProbes, results: resultProbes })[group]();
  const groups: Group[] = [...probes].map(([form, of]) => ({ stem: form.replace(/\W/g, (c) => `x${c.charCodeAt(0)}`), probes: [...of.values()] }));
  return [...helpers(), classesOf(set.prefix, groups)].join(BETWEEN);
};

if (values.stored) source();
const compared = await answersTo(folder, `operators-${group}`, source, values.stored);
const usable = compared.filter((p) => !/Invalid type|Type is not visible/.test(p.org ?? ''));
report(folder, usable);

const KINDS: [RegExp, string][] = [
  [/^(Integer|Long|Decimal|Double|1|1L|1\.5d?)$/, 'number'],
  [/^(String|Id|'a')$/, 'text'],
  [/^(Date|Datetime|Time)$/, 'time'],
  [/^(List|Set|Map|Iterable)</, 'collection'],
  [/^(SObject|Account|Contact)$/, 'record'],
  [/^Sb_(E|F)$|LoggingLevel/, 'enum'],
  [/Exception$/, 'exception'],
  [/^Sb_/, 'user'],
  [/^(Schema\.|Type$|HttpRequest)/, 'platform'],
];

const kindsIn = (line: string) => [...new Set(line.match(/(?:List|Set|Map|Iterable)<[\w<>, .]*>|Schema\.\w+|[A-Za-z_]\w*|'a'|1\.5d?|1L?/g)!.flatMap((word) => KINDS.find(([of]) => of.test(word))?.[1] ?? (/^(Boolean|Blob|Object|null|true)$/.test(word) ? word : [])))].sort().join();

const shapeOf = (org?: string) => org?.replace(/(:| from| to| of| Field is not writeable) .*/, '$1') ?? 'compiles';

const RULES: [RegExp, string][] = [
  [/^(==|!=)$/, 'equal'],
  [/^(===|!==)$/, 'exact'],
  [/^(<|<=|>|>=)$/, 'ordered'],
  [/^(\+|-|\*|\/|\+=|-=|\*=|\/=)$/, 'arithmetic'],
  [/^(&|\||\^|<<|>>|>>>)=?$/, 'bits'],
  [/^(\?\?|ternary)$/, 'joined'],
  [/^(cast|instanceof|if|while|for|condition)$/, 'tested'],
  [/x/, 'unary'],
];

function covering(probes: readonly Probe[]): string[] {
  const seen = new Set<string>();
  return probes.flatMap((p) => {
    const form = what.get(p.line)!.replace(/ .*/, '');
    const keys = [`${form} ${shapeOf(p.org)}`, `${RULES.find(([of]) => of.test(form))?.[1] ?? 'stored'} ${kindsIn(p.line)} ${p.org ? 'refused' : 'compiles'}`];
    const added = keys.filter((key) => !seen.has(key));
    for (const key of added) seen.add(key);
    return added.length ? [p.line] : [];
  });
}

if (values.keep) {
  const kept = covering(usable.filter((p) => p.kind === 'agree'));
  writeFileSync(values.keep, `${[...helpers(), classesOf(set.prefix, [{ stem: group, probes: kept }])].join(BETWEEN)}\n`);
}
