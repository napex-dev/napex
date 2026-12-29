import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { classAnswersTo, report, sourceOf, thinned, type Probe } from './compile-hunt.ts';

type Family = 'modifiers' | 'overrides' | 'platform' | 'interfaces' | 'duplicates' | 'constructors' | 'finals' | 'forward' | 'flow' | 'versions' | 'stores' | 'returns' | 'third';

interface Unit {
  family: Family;
  what: string;
  source: string;
  apiVersion?: string;
}

const MODIFIERS = ['public', 'private', 'protected', 'global', 'virtual', 'abstract', 'override', 'static', 'final', 'transient', 'with sharing', 'without sharing', 'inherited sharing', 'testMethod', 'webservice', '@TestVisible', '@IsTest'];

const units: Unit[] = [];
const add = (family: Family, what: string, source: string, apiVersion?: string) => units.push({ family, what, source, apiVersion });

const cls = (body: string, head = 'public class $') => `${head} {\n${body}\n}`;

const PARENT = 'public virtual class B {}';

interface Target {
  name: string;
  of: (mods: string) => string;
}

const FIRST_TARGETS: Target[] = [
  { name: 'topClass', of: (m) => `${m} class $ {}` },
  { name: 'topInterface', of: (m) => `${m} interface $ {}` },
  { name: 'topEnum', of: (m) => `${m} enum $ { A }` },
  { name: 'method', of: (m) => cls(`  ${m} void f() {}`) },
  { name: 'bodyless', of: (m) => cls(`  ${m} void f();`) },
  { name: 'field', of: (m) => cls(`  ${m} Integer x;`) },
  { name: 'constructor', of: (m) => cls(`  ${m} $() {}`) },
  { name: 'innerClass', of: (m) => cls(`  ${m} class N {}`) },
  { name: 'methodInVirtual', of: (m) => cls(`  ${m} void f() {}`, 'public virtual class $') },
  { name: 'methodInAbstract', of: (m) => cls(`  ${m} void f() {}`, 'public abstract class $') },
  { name: 'bodylessInAbstract', of: (m) => cls(`  ${m} void f();`, 'public abstract class $') },
  { name: 'interfaceMethod', of: (m) => cls(`  ${m} void f();`, 'public interface $') },
  { name: 'parameter', of: (m) => cls(`  void f(${m} Integer x) {}`) },
  { name: 'local', of: (m) => cls(`  void f() {\n    ${m} Integer x = 1;\n  }`) },
];

const SECOND_TARGETS: Target[] = [
  { name: 'topClass', of: (m) => `${m} class $ implements Schedulable {}` },
  { name: 'topInterface', of: (m) => `${m} interface $ {\n  String g(Integer a);\n}` },
  { name: 'topEnum', of: (m) => `${m} enum $ { RED, BLUE }` },
  { name: 'method', of: (m) => cls(`  ${m} String g(Decimal d) { return null; }`, 'global class $') },
  { name: 'bodyless', of: (m) => cls(`  ${m} Account g(Id a);`, 'global class $') },
  { name: 'field', of: (m) => cls(`  ${m} List<Account> items = new List<Account>();`, 'global class $') },
  { name: 'constructor', of: (m) => cls(`  ${m} $(String s) {}`, 'global class $') },
  { name: 'innerClass', of: (m) => cls(`  ${m} class N {}`, 'global class $') },
  { name: 'innerInterface', of: (m) => cls(`  ${m} interface N {}`) },
  { name: 'innerEnum', of: (m) => cls(`  ${m} enum N { A }`) },
  { name: 'property', of: (m) => cls(`  ${m} String p { get; set; }`) },
  { name: 'accessor', of: (m) => cls(`  public String p { ${m} get; set; }`) },
  { name: 'setter', of: (m) => cls(`  global String p { get; ${m} set; }`, 'global class $') },
  { name: 'methodOfInner', of: (m) => cls(`  public virtual class N {\n    ${m} void f() {}\n  }`) },
  { name: 'fieldOfInner', of: (m) => cls(`  public class N {\n    ${m} Date d;\n  }`) },
  { name: 'methodInTest', of: (m) => cls(`  ${m} static void t() {}`, '@IsTest\nprivate class $') },
  { name: 'methodInAbstract', of: (m) => cls(`  ${m} Integer g() { return 1; }`, 'global abstract class $') },
  { name: 'bodylessInAbstract', of: (m) => cls(`  ${m} Integer g();`, 'global abstract class $') },
  { name: 'constructorInAbstract', of: (m) => cls(`  ${m} $() {}`, 'public abstract class $') },
  { name: 'initializer', of: (m) => cls(`  ${m} {\n  }`) },
];

function modifierGrid(targets: Target[], second: boolean) {
  const written = second ? MODIFIERS.map((m) => m.toUpperCase().replace('@ISTEST', '@isTest').replace('@TESTVISIBLE', '@testVisible')) : MODIFIERS;
  for (const t of targets) {
    for (const m of ['', ...written]) add('modifiers', `${t.name} 1`, t.of(m));
    written.forEach((a, i) =>
      written.forEach((b, j) => {
        if (!second || (i * 7 + j * 3 + t.name.length) % 5 === 0) add('modifiers', `${t.name} 2`, t.of(`${a} ${b}`));
      }),
    );
  }
  if (second) {
    const some = ['public', 'private', 'global', 'virtual', 'abstract', 'override', 'static', 'final'];
    for (const t of targets.filter((x) => /method|field|Class|property/i.test(x.name)))
      some.forEach((a, i) => some.forEach((b, j) => some.forEach((c, k) => {
        if (i < j && j < k && (i + j + k) % 3 === 0) add('modifiers', `${t.name} 3`, t.of(`${a} ${b} ${c}`));
      })));
  }
}

function overrides(second: boolean) {
  const accesses = ['', 'public ', 'private ', 'protected ', 'global '];
  const [type, other, narrow, wide] = second ? ['Account', 'Date', 'List<Account>', 'List<SObject>'] : ['Integer', 'String', 'String', 'Object'];
  const outer = second ? 'global class $' : 'public class $';
  const pair = (parent: string, child: string, parentHead = 'public virtual class B', childHead = 'public class S extends B') => cls(`  ${parentHead} {\n    ${parent}\n  }\n  ${childHead} {\n    ${child}\n  }`, outer);
  const body = (t: string) => (t === 'void' ? '{}' : '{ return null; }');
  for (const pa of accesses)
    for (const pm of ['', 'virtual ', 'abstract ', 'override ', 'static ']) {
      const head = pm === 'abstract ' ? 'public abstract class B' : 'public virtual class B';
      const parent = `${pa}${pm}${type} f() ${pm === 'abstract ' ? ';' : body(type)}`;
      for (const ca of accesses)
        for (const cm of ['', 'override ', 'virtual ', 'static ', 'virtual override '])
          if (!second || (accesses.indexOf(pa) + accesses.indexOf(ca) + pm.length + cm.length) % 2 === 0) add('overrides', `${pa}${pm}<${ca}${cm}`, pair(parent, `${ca}${cm}${type} f() ${body(type)}`, head));
    }
  const shapes: [string, string][] = [['same', type], ['other', other], ['narrower', narrow], ['wider', wide], ['void', 'void'], ['object', 'Object']];
  for (const [pn, pr] of shapes)
    for (const [cn, cr] of shapes)
      for (const cm of ['override ', '']) add('overrides', `returns ${pn} ${cn} ${cm}`, pair(`public virtual ${pr} f() ${body(pr)}`, `public ${cm}${cr} f() ${body(cr)}`));
  for (const [pn, pr] of shapes)
    for (const [cn, cr] of shapes) add('overrides', `params ${pn} ${cn}`, pair(`public virtual void f(${pr === 'void' ? '' : `${pr} a`}) {}`, `public override void f(${cr === 'void' ? '' : `${cr} b`}) {}`));
  add('overrides', 'none', pair('', `public override void f() {}`));
  add('overrides', 'no parent', cls(`  public override void f() {}`, outer));
  add('overrides', 'no parent static', cls(`  public static override void f() {}`, outer));
  for (const m of ['toString() { return null; }', 'equals(Object o) { return true; }', 'hashCode() { return 1; }'])
    for (const a of accesses)
      for (const o of ['override ', ''])
        for (const r of ['String', 'Boolean', 'Integer']) add('overrides', `object ${m.split('(')[0]}`, cls(`  ${a}${o}${r} ${m}`, outer));
  add('overrides', 'sealed class', pair(`public virtual void f() {}`, `public override void f() {}`, 'public class B'));
  add('overrides', 'sealed extends', cls(`  public class B {}\n  public class S extends B {}`, outer));
  add('overrides', 'extends interface', cls(`  public interface B {}\n  public class S extends B {}`, outer));
  add('overrides', 'implements class', cls(`  ${PARENT}\n  public class S implements B {}`, outer));
  add('overrides', 'extends enum', cls(`  public enum B { A }\n  public class S extends B {}`, outer));
  add('overrides', 'extends itself', cls(`  public virtual class S extends S {}`, outer));
  add('overrides', 'extends cycle', cls(`  public virtual class A extends B {}\n  public virtual class B extends A {}`, outer));
  add('overrides', 'interface extends class', cls(`  ${PARENT}\n  public interface I extends B {}`, outer));
  add('overrides', 'interface extends interface', cls(`  public interface B { ${type} f(); }\n  public interface I extends B {}\n  public class S implements I {}`, outer));
  add('overrides', 'extends platform', cls(`  public class S extends ${second ? 'String' : 'Integer'} {}`, outer));
  add('overrides', 'extends platform interface', cls(`  public class S extends ${second ? 'Schedulable' : 'Queueable'} {}`, outer));
  add('overrides', 'abstract grandchild lacks', cls(`  public abstract class A { public abstract ${type} f(); }\n  public abstract class B extends A {}\n  public class S extends B {}`, outer));
  add('overrides', 'abstract grandchild has', cls(`  public abstract class A { public abstract ${type} f(); }\n  public abstract class B extends A { public override ${type} f() ${body(type)} }\n  public class S extends B {}`, outer));
  for (const a of accesses)
    for (const ca of accesses)
      for (const o of ['override ', '']) {
        add('overrides', `abstract ${a}<${ca}${o}`, pair(`${a}abstract ${type} f();`, `${ca}${o}${type} f() ${body(type)}`, 'public abstract class B'));
      }
  add('overrides', 'abstract missing', pair(`public abstract ${type} f();`, '', 'public abstract class B'));
  add('overrides', 'abstract two missing', pair(`public abstract ${type} f();\n    public abstract void g(${other} a);`, '', 'public abstract class B'));
  add('overrides', 'abstract new', cls(`  public abstract class B {}\n  void g() {\n    Object o = new B();\n  }`, outer));
  add('overrides', 'interface new', cls(`  public interface B {}\n  void g() {\n    Object o = new B();\n  }`, outer));
  add('overrides', 'enum new', cls(`  public enum B { A }\n  void g() {\n    Object o = new B();\n  }`, outer));
  add('overrides', 'abstract in plain', cls(`  public abstract ${type} f();`, outer));
  add('overrides', 'abstract in virtual', cls(`  public abstract ${type} f();`, second ? 'global virtual class $' : 'public virtual class $'));
  add('overrides', 'abstract with body', cls(`  public abstract void f() {}`, 'public abstract class $'));
  add('overrides', 'no body', cls(`  public ${type} f();`, outer));
  add('overrides', 'super abstract', pair(`public abstract void f();`, `public override void f() { super.f(); }`, 'public abstract class B'));
  add('overrides', 'super missing', pair(``, `public void g() { super.f(); }`));
  add('overrides', 'super private', pair(`private void f() {}`, `public void g() { super.f(); }`));
}

const PLATFORM: Record<string, [string, string, string, string][]> = {
  'Schedulable': [['void', 'execute', 'SchedulableContext c', '']],
  'Queueable': [['void', 'execute', 'QueueableContext c', '']],
  'Comparable': [['Integer', 'compareTo', 'Object o', '']],
  'Iterator<String>': [['Boolean', 'hasNext', '', ''], ['String', 'next', '', '']],
  'Database.Batchable<SObject>': [['Database.QueryLocator', 'start', 'Database.BatchableContext c', ''], ['void', 'execute', 'Database.BatchableContext c, List<SObject> s', ''], ['void', 'finish', 'Database.BatchableContext c', '']],
  'Callable': [['Object', 'call', 'String a, Map<String, Object> m', '']],
  'HttpCalloutMock': [['HttpResponse', 'respond', 'HttpRequest r', '']],
};

const OTHER_PLATFORM: Record<string, [string, string, string, string][]> = {
  'Iterable<Account>': [['Iterator<Account>', 'iterator', '', '']],
  'Comparator<Account>': [['Integer', 'compare', 'Account a, Account b', '']],
  'StubProvider': [['Object', 'handleMethodCall', 'Object a, String b, Type c, List<Type> d, List<String> e, List<Object> f', '']],
  'InstallHandler': [['void', 'onInstall', 'InstallContext c', '']],
  'UninstallHandler': [['void', 'onUninstall', 'UninstallContext c', '']],
  'Finalizer': [['void', 'execute', 'FinalizerContext c', '']],
  'Messaging.InboundEmailHandler': [['Messaging.InboundEmailResult', 'handleInboundEmail', 'Messaging.InboundEmail e, Messaging.InboundEnvelope v', '']],
  'WebServiceMock': [['void', 'doInvoke', 'Object a, Object b, Map<String, Object> c, String d, String e, String f, String g, String h, String i', '']],
  'Database.Batchable<Integer>': [['Iterable<Integer>', 'start', 'Database.BatchableContext c', ''], ['void', 'execute', 'Database.BatchableContext c, List<Integer> s', ''], ['void', 'finish', 'Database.BatchableContext c', '']],
  'System.Schedulable': [['void', 'execute', 'System.SchedulableContext c', '']],
  'Database.Stateful': [],
  'Database.AllowsCallouts': [],
  'Database.RaisesPlatformEvents': [],
};

function platform(table: typeof PLATFORM, second: boolean) {
  const outer = second ? 'global class $' : 'public class $';
  for (const [name, methods] of Object.entries(table)) {
    const written = (access: string, ret: string, m: string, params: string) => `  ${access} ${ret} ${m}(${params}) ${ret === 'void' ? '{}' : '{ return null; }'}`;
    const all = (change: (i: number, parts: [string, string, string, string]) => string | undefined) =>
      methods.map(([ret, m, params], i) => change(i, ['public', ret, m, params]) ?? written('public', ret, m, params)).join('\n');
    const implement = (what: string, body: string, head = outer) => add('platform', what, cls(body, `${head} implements ${name}`));
    implement('nothing', '');
    implement('complete', all(() => undefined));
    implement('nothing abstract', '', 'public abstract class $');
    implement('nothing virtual', '', 'public virtual class $');
    implement('nothing and field', `  Integer a = 'one';`);
    implement('nothing and method', `  void g() {\n    Integer a = 'one';\n  }`);
    add('platform', 'inner', cls(`  public class N implements ${name} {\n  }`, outer));
    add('platform', 'inner complete', cls(`  public class N implements ${name} {\n${all(() => undefined)}\n  }`, outer));
    add('platform', 'interface extends', cls(`  public interface N extends ${name} {}`, outer));
    add('platform', 'private inner', cls(`  private class N implements ${name} {\n${all(() => undefined)}\n  }`, outer));
    add('platform', 'enum', `public enum $ implements ${name} { A }`);
    methods.forEach(([ret, m, params], at) => {
      const change = (what: string, f: (p: [string, string, string, string]) => string) => implement(`${what} ${at}`, all((i, p) => (i === at ? f(p) : undefined)));
      change('missing', () => '');
      for (const access of ['', 'private', 'protected', 'global', 'public static', 'static', 'public virtual', 'public override', '@TestVisible private']) change(`access ${access}`, () => written(access, ret, m, params));
      for (const other of ['void', 'Object', 'Integer', 'String', 'SObject', 'Boolean', 'List<Account>', 'Iterable<SObject>', 'Iterator<Object>', 'Iterable<Account>'])
        if (other !== ret) change(`returns ${other}`, () => written('public', other, m, params));
      change('extra parameter', () => written('public', ret, m, params ? `${params}, Integer z` : 'Integer z'));
      if (params) change('fewer parameters', () => written('public', ret, m, params.split(', ').slice(0, -1).join(', ')));
      params.split(/, (?![^<]*>)/).filter(Boolean).forEach((param, k, list) => {
        for (const other of ['Object', 'String', 'SObject', 'List<Account>', 'List<Object>', 'Map<String, String>', 'Id'])
          change(`param ${k} ${other}`, () => written('public', ret, m, list.map((q, x) => (x === k ? `${other} ${param.split(' ').at(-1)}` : q)).join(', ')));
      });
      change('other name', () => written('public', ret, `${m}2`, params));
      change('capitals', () => written('PUBLIC', ret, m.toUpperCase(), params));
    });
  }
  for (const bare of ['Batchable<SObject>', 'Stateful', 'Database.Schedulable', 'System.Batchable<SObject>', 'InboundEmailHandler', 'Iterator', 'Iterable', 'Database.Batchable', 'Comparator', 'List<String>', 'Exception', 'String', 'SObject', 'Object', 'Nothing', 'Auth.RegistrationHandler', 'Process.Plugin', 'Site.UrlRewriter', 'SandboxPostCopy', 'QueueableContext'])
    add('platform', `named ${bare}`, cls('', `${outer} implements ${bare}`));
  add('platform', 'twice', cls('  public void execute(SchedulableContext c) {}', `${outer} implements Schedulable, Schedulable`));
  add('platform', 'both', cls('  public void execute(SchedulableContext c) {}', `${outer} implements Schedulable, Queueable`));
  add('platform', 'both nothing', cls('', `${outer} implements ${second ? 'Comparable, Queueable' : 'Queueable, Schedulable'}`));
}

function interfaces(second: boolean) {
  const [r, p, other] = second ? ['Account', 'List<Id>', 'Date'] : ['Integer', 'String', 'Boolean'];
  const outer = second ? 'global class $' : 'public class $';
  const one = `public interface I {\n    ${r} f(${p} a);\n  }`;
  const make = (what: string, impl: string, head = 'public class S implements I', decl = one) => add('interfaces', what, cls(`  ${decl}\n  ${head} {\n    ${impl}\n  }`, outer));
  const body = (t: string) => (t === 'void' ? '{}' : '{ return null; }');
  for (const access of ['', 'public ', 'private ', 'protected ', 'global '])
    for (const mod of ['', 'virtual ', 'override ', 'static ', 'abstract ']) make(`access ${access}${mod}`, `${access}${mod}${r} f(${p} a) ${mod === 'abstract ' ? ';' : body(r)}`);
  for (const ret of ['void', 'Object', 'SObject', other, r, 'List<Object>']) make(`returns ${ret}`, `public ${ret} f(${p} a) ${body(ret)}`);
  for (const param of ['Object', other, 'List<Object>', 'Set<Id>', p]) make(`param ${param}`, `public ${r} f(${param} a) ${body(r)}`);
  make('missing', '');
  make('missing abstract', '', 'public abstract class S implements I');
  make('missing virtual', '', 'public virtual class S implements I');
  make('two missing', '', 'public class S implements I', `public interface I {\n    ${r} f(${p} a);\n    void g();\n  }`);
  make('two interfaces', '', 'public class S implements I, J', `${one}\n  public interface J {\n    void g(${other} b);\n  }`);
  make('parent interface', `public void g() {}`, 'public class S implements J', `${one}\n  public interface J extends I {\n    void g();\n  }`);
  make('redeclared', `public ${r} f(${p} a) ${body(r)}`, 'public class S implements J', `${one}\n  public interface J extends I {\n    ${r} f(${p} a);\n  }`);
  make('redeclared other return', `public ${r} f(${p} a) ${body(r)}`, 'public class S implements J', `${one}\n  public interface J extends I {\n    ${other} f(${p} a);\n  }`);
  make('conflicting', `public ${r} f(${p} a) ${body(r)}`, 'public class S implements I, J', `${one}\n  public interface J {\n    ${other} f(${p} a);\n  }`);
  make('duplicate in interface', '', 'public class S', `public interface I {\n    ${r} f(${p} a);\n    ${r} f(${p} b);\n  }`);
  make('overload in interface', `public ${r} f(${p} a) ${body(r)}`, 'public class S implements I', `public interface I {\n    ${r} f(${p} a);\n    ${r} f(${other} b);\n  }`);
  for (const parent of ['public ', '', 'private ', 'protected ', 'public virtual ', 'public static '])
    add('interfaces', `inherited ${parent}`, cls(`  ${one}\n  public virtual class B {\n    ${parent}${r} f(${p} a) ${body(r)}\n  }\n  public class S extends B implements I {}`, outer));
  add('interfaces', 'from abstract parent', cls(`  ${one}\n  public abstract class B implements I {}\n  public class S extends B {}`, outer));
  add('interfaces', 'from abstract parent done', cls(`  ${one}\n  public abstract class B implements I {}\n  public class S extends B {\n    public ${r} f(${p} a) ${body(r)}\n  }`, outer));
  for (const signature of ['String toString()', 'Boolean equals(Object o)', 'Integer hashCode()', 'Integer toString()', 'Boolean equals(String o)', 'String hashCode()'])
    for (const version of [undefined, '57.0'])
      for (const impl of ['', `public ${signature} { return null; }`, `${signature} { return null; }`]) add('interfaces', `object ${signature}`, cls(`  public interface I {\n    ${signature};\n    void v();\n  }\n  public class S implements I {\n    public void v() {}\n    ${impl}\n  }`, outer), version);
  add('interfaces', 'field', cls(`  public interface I {\n    Integer x;\n  }`, outer));
  add('interfaces', 'body', cls(`  public interface I {\n    void f() {}\n  }`, outer));
  add('interfaces', 'constructor', cls(`  public interface I {\n    I();\n  }`, outer));
  add('interfaces', 'inner type', cls(`  public interface I {\n    class N {}\n  }`, outer));
  add('interfaces', 'implements twice', cls(`  ${one}\n  public class S implements I, I {\n    public ${r} f(${p} a) ${body(r)}\n  }`, outer));
  add('interfaces', 'extends itself', cls(`  public interface I extends I {}`, outer));
  add('interfaces', 'extends two', cls(`  public interface A {}\n  public interface B {}\n  public interface I extends A, B {}`, outer));
}

function duplicates(second: boolean) {
  const [a, b] = second ? ['Date', 'List<Account>'] : ['Integer', 'String'];
  const outer = second ? 'global class $' : 'public class $';
  const one = (what: string, body: string, head = outer) => add('duplicates', what, cls(body, head));
  const members: Record<string, (name: string, mods: string) => string> = {
    field: (n, m) => `  ${m}${a} ${n};`,
    property: (n, m) => `  ${m}${b} ${n} { get; set; }`,
    method: (n, m) => `  ${m}void ${n}() {}`,
    innerClass: (n) => `  public class ${n} {}`,
    innerEnum: (n) => `  public enum ${n} { A }`,
    innerInterface: (n) => `  public interface ${n} {}`,
  };
  for (const [an, first] of Object.entries(members))
    for (const [bn, then] of Object.entries(members))
      for (const [mods, other] of [['', ''], ['static ', ''], ['', 'static '], ['static ', 'static ']] as const)
        for (const name of ['x', 'X']) {
          if ((mods + other && /inner/.test(an + bn) && !(mods && !other)) || (name === 'X' && mods !== other)) continue;
          one(`${an} ${bn} ${mods}/${other}`, `${first('x', mods)}\n${then(name, other)}`);
        }
  const types = [a, b, 'Integer', 'Object', 'SObject', 'Account', 'List<Integer>', 'List<String>', 'Set<Integer>', 'Set<String>', 'Map<Id, Account>', 'Map<Id, SObject>', 'Iterable<Integer>', 'Iterable<Object>', 'Iterator<String>', 'Iterator<Object>', 'Integer[]', 'System.Integer', 'Schema.Account', 'Database.Batchable<SObject>', 'Database.Batchable<Account>', 'Comparator<String>', 'Comparator<Integer>'];
  types.forEach((x, i) =>
    types.forEach((y, j) => {
      if (j >= i && (i === j || /[<\[.]/.test(x + y)) && (x.split('<')[0]!.replace(/.*\./, '') === y.split('<')[0]!.replace(/.*\./, '') || /\[\]|System|Schema/.test(x + y)))
        one(`params ${x} ${y}`, `  static void f(${x} v) {}\n  static void f(${y} w) {}`);
    }),
  );
  for (const [m, n] of [['', ''], ['static ', ''], ['', 'static '], ['public ', 'private '], ['virtual ', '']] as const)
    for (const [r, s] of [['void', 'void'], ['void', a], [a, b]] as const) {
      const body = (t: string) => (t === 'void' ? '{}' : '{ return null; }');
      one(`methods ${m}${r} ${n}${s}`, `  ${m}${r} f(${a} v) ${body(r)}\n  ${n}${s} F(${a} w) ${body(s)}`);
      one(`methods none ${m}${r} ${n}${s}`, `  ${m}${r} f() ${body(r)}\n  ${n}${s} f() ${body(s)}`);
    }
  one('methods three', `  void f() {}\n  void f() {}\n  void f() {}`);
  one('methods two pairs', `  void f() {}\n  void g() {}\n  void g() {}\n  void f() {}`);
  one('constructors', `  $() {}\n  $() {}`);
  one('constructors params', `  $(${a} v) {}\n  $(${a} w) {}`);
  one('constructors access', `  public $(${b} v) {}\n  private $(${b} v) {}`);
  one('constructors different', `  $(${a} v) {}\n  $(${b} v) {}`);
  one('method named as class', `  void $() {}`);
  one('field named as class', `  ${a} $;`);
  one('property named as class', `  ${a} $ { get; set; }`);
  one('inner named as class', `  public class $ {}`);
  one('inner enum named as class', `  public enum $ { A }`);
  one('constant twice', `  public enum E { A, B, A }`);
  one('constant twice capitals', `  public enum E { A, a }`);
  add('duplicates', 'top constant twice', `public enum $ { A, B, b }`);
  one('inner twice', `  public class N {}\n  public class N {}`);
  one('inner twice other', `  public class N {}\n  public enum n { A }`);
  one('inner in inner', `  public class N {\n    public class M {}\n  }`);
  one('inner of inner twice', `  public class N {\n    ${a} x;\n    ${a} x;\n  }`);
  one('inner method twice', `  public class N {\n    void f() {}\n    void f() {}\n  }`);
  one('params same', `  void f(${a} x, ${b} x) {}`);
  one('params capitals', `  void f(${a} x, ${a} X) {}`);
  one('ctor params same', `  $(${a} x, ${a} x) {}`);
  one('interface params same', `  public interface I {\n    void f(${a} x, ${a} x);\n  }`);
  const inBody = (what: string, statements: string, params = '', fields = '') => one(`local ${what}`, `${fields}  void f(${params}) {\n${statements}\n  }`);
  inBody('twice', `    ${a} x;\n    ${a} x;`);
  inBody('capitals', `    ${a} x;\n    ${b} X;`);
  inBody('one statement', `    ${a} x, x;`);
  inBody('param', `    ${a} x;`, `${a} x`);
  inBody('param nested', `    {\n      ${a} x;\n    }`, `${a} x`);
  inBody('nested', `    ${a} x;\n    {\n      ${a} x;\n    }`);
  inBody('if nested', `    ${a} x;\n    if (true) {\n      ${a} x;\n    }`);
  inBody('siblings', `    {\n      ${a} x;\n    }\n    {\n      ${a} x;\n    }`);
  inBody('after block', `    {\n      ${a} x;\n    }\n    ${a} x;`);
  inBody('for after', `    ${a} x;\n    for (Integer x = 0; x < 1; x++) {}`);
  inBody('for body', `    for (Integer i = 0; i < 1; i++) {\n      ${a} i;\n    }`);
  inBody('for twice', `    for (Integer i = 0; i < 1; i++) {}\n    for (Integer i = 0; i < 1; i++) {}`);
  inBody('foreach', `    ${a} x;\n    for (Integer x : new List<Integer>()) {}`);
  inBody('foreach body', `    for (Integer x : new List<Integer>()) {\n      ${a} x;\n    }`);
  inBody('foreach param', `    for (Integer x : new List<Integer>()) {}`, `${a} x`);
  inBody('catch', `    ${a} e;\n    try {} catch (Exception e) {}`);
  inBody('catch param', `    try {} catch (Exception e) {}`, `${a} e`);
  inBody('catch body', `    try {} catch (Exception e) {\n      ${a} e;\n    }`);
  inBody('catch twice', `    try {} catch (Exception e) {}\n    try {} catch (Exception e) {}`);
  inBody('try then', `    try {\n      ${a} x;\n    } catch (Exception e) {\n      ${a} x;\n    }`);
  inBody('field', `    ${a} x;`, '', `  ${a} x;\n`);
  inBody('switch', `    ${a} x;\n    switch on new Account() {\n      when Account x {}\n    }`);
  one('setter value', `  public ${a} p {\n    get;\n    set {\n      ${a} value;\n    }\n  }`);
  one('catch same type twice', `  void f() {\n    try {} catch (DmlException e) {} catch (DmlException d) {}\n  }`);
  one('catch after base', `  void f() {\n    try {} catch (Exception e) {} catch (DmlException d) {}\n  }`);
  one('two getters', `  public ${a} p { get; get; }`);
  one('two setters', `  public ${a} p { set; set; }`);
}

function constructors(second: boolean) {
  const a = second ? 'Date' : 'Integer';
  const outer = second ? 'global class $' : 'public class $';
  const one = (what: string, body: string, head = outer) => add('constructors', what, cls(body, head));
  for (const call of ['this', 'super']) {
    const parent = `  public virtual class B {\n    public B() {}\n    public B(${a} v) {}\n  }\n`;
    const sub = (what: string, members: string) => one(`${call} ${what}`, `${parent}  public class S extends B {\n${members}\n  }`);
    const args = call === 'this' ? `null, null` : `null`;
    const other = `    S(${a} v, ${a} w) {}\n`;
    sub('first', `${other}    S() {\n      ${call}(${args});\n    }`);
    sub('second', `${other}    S() {\n      ${a} x;\n      ${call}(${args});\n    }`);
    sub('twice', `${other}    S() {\n      ${call}(${args});\n      ${call}(${args});\n    }`);
    sub('in block', `${other}    S() {\n      {\n        ${call}(${args});\n      }\n    }`);
    sub('in if', `${other}    S() {\n      if (true) {\n        ${call}(${args});\n      }\n    }`);
    sub('in method', `${other}    void f() {\n      ${call}(${args});\n    }`);
    sub('wrong args', `${other}    S() {\n      ${call}('a', 'b', 'c');\n    }`);
    sub('value', `${other}    S() {\n      Object o = ${call}(${args});\n    }`);
  }
  one('this itself', `  $() {\n    this();\n  }`);
  one('this cycle', `  $() {\n    this(1);\n  }\n  $(Integer i) {\n    this();\n  }`);
  one('this missing', `  $() {\n    this(1);\n  }`);
  one('super no parent', `  $() {\n    super();\n  }`);
  one('super no parent args', `  $(${a} v) {\n    super(v);\n  }`);
  one('wrong name', `  public Other() {}`);
  one('wrong name args', `  public Other(${a} v) {}`);
  one('wrong name inner', `  public class N {\n    public $() {}\n  }`);
  one('enum constructor', `  public enum E {\n    A;\n  }\n  void f() {\n    E e = new E();\n  }`);
  one('return value', `  $() {\n    return 1;\n  }`);
  one('return bare', `  $() {\n    return;\n  }`);
  for (const access of ['private ', 'protected ', '', 'public ']) {
    one(`${access}constructor from sibling`, `  public virtual class B {\n    ${access}B() {}\n  }\n  public class S {\n    Object o = new B();\n  }`);
    one(`${access}constructor from subclass`, `  public virtual class B {\n    ${access}B() {}\n  }\n  public class S extends B {}`);
  }
  one('parent without default', `  public virtual class B {\n    public B(${a} v) {}\n  }\n  public class S extends B {}`);
  one('parent without default ctor', `  public virtual class B {\n    public B(${a} v) {}\n  }\n  public class S extends B {\n    S() {}\n  }`);
  one('parent without default this', `  public virtual class B {\n    public B(${a} v) {}\n  }\n  public class S extends B {\n    S() {\n      this(null);\n    }\n    S(${a} v) {\n      super(v);\n    }\n  }`);
  one('no such constructor', `  public class N {\n    N(${a} v) {}\n  }\n  Object o = new N();`);
  one('no constructor args', `  public class N {}\n  Object o = new N(1);`);
}

function finals(second: boolean) {
  const [t, v, w] = second ? ['String', `'a'`, `'b'`] : ['Integer', '1', '2'];
  const outer = second ? 'global class $' : 'public class $';
  const one = (what: string, body: string) => add('finals', what, cls(body, outer));
  const writes: [string, (name: string) => string][] = [
    ['assign', (n) => `${n} = ${w};`],
    ['this', (n) => `this.${n} = ${w};`],
    ['compound', (n) => `${n} += ${w};`],
    ['increment', (n) => `${n}++;`],
    ['decrement', (n) => `--${n};`],
  ];
  const places: [string, (s: string) => string][] = [
    ['method', (s) => `  void f() {\n    ${s}\n  }`],
    ['static method', (s) => `  static void f() {\n    ${s}\n  }`],
    ['constructor', (s) => `  $() {\n    ${s}\n  }`],
    ['init', (s) => `  {\n    ${s}\n  }`],
    ['static init', (s) => `  static {\n    ${s}\n  }`],
    ['getter', (s) => `  Integer p {\n    get {\n      ${s}\n      return 1;\n    }\n  }`],
    ['inner', (s) => `  public class N {\n    void f(\$ o) {\n      ${s.replace('this.', 'o.')}\n    }\n  }`],
  ];
  for (const [wn, write] of writes)
    for (const [pn, place] of places)
      for (const mods of ['', 'static '])
        for (const init of ['', ` = ${v}`]) {
          if ((wn === 'this' && (mods || pn.startsWith('static'))) || (!mods && pn.startsWith('static'))) continue;
          if (t === 'String' && (wn === 'increment' || wn === 'decrement') && pn !== 'method') continue;
          one(`field ${wn} ${pn} ${mods}${init}`, `  ${mods}final ${t} x${init};\n${place(write('x'))}`);
        }
  for (const [wn, write] of writes.filter(([n]) => n !== 'this')) {
    one(`local ${wn}`, `  void f() {\n    final ${t} x = ${v};\n    ${write('x')}\n  }`);
    one(`local unset ${wn}`, `  void f() {\n    final ${t} x;\n    ${write('x')}\n  }`);
    one(`param ${wn}`, `  void f(final ${t} x) {\n    ${write('x')}\n  }`);
    one(`ctor param ${wn}`, `  $(final ${t} x) {\n    ${write('x')}\n  }`);
  }
  one('local never set', `  void f() {\n    final ${t} x;\n  }`);
  one('field never set', `  final ${t} x;`);
  one('static never set', `  static final ${t} x;`);
  one('other instance', `  final ${t} x;\n  $() {\n    $ o = null;\n    o.x = ${w};\n  }`);
  one('outer static', `  static final ${t} x;\n  public class N {\n    void f() {\n      \$.x = ${w};\n    }\n  }`);
  one('qualified static init', `  static final ${t} x;\n  static {\n    \$.x = ${w};\n  }`);
  one('subclass', `  public virtual class B {\n    public final ${t} x;\n  }\n  public class S extends B {\n    S() {\n      x = ${w};\n    }\n  }`);
  one('final list element', `  final List<${t}> x = new List<${t}>{ ${v} };\n  void f() {\n    x[0] = ${w};\n    x.clear();\n  }`);
  one('final loop', `  void f() {\n    for (final ${t} x : new List<${t}>()) {}\n  }`);
  one('final loop assign', `  void f() {\n    for (final ${t} x : new List<${t}>()) {\n      x = ${w};\n    }\n  }`);
  one('final catch', `  void f() {\n    try {} catch (final Exception e) {}\n  }`);
  one('final twice', `  final final ${t} x;`);
}

function forward(second: boolean) {
  const [t, text, read] = second ? ['Decimal', '12.5', '.intValue()'] : ['Integer', `'0123'`, '.length()'];
  const source = second ? 'Decimal' : 'String';
  const outer = second ? 'global class $' : 'public class $';
  const uses: [string, (mods: string) => string][] = [
    ['plain', () => `b`],
    ['method', () => `b${read}`],
    ['qualified', () => `\$.b`],
    ['qualified method', () => `\$.b${read}`],
    ['this', () => `this.b`],
    ['argument', () => `String.valueOf(b)`],
    ['concat', () => `'' + b`],
    ['itself', () => `a`],
  ];
  for (const version of [undefined, '56.0', '57.0'])
    for (const [un, use] of uses)
      for (const [am, bm] of [['static ', 'static '], ['', ''], ['', 'static '], ['static ', ''], ['static final ', 'static final ']] as const) {
        if (version && second && am !== bm) continue;
        const declared = /concat|argument/.test(un) ? 'String' : /method/.test(un) ? 'Integer' : source;
        add('forward', `${un} ${am}/${bm}${version ?? ''}`, cls(`  ${am}${declared === 'Integer' && second ? 'Integer' : declared} a = ${use(am)};\n  ${bm}${source} b = ${text};`, outer), version);
      }
  const one = (what: string, body: string) => add('forward', what, cls(body, outer));
  one('method call', `  static ${source} a = f();\n  static ${source} b = ${text};\n  static ${source} f() {\n    return b;\n  }`);
  one('static block before', `  static {\n    ${source} x = b;\n  }\n  static ${source} b = ${text};`);
  one('block before', `  {\n    ${source} x = b;\n  }\n  ${source} b = ${text};`);
  one('assign before', `  static {\n    b = ${text};\n  }\n  static ${source} b;`);
  one('method before', `  static ${source} f() {\n    return b;\n  }\n  static ${source} b = ${text};`);
  one('property before', `  static ${source} a = b;\n  static ${source} b { get; set; }`);
  one('property getter', `  static ${source} a { get { return b; } }\n  static ${source} b = ${text};`);
  one('uninitialized later', `  static ${source} a = b;\n  static ${source} b;`);
  one('inner reads later', `  public class N {\n    ${source} a = b;\n  }\n  static ${source} b = ${text};`);
  one('enum later', `  Object a = E.A;\n  enum E { A }`);
  one('class later', `  Object a = new N();\n  class N {}`);
  one('lambda', `  static List<${source}> a = new List<${source}>{ b };\n  static ${source} b = ${text};`);
  one('soql', `  static List<Account> a = [SELECT Id FROM Account WHERE Name = :b];\n  static String b = 'a';`);
  one('local before', `  void f() {\n    ${source} x = y;\n    ${source} y = ${text};\n  }`);
  one('local itself', `  void f() {\n    ${source} x = x;\n  }`);
  one('local outside block', `  void f() {\n    {\n      ${source} y = ${text};\n    }\n    ${source} x = y;\n  }`);
  one('loop after', `  void f() {\n    for (Integer i = 0; i < 1; i++) {}\n    Integer x = i;\n  }`);
}

type Shape = (a: string, b: string) => string;

const LEAVES: Record<string, string> = { value: 'return V;', bare: 'return;', throw: 'throw new MathException();', none: 'n++;', nothing: '', break: 'break;', continue: 'continue;' };

const SHAPES: Record<string, Shape> = {
  ifOnly: (a) => `if (n > 0) { ${a} }`,
  ifElse: (a, b) => `if (n > 0) { ${a} } else { ${b} }`,
  elseIf: (a, b) => `if (n > 0) { ${a} } else if (n < 0) { ${b} }`,
  ifTrue: (a) => `if (true) { ${a} }`,
  whileTrue: (a) => `while (true) { ${a} }`,
  whileCond: (a) => `while (n > 0) { ${a} }`,
  doWhile: (a) => `do { ${a} } while (n > 0);`,
  doTrue: (a) => `do { ${a} } while (true);`,
  forEver: (a) => `for (;;) { ${a} }`,
  forCount: (a) => `for (Integer i = 0; i < 1; i++) { ${a} }`,
  forEach: (a) => `for (Integer i : new List<Integer>()) { ${a} }`,
  block: (a) => `{ ${a} }`,
  tryCatch: (a, b) => `try { ${a} } catch (Exception e) { ${b} }`,
  tryFinally: (a, b) => `try { ${a} } finally { ${b} }`,
  tryTwo: (a, b) => `try { ${a} } catch (DmlException e) { ${b} } catch (Exception e) { ${a} }`,
  switchElse: (a, b) => `switch on n { when 1 { ${a} } when else { ${b} } }`,
  switchNoElse: (a, b) => `switch on n { when 1 { ${a} } when 2 { ${b} } }`,
  runAs: (a) => `System.runAs(new User()) { ${a} }`,
};

const OUTER_SHAPES: Record<string, Shape> = {
  inIf: (a, b) => `if (n > 1) {\n      ${a}\n    } else {\n      ${b}\n    }`,
  inWhile: (a) => `while (n > 1) {\n      ${a}\n    }`,
  inForever: (a) => `while (true) {\n      ${a}\n    }`,
  inTry: (a, b) => `try {\n      ${a}\n    } catch (Exception x) {\n      ${b}\n    }`,
  inSwitch: (a, b) => `switch on n {\n      when 3 {\n        ${a}\n      }\n      when else {\n        ${b}\n      }\n    }`,
  inDo: (a) => `do {\n      ${a}\n    } while (false);`,
  inFinally: (a, b) => `try {\n      ${b}\n    } finally {\n      ${a}\n    }`,
};

function flow(second: boolean) {
  const [type, value] = second ? ['String', `'a'`] : ['Integer', '1'];
  const outer = second ? 'global class $' : 'public class $';
  const leaf = (name: string) => LEAVES[name]!.replace('V', value);
  const method = (what: string, ret: string, body: string) => add('flow', what, cls(`  ${ret} f(Integer n) {\n    ${body}\n  }`, outer));
  const after: [string, string][] = [['', ''], ['return', `\n    return ${value};`], ['statement', '\n    n++;']];
  const names = ['value', 'throw', 'none', 'break', 'continue', 'bare'];
  for (const [sn, shape] of Object.entries(SHAPES))
    for (const a of names)
      for (const b of shape.length > 1 ? names : ['none']) {
        const looped = /while|do|for/i.test(sn);
        if ((!looped && /break|continue/.test(a + b)) || a === 'bare' || b === 'bare') continue;
        const inner = shape(leaf(a), leaf(b));
        for (const [an, rest] of after) {
          if (!second && an !== 'statement') method(`${sn} ${a} ${b} ${an}`, type, inner + rest);
          if (second && an !== 'return') method(`${sn} ${a} ${b} ${an}`, an === 'statement' ? 'void' : type, (an === 'statement' ? inner.replace(/return '?a?1?'?;/g, 'return;') : inner) + rest);
        }
      }
  const inners = ['ifElse', 'whileTrue', 'tryCatch', 'switchElse', 'ifOnly', 'doWhile', 'forEver', 'tryFinally'];
  const ends = ['value', 'throw', 'none', 'break'];
  for (const [on, around] of Object.entries(OUTER_SHAPES))
    for (const sn of inners)
      for (const a of ends)
        for (const b of ['value', 'none']) {
          const shape = SHAPES[sn]!;
          const looped = /While|Forever|Do$/.test(on) || /while|for/i.test(sn);
          if (!looped && a === 'break') continue;
          const wrapped = around(shape(leaf(a), leaf(b)), around.length > 1 ? leaf(b) : '');
          method(`${on} ${sn} ${a} ${b}`, second && a === 'none' ? type : type, wrapped);
        }
  for (const a of ['value', 'bare', 'throw', 'break', 'continue'])
    for (const then of ['n++;', 'return V;', ';', 'Integer q;', 'if (n > 0) {}', '{}', 'throw new MathException();', 'break;'])
      for (const where of ['method', 'loop', 'block', 'switch']) {
        if (where !== 'loop' && /break|continue/.test(a)) continue;
        const pair = `${leaf(a)}\n      ${then.replace('V', value)}`;
        const body = where === 'method' ? pair : where === 'loop' ? `while (n > 0) {\n      ${pair}\n    }` : where === 'block' ? `{\n      ${pair}\n    }` : `switch on n {\n      when 1 {\n      ${pair}\n      }\n    }`;
        method(`after ${a} ${then} ${where}`, a === 'bare' ? 'void' : type, a === 'bare' ? body.replace(`return ${value};`, 'return;') : body);
      }
  for (const [what, body] of [['empty', ''], ['comment', '// nothing'], ['two dead', `return ${value};\n    n++;\n    n++;`], ['break outside', 'break;'], ['continue outside', 'continue;'], ['break in switch', `switch on n {\n      when 1 {\n        break;\n      }\n    }`], ['break in if', 'if (true) {\n      break;\n    }']] as const) {
    method(what, type, body);
    method(`${what} void`, 'void', body);
  }
  const one = (what: string, body: string) => add('flow', what, cls(body, outer));
  one('getter empty', `  public ${type} p {\n    get {}\n  }`);
  one('getter if', `  public ${type} p {\n    get {\n      if (true) {\n        return ${value};\n      }\n    }\n  }`);
  one('getter bare', `  public ${type} p {\n    get {\n      return;\n    }\n  }`);
  one('getter dead', `  public ${type} p {\n    get {\n      return ${value};\n      return ${value};\n    }\n  }`);
  one('setter value', `  public ${type} p {\n    set {\n      return ${value};\n    }\n  }`);
  one('static init throw', `  static {\n    throw new MathException();\n  }`);
  one('static init dead', `  static {\n    throw new MathException();\n    Integer x;\n  }`);
  one('static init return', `  static {\n    return;\n  }`);
  one('constructor dead', `  $() {\n    return;\n    Integer x;\n  }`);
  one('two missing', `  ${type} f() {}\n  ${type} g() {}`);
  one('value for value', `  ${type} f() {\n    return;\n  }`);
  one('void value', `  void f() {\n    return ${value};\n  }`);
}

const VERSIONS = ['20.0', '21.0', '25.0', '26.0', '27.0', '28.0', '29.0', '30.0', '40.0', '41.0', '42.0', '43.0', '44.0', '45.0', '50.0', '53.0', '55.0', '58.0', '59.0', '60.0', '61.0', '62.0', '63.0', '64.0', '65.0', '66.0', '67.0'];

const OLD_AND_NEW: [string, string][] = [
  ['abstract no scope', cls('  abstract void f();', 'public abstract class $')],
  ['override no scope', cls('  public virtual class B {\n    public virtual void f() {}\n  }\n  public class S extends B {\n    override void f() {}\n  }')],
  ['override private', cls('  public virtual class B {\n    public virtual void f() {}\n  }\n  public class S extends B {\n    private override void f() {}\n  }')],
  ['override protected of public', cls('  public virtual class B {\n    public virtual void f() {}\n  }\n  public class S extends B {\n    protected override void f() {}\n  }')],
  ['override nothing', cls('  public override void f() {}')],
  ['no override keyword', cls('  public virtual class B {\n    public virtual void f() {}\n  }\n  public class S extends B {\n    public void f() {}\n  }')],
  ['non virtual', cls('  public virtual class B {\n    public void f() {}\n  }\n  public class S extends B {\n    public void f() {}\n  }')],
  ['protected in plain', cls('  protected void f() {}')],
  ['global in public', cls('  global void f() {}')],
  ['bare top', 'class $ {}'],
  ['testMethod instance', cls('  testMethod void f() {}')],
  ['IsTest virtual', '@IsTest\npublic virtual class $ {}'],
  ['bodyless', cls('  public void f();')],
  ['duplicate', cls('  public public void f() {}')],
  ['inner static', cls('  public class N {\n    static void f() {}\n  }')],
  ['narrow interface', cls('  void execute(SchedulableContext c) {}', 'public class $ implements Schedulable')],
  ['static interface', cls('  public static void execute(SchedulableContext c) {}', 'public class $ implements Schedulable')],
  ['missing interface', cls('', 'public class $ implements Schedulable')],
  ['final in method', cls('  final Integer x = 1;\n  void f() {\n    x = 2;\n  }')],
  ['unreachable', cls('  void f() {\n    return;\n    Integer x;\n  }')],
  ['missing return', cls('  Integer f() {\n  }')],
  ['return in one branch', cls('  Integer f(Integer n) {\n    if (n > 0) {\n      return 1;\n    }\n  }')],
  ['duplicate field', cls('  Integer x;\n  Integer x;')],
  ['duplicate variable', cls('  void f() {\n    Integer x;\n    {\n      Integer x;\n    }\n  }')],
  ['forward', cls('  static Integer a = b.length();\n  static String b = \'x\';')],
  ['super late', cls('  public virtual class B {}\n  public class S extends B {\n    S() {\n      Integer x;\n      super();\n    }\n  }')],
];

function versions(second: boolean) {
  for (const [what, source] of OLD_AND_NEW) for (const version of VERSIONS) if (!second) add('versions', what, source, version);
}

const MEMBERS: [string, string][] = [
  ['field', 'final Integer x;'],
  ['auto property', 'final Integer x { get; set; }'],
  ['read only auto', 'final Integer x { get; private set; }'],
  ['get only', 'final Integer x { get; }'],
  ['getter body', 'final Integer x { get { return 1; } set; }'],
  ['plain property', 'Integer x { get; set; }'],
  ['plain get only', 'Integer x { get; }'],
  ['plain getter only', 'Integer x { get { return 1; } }'],
  ['plain set only', 'Integer x { set; }'],
];

const STORES: [string, string][] = [
  ['name', 'x = 2;'],
  ['qualified', '$.x = 2;'],
  ['compound', 'x += 2;'],
  ['increment', 'x++;'],
];

function stores() {
  for (const isStatic of [false, true]) {
    const mod = isStatic ? 'static ' : '';
    for (const [member, declared] of MEMBERS) {
      for (const [form, store] of [...STORES, ...(isStatic ? [] : [['this', 'this.x = 2;'] as [string, string]])]) {
        if (!isStatic && form === 'qualified') continue;
        const x = `  public ${mod}${declared}`;
        const sites: [string, string][] = [
          ['method', `  public ${mod}void f() {\n    ${store}\n  }`],
          ['constructor', `  public $() {\n    ${store}\n  }`],
          ['init block', `  ${mod}{\n    ${store}\n  }`],
          ['other getter', `  public ${mod}Integer y {\n    get {\n      ${store}\n      return 1;\n    }\n  }`],
          ['other setter', `  public ${mod}Integer y {\n    get;\n    set {\n      ${store}\n    }\n  }`],
        ];
        for (const [site, code] of sites) add('stores', `${mod}${member} ${form} in ${site}`, cls(`${x}\n${code}`));
      }
      if (member === 'field') continue;
      for (const [form, store] of [...STORES, ...(isStatic ? [] : [['this', 'this.x = 2;'] as [string, string]])]) {
        if (!isStatic && form === 'qualified') continue;
        add('stores', `${mod}${member} ${form} in own getter`, cls(`  public ${mod}final Integer x {\n    get {\n      ${store}\n      return x;\n    }\n    set;\n  }`));
        add('stores', `${mod}${member} ${form} in own private set`, cls(`  public ${mod}final Integer x {\n    get {\n      ${store}\n      return x;\n    }\n    private set;\n  }`));
        add('stores', `${mod}${member} ${form} in own setter`, cls(`  public ${mod}final Integer x {\n    get;\n    set {\n      ${store}\n    }\n  }`));
        add('stores', `${mod}${member} ${form} in own only getter`, cls(`  public ${mod}final Integer x {\n    get {\n      ${store}\n      return x;\n    }\n  }`));
      }
    }
  }
  for (const x of ['public final Integer x { get; set; }', 'public final Integer x;', 'public static final Integer x { get; set; }']) {
    for (const [site, source] of [
      ['getter of another class', `public class N {\n    public Integer y {\n      get {\n        o.x = 2;\n        return 1;\n      }\n    }\n    $ o;\n  }`],
      ['method of inner class', `public class N {\n    public void f($ o) {\n      o.x = 2;\n    }\n  }`],
      ['constructor of inner class', `public class N {\n    public N($ o) {\n      o.x = 2;\n    }\n  }`],
      ['static method on object', `public static void f($ o) {\n    o.x = 2;\n  }`],
      ['getter on object', `public Integer y {\n    get {\n      $ o = new $();\n      o.x = 2;\n      return 1;\n    }\n  }`],
    ] as const) add('stores', `${x} stored by ${site}`, cls(`  ${x}\n  ${source}`));
  }
  const lazy = (type: string, value: string) => cls(`  public final ${type} x {\n    get {\n      if (x == null) {\n        x = ${value};\n      }\n      return x;\n    }\n    private set;\n  }`);
  add('stores', 'lazy boolean', lazy('Boolean', 'false'));
  add('stores', 'lazy set', lazy('Set<String>', 'new Set<String>()'));
  add('stores', 'store in block of getter', cls('  public final Integer x {\n    get {\n      try {\n        for (Integer i = 0; i < 1; i++) {\n          x = i;\n        }\n      } finally {\n        x = 3;\n      }\n      return x;\n    }\n  }'));
  for (const [name, x] of [['field', 'public final Integer x;'], ['property', 'public final Integer x { get; set; }']] as const) {
    const base = `  public virtual class B {\n    ${x}\n  }`;
    const own = `  ${x}`;
    for (const [site, source] of [
      ['subclass method', `${base}\n  public class S extends B {\n    void f() {\n      x = 2;\n    }\n  }`],
      ['subclass constructor', `${base}\n  public class S extends B {\n    S() {\n      x = 2;\n    }\n  }`],
      ['subclass block', `${base}\n  public class S extends B {\n    {\n      x = 2;\n    }\n  }`],
      ['other object', `${own}\n  void f($ o) {\n    o.x = 2;\n  }`],
      ['other object constructor', `${own}\n  $($ o) {\n    o.x = 2;\n  }`],
      ['inner class', `${own}\n  public class N {\n    void f($ o) {\n      o.x = 2;\n    }\n  }`],
      ['outer class', `${base}\n  void f(B b) {\n    b.x = 2;\n  }`],
      ['local of the same name', `${own}\n  void f() {\n    Integer x;\n    x = 2;\n  }`],
      ['parameter of the same name', `${own}\n  void f(Integer x) {\n    x = 2;\n  }`],
      ['final local', '  void f() {\n    final Integer a = 1;\n    a = 2;\n  }'],
      ['final local unset', '  void f() {\n    final Integer a;\n    a = 2;\n  }'],
      ['final parameter', '  void f(final Integer a) {\n    a = 2;\n  }'],
    ] as const) add('stores', `${name} stored by ${site}`, cls(source));
  }
}

const INNER = [
  'public interface I {}',
  'public interface J extends I {}',
  'public virtual class P implements I {}',
  'public class K extends P {}',
  'public class Other {}',
  'public enum E { A }',
  'public class BadException extends Exception {}',
];

const RETURNS = [
  'Object', 'SObject', 'Account', 'Contact', 'List<Object>', 'List<SObject>', 'List<Account>', 'List<I>', 'List<P>', 'List<K>', 'List<String>', 'List<Id>', 'Set<SObject>', 'Set<Account>', 'Set<Object>',
  'Map<Id, SObject>', 'Map<Id, Account>', 'Map<String, Object>', 'Map<String, String>', 'Iterable<SObject>', 'Iterable<Account>', 'Iterable<Object>', 'Iterator<Account>', 'Iterator<Object>', 'Database.QueryLocator',
  'I', 'J', 'P', 'K', 'Other', 'E', 'Exception', 'DmlException', 'BadException', 'String', 'Id', 'Integer', 'Long', 'Decimal', 'Boolean', 'void',
];

const unit = (body: string) => cls(`${INNER.map((line) => `  ${line}`).join('\n')}\n${body}`);
const returning = (type: string) => (type === 'void' ? '{}' : '{ return null; }');

function returns() {
  for (const asked of RETURNS) {
    for (const given of RETURNS) {
      add('returns', `interface ${asked} given ${given}`, unit(`  public interface Asks {\n    ${asked} f();\n  }\n  public class S implements Asks {\n    public ${given} f() ${returning(given)}\n  }`));
      add('returns', `virtual ${asked} given ${given}`, unit(`  public virtual class B {\n    public virtual ${asked} f() ${returning(asked)}\n  }\n  public class S extends B {\n    public override ${given} f() ${returning(given)}\n  }`));
      add('returns', `abstract ${asked} given ${given}`, unit(`  public abstract class B {\n    public abstract ${asked} f();\n  }\n  public class S extends B {\n    public override ${given} f() ${returning(given)}\n  }`));
    }
  }
  const lists = ['List<Object>', 'List<SObject>', 'List<Account>', 'Iterable<Object>', 'Iterable<SObject>', 'Iterable<Account>', 'Set<Object>', 'Object', 'SObject[]', 'Account[]'];
  for (const element of ['Object', 'SObject', 'Account', 'String']) {
    for (const scope of lists) {
      add('returns', `batch execute ${element} takes ${scope}`, `public class $ implements Database.Batchable<${element}> {\n  public Iterable<${element}> start(Database.BatchableContext c) { return null; }\n  public void execute(Database.BatchableContext c, ${scope} scope) {}\n  public void finish(Database.BatchableContext c) {}\n}`);
      add('returns', `batch start ${element} gives ${scope}`, `public class $ implements Database.Batchable<${element}> {\n  public ${scope} start(Database.BatchableContext c) { return null; }\n  public void execute(Database.BatchableContext c, List<${element}> scope) {}\n  public void finish(Database.BatchableContext c) {}\n}`);
    }
  }
  for (const given of RETURNS) {
    add('returns', `callable gives ${given}`, unit(`  public class S implements Callable {\n    public ${given} call(String a, Map<String, Object> b) ${returning(given)}\n  }`));
    add('returns', `comparable gives ${given}`, unit(`  public class S implements Comparable {\n    public ${given} compareTo(Object o) ${returning(given)}\n  }`));
    add('returns', `iterator next ${given}`, unit(`  public class S implements Iterator<SObject> {\n    public Boolean hasNext() { return false; }\n    public ${given} next() ${returning(given)}\n  }`));
    add('returns', `queueable asks, gives ${given}`, unit(`  public class S implements Queueable {\n    public ${given} execute(QueueableContext c) ${returning(given)}\n  }`));
  }
  const wider = [
    'Double', 'Integer', 'Long', 'Decimal', 'Date', 'Datetime', 'Time', 'Blob', 'List<Integer>', 'List<Long>', 'List<Decimal>', 'List<Double>', 'List<Date>', 'List<Datetime>', 'List<Exception>', 'List<DmlException>', 'List<J>', 'List<Object>', 'List<List<SObject>>', 'List<List<Account>>', 'List<Set<SObject>>', 'List<Set<Account>>',
    'Set<String>', 'Set<Id>', 'Set<I>', 'Set<K>', 'Map<Object, Object>', 'Map<String, Integer>', 'Map<String, Long>', 'Map<Id, String>', 'Map<String, String>', 'Map<Id, List<SObject>>', 'Map<Id, List<Account>>', 'Iterable<Id>', 'Iterable<String>', 'Iterable<Long>', 'Iterable<Integer>', 'Iterable<I>', 'Iterable<K>', 'Account[]', 'SObject[]',
    'SObject', 'Account', 'AggregateResult', 'Opportunity__Share', 'AccountShare', 'List<AggregateResult>', 'Schema.SObjectType', 'Type',
  ].filter((t) => t !== 'Opportunity__Share');
  for (const asked of wider) {
    for (const given of wider) {
      if (asked !== given) add('returns', `interface ${asked} given ${given}`, unit(`  public interface Asks {\n    ${asked} f();\n  }\n  public class S implements Asks {\n    public ${given} f() { return null; }\n  }`));
    }
  }
  for (const element of ['Object', 'SObject', 'Account']) {
    for (const start of ['Database.QueryLocator', 'Iterable<String>', 'List<String>', 'Set<Account>', 'Iterator<Account>']) add('returns', `batch start ${element} gives ${start}`, `public class $ implements Database.Batchable<${element}> {\n  public ${start} start(Database.BatchableContext c) { return null; }\n  public void execute(Database.BatchableContext c, List<${element}> scope) {}\n  public void finish(Database.BatchableContext c) {}\n}`);
  }
  for (const [asked, given] of [['SObject', 'Account'], ['I', 'K'], ['List<SObject>', 'List<Account>'], ['Object', 'String'], ['P', 'K']] as const) {
    add('returns', `two interfaces ${asked} ${given}`, unit(`  public interface A1 {\n    ${asked} f();\n  }\n  public interface A2 {\n    ${given} f();\n  }\n  public class S implements A1, A2 {\n    public ${given} f() ${returning(given)}\n  }`));
    add('returns', `inherited implementation ${asked} ${given}`, unit(`  public interface Asks {\n    ${asked} f();\n  }\n  public virtual class B {\n    public ${given} f() ${returning(given)}\n  }\n  public class S extends B implements Asks {}`));
    add('returns', `interface extends interface ${asked} ${given}`, unit(`  public interface A1 {\n    ${asked} f();\n  }\n  public interface A2 extends A1 {\n    ${given} f();\n  }\n  public class S implements A2 {\n    public ${given} f() ${returning(given)}\n  }`));
    add('returns', `private implementation ${asked} ${given}`, unit(`  public interface Asks {\n    ${asked} f();\n  }\n  public class S implements Asks {\n    ${given} f() ${returning(given)}\n  }`));
  }
}

const LAZY_TYPES: [string, string][] = [
  ['String', "'a'"], ['Decimal', '1.5'], ['Date', 'Date.today()'], ['List<Case>', 'new List<Case>()'], ['Map<Id, Lead>', 'new Map<Id, Lead>()'], ['Set<Id>', 'new Set<Id>()'],
  ['Opportunity', 'new Opportunity()'], ['Schema.SObjectField', 'Account.Name'], ['Map<Schema.SObjectField, Object>', 'new Map<Schema.SObjectField, Object>()'], ['Type', 'String.class'], ['Schema.DescribeSObjectResult', 'Account.SObjectType.getDescribe()'], ['Long', '1'],
];

const WRAPPERS: [string, (store: string) => string][] = [
  ['if', (x) => `if (flag) {\n      ${x}\n    }`],
  ['for', (x) => `for (Integer i = 0; i < 1; i++) {\n      ${x}\n    }`],
  ['while', (x) => `while (flag) {\n      ${x}\n      break;\n    }`],
  ['try', (x) => `try {\n      ${x}\n    } catch (Exception e) {\n    }`],
  ['catch', (x) => `try {\n    } catch (Exception e) {\n      ${x}\n    }`],
  ['switch', (x) => `switch on 1 {\n      when 1 {\n        ${x}\n      }\n    }`],
  ['bare', (x) => x],
];

const OPERATIONS = ['n -= 1;', 'n *= 2;', 'n /= 2;', '++n;', '--n;', 'n--;', 'n = n + 1;', 'this.n += 1;'];

const ASKED_BY_BUILDERS: [string, string][] = [
  ['Object', 'Case'], ['SObject', 'Case'], ['SObject', 'Lead'], ['SObject', 'Opportunity'], ['Case', 'SObject'], ['Case', 'Lead'], ['List<SObject>', 'List<Case>'], ['List<SObject>', 'List<Opportunity>'], ['List<Case>', 'List<SObject>'], ['List<Case>', 'List<Lead>'],
  ['Map<Id, SObject>', 'Map<Id, Case>'], ['Map<Id, Case>', 'Map<Id, SObject>'], ['Iterable<SObject>', 'List<Lead>'], ['Iterable<Case>', 'List<Case>'], ['Iterable<Case>', 'List<SObject>'], ['Set<SObject>', 'Set<Case>'], ['List<Object>', 'List<Schema.SObjectField>'], ['List<Object>', 'List<Type>'],
  ['Object', 'Schema.SObjectField'], ['Object', 'Type'], ['Schema.SObjectField', 'String'], ['String', 'Schema.SObjectField'], ['Object', 'Schema.DescribeSObjectResult'], ['Exception', 'QueryException'], ['Exception', 'CalloutException'], ['QueryException', 'Exception'], ['Decimal', 'Date'], ['Datetime', 'Time'], ['Date', 'Datetime'], ['String', 'Object'], ['Integer', 'Long'], ['List<Id>', 'List<String>'], ['List<Schema.SObjectField>', 'List<String>'],
];

function third() {
  const t = (what: string, source: string) => add('third', what, source);
  for (const [type, value] of LAZY_TYPES) {
    for (const mod of ['', 'static ']) {
      for (const setter of ['\n    private set;', '\n    set;', '', '\n    protected set;']) {
        for (const final of ['', 'final ']) t('lazy', cls(`  @TestVisible\n  private ${mod}${final}${type} value {\n    get {\n      if (value == null) {\n        value = ${value};\n      }\n      return value;\n    }${setter}\n  }`));
      }
      t('lazy read', cls(`  public ${mod}${type} value {\n    get {\n      return ${value};\n    }\n  }`));
    }
  }
  const counter = (member: string, body: string) => cls(`  private Boolean flag = true;\n  ${member}\n${body}`);
  for (const [wrapper, around] of WRAPPERS) {
    for (const [member, what] of [['private final Integer n;', 'final field'], ['private final Integer n { get; set; }', 'final property'], ['private Integer n { get; private set; }', 'property'], ['private Integer n { get; }', 'read only']] as const) {
      const store = around('n = 2;');
      t(`${what} ${wrapper} method`, counter(member, `  public void f() {\n    ${store}\n  }`));
      t(`${what} ${wrapper} constructor`, counter(member, `  public $() {\n    ${store}\n  }`));
      t(`${what} ${wrapper} getter`, counter(member, `  public Integer other {\n    get {\n      ${store}\n      return 1;\n    }\n  }`));
    }
  }
  for (const operation of OPERATIONS) {
    for (const member of ['private final Integer n = 1;', 'private final Integer n { get; set; }', 'private Integer n { get; }', 'private Integer n { set; }']) {
      t('operation method', cls(`  ${member}\n  public void f() {\n    ${operation}\n  }`));
      t('operation constructor', cls(`  ${member}\n  public $() {\n    ${operation}\n  }`));
    }
  }
  for (const [asked, given] of ASKED_BY_BUILDERS) {
    const body = `{ return null; }`;
    t('builder', cls(`  public interface Builder {\n    ${asked} build(Integer count);\n  }\n  public class S implements Builder {\n    public ${given} build(Integer count) ${body}\n  }`));
    t('through abstract', cls(`  public interface Builder {\n    ${asked} build();\n  }\n  public abstract class Base implements Builder {\n  }\n  public class S extends Base {\n    public ${given} build() ${body}\n  }`));
    t('abstract parent gives', cls(`  public interface Builder {\n    ${asked} build();\n  }\n  public abstract class Base {\n    public ${given} build() ${body}\n  }\n  public class S extends Base implements Builder {\n  }`));
    t('virtual chain', cls(`  public virtual class Base {\n    public virtual ${asked} build() ${body}\n  }\n  public class S extends Base {\n    public override ${given} build() ${body}\n  }`));
    t('top interface', `public interface $ {\n  ${asked} build();\n  ${given} other();\n}`);
    t('two overloads', cls(`  public interface Builder {\n    ${asked} build(String a);\n    ${asked} build(Integer a);\n  }\n  public class S implements Builder {\n    public ${given} build(String a) ${body}\n    public ${asked} build(Integer a) ${body}\n  }`));
  }
  const fluent = (returned: string) => cls(`  public interface Step {\n    Step next(String a);\n    Object done();\n  }\n  public virtual class Other {}\n  public virtual class Chain implements Step {\n    public ${returned} next(String a) { return null; }\n    public String done() { return null; }\n  }`);
  for (const returned of ['Step', 'Chain', 'Other', 'Object', 'String', 'void']) t('fluent', fluent(returned));
  const job = (heads: string, body: string) => `public class $ implements ${heads} {\n${body}\n}`;
  const batch = '  public Database.QueryLocator start(Database.BatchableContext c) { return null; }\n  public void execute(Database.BatchableContext c, List<Contact> scope) {}\n  public void finish(Database.BatchableContext c) {}';
  for (const head of ['Database.Batchable<SObject>, Database.Stateful', 'Database.Batchable<SObject>, Database.AllowsCallouts, Database.RaisesPlatformEvents', 'Database.Batchable<Contact>', 'Database.Stateful, Database.Batchable<SObject>']) t('batch', job(head, batch));
  t('batch and schedule', job('Database.Batchable<SObject>, Schedulable', `${batch}\n  public void execute(SchedulableContext c) {}`));
  t('batch and queue', job('Queueable, Database.AllowsCallouts, Schedulable', '  public void execute(QueueableContext c) {}\n  public void execute(SchedulableContext c) {}'));
  t('iterator', job('Iterator<Case>, Iterable<Case>', '  public Boolean hasNext() { return false; }\n  public Case next() { return null; }\n  public Iterator<Case> iterator() { return this; }'));
  t('comparable', job('Comparable, Callable', '  public Integer compareTo(Object other) { return 0; }\n  public Object call(String action, Map<String, Object> args) { return null; }'));
  t('mock', job('HttpCalloutMock', '  public HTTPResponse respond(HTTPRequest req) { return null; }'));
  t('stub', job('System.StubProvider', '  public Object handleMethodCall(Object o, String n, System.Type r, List<System.Type> t, List<String> p, List<Object> a) { return null; }'));
  const inMember = (annotation: string) => {
    t('annotated field', cls(`  ${annotation}\n  public String value;`));
    t('annotated property', cls(`  ${annotation}\n  public String value { get; private set; }`));
    t('annotated final', cls(`  ${annotation}\n  public final String value;`));
    t('annotated static', cls(`  ${annotation}\n  public static String run(String a) { return a; }`));
    t('annotated instance', cls(`  ${annotation}\n  public void run() {}`));
    t('annotated class', `${annotation}\npublic class $ {}`);
  };
  for (const annotation of ['@AuraEnabled', '@TestVisible', '@SuppressWarnings(\'PMD\')', '@NamespaceAccessible', '@Deprecated', '@InvocableVariable', '@JsonAccess(serializable=\'always\')', '@IsTest', '@TestSetup']) inMember(annotation);
  for (const modifiers of ['public virtual override', 'protected override', 'global override', 'public override', 'private virtual', '@TestVisible private virtual', 'public static', 'protected virtual', 'public abstract override', 'public override virtual']) {
    t('override form', cls(`  public virtual class B {\n    public virtual void f() {}\n  }\n  public virtual class S extends B {\n    ${modifiers} void f() {}\n  }`));
  }
  for (const [type, value] of LAZY_TYPES) {
    t('switch', cls(`  public enum Mode { BUSY, IDLE }\n  public ${type} f(Mode m) {\n    switch on m {\n      when BUSY {\n        return ${value};\n      }\n      when else {\n        return null;\n      }\n    }\n  }`));
    t('switch open', cls(`  public enum Mode { BUSY, IDLE }\n  public ${type} f(Mode m) {\n    switch on m {\n      when BUSY {\n        return ${value};\n      }\n      when IDLE {\n        return null;\n      }\n    }\n  }`));
    t('try', cls(`  public ${type} f() {\n    try {\n      return ${value};\n    } catch (QueryException e) {\n      throw e;\n    } finally {\n    }\n  }`));
    t('loop', cls(`  public ${type} f() {\n    while (true) {\n      return ${value};\n    }\n  }`));
    t('guard', cls(`  public ${type} f(Boolean b) {\n    if (b) {\n      return ${value};\n    }\n    throw new IllegalArgumentException();\n  }`));
  }
}

const CLASSES_A_DEPLOY = 3500;

const GENERATORS = [modifierGrid, overrides, platform, interfaces, duplicates, constructors, finals, forward, flow, versions, stores, returns, third] as const;

const { values, positionals } = parseArgs({ allowPositionals: true, options: { set: { type: 'string', default: 'first' }, stored: { type: 'boolean' }, keep: { type: 'string' }, only: { type: 'string' } } });
const [folder] = positionals;
if (!folder || !['first', 'second'].includes(values.set)) {
  console.error('usage: node --experimental-transform-types --stack-size=4000 scripts/hunt-declarations.ts <folder> [--set first|second] [--only <family>] [--stored] [--keep <cases folder>]');
  process.exit(2);
}
const second = values.set === 'second';
for (const generate of GENERATORS) {
  if (generate === modifierGrid) modifierGrid(second ? SECOND_TARGETS : FIRST_TARGETS, second);
  else if (generate === platform) platform(second ? OTHER_PLATFORM : PLATFORM, second);
  else (generate as (second: boolean) => void)(second);
}

const seen = new Set<string>();
const probes = units.filter((u) => (values.only ? values.only.split(',').includes(u.family) : !['stores', 'returns', 'third'].includes(u.family))).filter((u) => {
  const key = `${u.apiVersion ?? ''}\n${u.source}`;
  return !seen.has(key) && seen.add(key);
});
const prefix = second ? 'Sb_Db' : 'Sb_Da';
const named = (u: Unit, i: number) => {
  const source = u.source.replaceAll('$', `${prefix}${i}`);
  return u.apiVersion ? `// apiVersion: ${u.apiVersion}\n${source}` : source;
};
const nameOf = (source: string) => new RegExp(`\\b${prefix}(\\d+)\\b`).exec(source)![1]!;
const sources = probes.map(named);
const deploys = Array.from({ length: Math.ceil(sources.length / CLASSES_A_DEPLOY) }, (_, i) => sources.slice(i * CLASSES_A_DEPLOY, (i + 1) * CLASSES_A_DEPLOY));
const compared: Probe[] = [];
for (const [i, deploy] of deploys.entries()) compared.push(...(await classAnswersTo(join(folder, `${i}`), 'declarations', () => sourceOf(deploy), values.stored)));
const unitOf = (p: Probe) => probes[Number(nameOf(p.line))]!;
report(folder, compared);
for (const family of new Set(probes.map((u) => u.family))) {
  const own = compared.filter((p) => unitOf(p).family === family);
  const count = (kind: Probe['kind']) => own.filter((p) => p.kind === kind).length;
  console.log(`  ${family}: ${own.length} probes, ${count('agree')} agree, ${count('napexMisses')} org only, ${count('napexRefusesWrongly')} Napex only, ${count('otherText')} other text`);
}

const KEPT: [number, string, Family[]][] = [
  [290, 'modifiers', ['modifiers']],
  [291, 'overrides', ['overrides']],
  [292, 'interfaces', ['platform', 'interfaces']],
  [293, 'members', ['duplicates', 'constructors', 'finals', 'forward']],
  [294, 'flow', ['flow']],
  [295, 'api-versions', ['versions']],
  [296, 'final-stores', ['stores']],
  [297, 'return-types', ['returns']],
  [298, 'suite-forms', ['third']],
];

if (values.keep) {
  const agreed = compared.filter((p) => p.kind === 'agree').map((p) => ({ ...p, org: p.org?.replace(/^\d+: /, '').replaceAll(/Sb_D[ab]\d+/g, 'C') }));
  for (const [number, slug, among] of KEPT) {
    const own = agreed.filter((p) => among.includes(unitOf(p).family));
    const form = (p: Probe) => (among.includes('stores') || among.includes('third') ? unitOf(p).what : among.includes('returns') ? unitOf(p).what.replace(/ (given|gives|takes) .*/, '') : unitOf(p).family);
    const kept = thinned(own, form, (answer) => (answer !== 'compiles' ? 1 : among.includes('returns') ? 8 : 4));
    if (kept.length) writeFileSync(`${values.keep}/${number}-declaration-${slug}.compile.cls`, `${sourceOf(kept)}\n`);
  }
}
