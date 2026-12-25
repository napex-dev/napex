import { describe, expect, it } from 'vitest';
import type { OrgSchema, SObjectDescribe } from '@napex/apex-model';
import { parseAnonymous, parseClass } from '@napex/apex-parser';
import { Checker, allClasses, buildClass, type NativeTypes, type UserClass } from '@napex/apex-type-checker';
import { syntheticSchema } from '@napex/apex-model/org-kit';

const list = { name: 'List', statics: new Map(), instance: new Map(), typeParams: ['T'] };
const map = { name: 'Map', statics: new Map(), instance: new Map(), typeParams: ['K', 'V'] };
const noNatives: NativeTypes = { findClass: (n) => ({ list, map })[n.toLowerCase()], lineage: (c) => (c ? [c] : []), typeNames: (c) => new Set(c ? [c.name.toLowerCase()] : []) };

function problems(script: string, ...classSources: string[]): string[] {
  return problemsWith(undefined, script, ...classSources);
}

function problemsWith(orgTypes: OrgSchema | undefined, script: string, ...classSources: string[]): string[] {
  const classes = new Map<string, UserClass>();
  for (const src of classSources) for (const [k, c] of allClasses(buildClass(parseClass(src)))) classes.set(k, c);
  const checker = new Checker(classes, noNatives, { orgTypes });
  return [...checker.checkLoaded().problems, ...checker.checkAnonymous(parseAnonymous(script)).problems].map((p) => p.message);
}

describe('checker stays silent where it cannot know', () => {
  it('SObject constructor field names are not variables', () => {
    expect(problems(`Object c = new Contact(LastName = 'x', Email = null);`)).toEqual([]);
  });

  it('members of a class with a non-user superclass', () => {
    const cls = `public class Boom extends Exception { public String code() { return getMessage() + extra; } }`;
    expect(problems(`System.debug(new Boom().code());`, cls)).toEqual([]);
  });

  it('but reports the interview type of a flow the run does not have', () => {
    const checker = new Checker(new Map(), noNatives, { orgTypes: syntheticSchema({ mayBeType: () => false }), flows: new Set(['copy_flow']) });
    const script = `Flow.Interview.Copy_Flow a; Flow.Interview.Nope b;`;
    expect(checker.checkAnonymous(parseAnonymous(script)).problems.map((p) => p.message)).toEqual(['Invalid type: Flow.Interview.Nope']);
  });

  it('calls and fields on values of unknown type', () => {
    expect(problems(`Object a = null; Account x; System.debug(x.Name); x.foo(1);`)).toEqual([]);
  });

  it('a method name the class documents and the registry lacks, or any name where nothing is documented (docs/explanation/design/language.md)', () => {
    expect(problems(`List<String> l; l.nope();`)).toEqual([]);
    const documented: NativeTypes = { ...noNatives, findClass: (n) => (n.toLowerCase() === 'list' ? { ...list, documentedMethods: new Set(['getsobjecttype']) } : undefined) };
    const check = (script: string) => new Checker(new Map(), documented).checkAnonymous(parseAnonymous(script)).problems.map((p) => p.message);
    expect(check(`List<String> l; l.getSObjectType(); l.toString();`)).toEqual([]);
    expect(check(`List<String> l; l.nope();`)).toEqual(['Method does not exist or incorrect signature: void nope() from the type List<String>']);
  });

  it('assignments it cannot decide', () => {
    expect(problems(`Object o = 1; Decimal d = 1.0; Double x = d; List<Object> xs = new List<Integer>();`)).toEqual([]);
  });

  it('unqualified calls to Object methods and interface methods', () => {
    const iface = `public interface Doer { void m(); }`;
    const abs = `public abstract class Base implements Doer { public override String toString() { return 'x' + hashCode(); } void f() { m(); } }`;
    expect(problems(`System.debug(1);`, iface, abs)).toEqual([]);
  });

  it('script methods may name top-level variables', () => {
    expect(problems(`void f() { System.debug(n); }\nInteger n = 1;`)).toEqual([]);
  });
});

describe('checker reports what it is sure of', () => {
  it('a problem in an inner class once', () => {
    const cls = `public class Outer { interface I { Integer n(); } class In implements I { } }`;
    expect(problems(`System.debug(1);`, cls)).toEqual(['Class Outer.In must implement the method: Integer Outer.I.n()']);
  });

  it('unknown variable, method and field', () => {
    expect(problems(`class T { Integer a; }\nT t = new T();\nt.b = 1;\nSystem.debug(zz);\nnope();`)).toEqual([
      'Variable does not exist: b',
      'Variable does not exist: zz',
      'Method does not exist or incorrect signature: void nope() from the type anon',
    ]);
  });
});

describe('invalid types, with the org\'s type names', () => {
  const org = syntheticSchema({ mayBeType: (n) => ['account', 'string', 'messaging.singleemailmessage'].includes(n.toLowerCase()) });

  it('a name that is no class of the project and no type of the org', () => {
    expect(problemsWith(org, `Foo f = null;`)).toEqual(['Invalid type: Foo']);
    expect(problemsWith(org, `Object o = new Foo();`)).toEqual(['Invalid type: Foo']);
    expect(problemsWith(org, `List<Foo> xs = new List<Foo>();`)).toEqual(['Invalid type: Foo', 'Invalid type: Foo']);
    expect(problemsWith(org, `void f(Bar b) {}`)).toEqual(['Invalid type: Bar']);
  });

  it('not for types of the org, user classes or their inner classes', () => {
    const cls = `public class Outer { public class In {} In make() { In i = new In(); return i; } }`;
    expect(problemsWith(org, `Account a; Messaging.SingleEmailMessage m; Outer o; Outer.In i;`, cls)).toEqual([]);
  });

  it('not without the org\'s type names', () => {
    expect(problems(`Foo f = null;`)).toEqual([]);
  });

  it('not for inner types a class may inherit from a non-user superclass', () => {
    const cls = `public class Boom extends Exception { void f() { Detail d; } }`;
    expect(problemsWith(org, `System.debug(1);`, cls)).toEqual([]);
  });

  it('not for a missing inner type of a user class', () => {
    const cls = `public class Outer {}`;
    expect(problemsWith(org, `Outer.Nope n;`, cls)).toEqual([]);
  });

  it('once per written type', () => {
    const cls = `public class Holder { Foo f; void a() { f = null; } void b() { f = null; } }`;
    expect(problemsWith(org, `System.debug(1);`, cls)).toEqual(['Invalid type: Foo']);
    expect(problemsWith(org, `void f(Foo a) { a = null; a = null; }`)).toEqual(['Invalid type: Foo']);
  });
});

describe('SObject fields (docs/explanation/design/language.md)', () => {
  const widget = {
    name: 'Widget__c',
    fields: [
      { name: 'Id', type: 'id' },
      { name: 'Name', type: 'string', createable: true as const, updateable: true as const },
      { name: 'Count__c', type: 'int', createable: true as const, updateable: true as const },
      { name: 'Total__c', type: 'currency' },
      { name: 'Secret__c', type: 'string', createable: true as const, updateable: true as const, hidden: true as const },
      { name: 'Owner__c', type: 'reference', referenceTo: ['Widget__c'], relationshipName: 'Owner__r', hidden: true as const },
    ],
  };
  const org = syntheticSchema({ objects: [widget, { ...widget, name: 'Gadget__c', partial: true as const }] });
  const plain = org;

  it('reports a field the object does not have, one it cannot write, and a value of the wrong type', () => {
    expect(problemsWith(org, `Widget__c w = new Widget__c(Nope__c = 1);`)).toEqual(['Field does not exist: Nope__c on Widget__c']);
    expect(problemsWith(org, `Widget__c w = new Widget__c();\nSystem.debug(w.Nope__c);`)).toEqual(['Variable does not exist: Nope__c']);
    expect(problemsWith(org, `Widget__c w = new Widget__c(Total__c = 1);`)).toEqual(['Field is not writeable: Widget__c.Total__c']);
    expect(problemsWith(org, `Widget__c w = new Widget__c();\nw.total__c = 1;`)).toEqual(['Field is not writeable: Widget__c.Total__c']);
    expect(problemsWith(org, `Widget__c w = new Widget__c(Name = 1);\nw.Count__c = 'x';`)).toEqual([
      'Illegal assignment from Integer to String',
      'Illegal assignment from String to Integer',
    ]);
  });

  it('lets an anonymous script read a hidden field of a schema that does not hide them, as a class does (docs/explanation/design/project.md)', () => {
    expect(problemsWith(plain, `Widget__c w = new Widget__c(Secret__c = 'x');\nSystem.debug(w.Secret__c);\nSystem.debug(w.Owner__r);`)).toEqual([]);
  });

  it('sees a hidden field in classes, not in anonymous Apex of a schema that hides fields (case sobjects/041)', () => {
    const org: OrgSchema = { ...plain, hidesFields: true };
    const cls = `public class Uses { static String f(Widget__c w) { w.Secret__c = 'x'; return w.Secret__c; } }`;
    expect(problemsWith(org, `System.debug(1);`, cls)).toEqual([]);
    expect(problemsWith(org, `Widget__c w = new Widget__c(Secret__c = 'x');\nSystem.debug(w.Secret__c);`)).toEqual([
      'Field does not exist: Secret__c on Widget__c',
      'Variable does not exist: Secret__c',
    ]);
    expect(problemsWith(org, `Widget__c w = new Widget__c();\nSystem.debug(w.Owner__r);`)).toEqual(['Variable does not exist: Owner__r']);
    expect(problemsWith(org, `System.debug(1);`, `public class Up { static Object f(Widget__c w) { return w.Owner__r; } }`)).toEqual([]);
  });

  it('does not say a name is missing where only some child relationships are listed', () => {
    const src = syntheticSchema({ objects: [{ ...widget, partialChildren: true as const }] });
    expect(problemsWith(src, `Widget__c w = new Widget__c();\nSystem.debug(w.ContentDocumentLinks);`)).toEqual([]);
    expect(problemsWith(src, `Widget__c w = new Widget__c(Nope__c = 1);`)).toEqual(['Field does not exist: Nope__c on Widget__c']);
  });

  it('is silent on a partial describe, except for the type of a field it lists', () => {
    expect(problemsWith(org, `Gadget__c g = new Gadget__c(Nope__c = 1, Total__c = 2);\ng.Total__c = 3;\nSystem.debug(g.Nope__c);`)).toEqual([]);
    expect(problemsWith(org, `Gadget__c g = new Gadget__c(Name = 1);`)).toEqual(['Illegal assignment from Integer to String']);
  });
});

describe('Database.Batchable<T> matching (batchable/002-006)', () => {
  const batchable = { name: 'Batchable', namespace: 'Database', statics: new Map(), instance: new Map(), typeParams: ['T'] };
  const sobject = { name: 'SObject', statics: new Map(), instance: new Map(), typeParams: [] };
  const known: Record<string, typeof list> = { list, batchable, 'database.batchable': batchable, sobject };
  const natives: NativeTypes = { findClass: (n) => known[n.toLowerCase()], lineage: (c) => (c ? [c] : []), typeNames: (c) => new Set(c ? [c.name.toLowerCase()] : []) };
  const batchCheck = (script: string) => {
    const cls = `public class Job implements Database.Batchable<SObject> {}`;
    const classes = new Map(allClasses(buildClass(parseClass(cls))));
    return new Checker(classes, natives).checkAnonymous(parseAnonymous(script)).problems.map((p) => p.message);
  };

  it('accepts the same type argument', () => {
    expect(batchCheck(`Database.Batchable<SObject> b = new Job();`)).toEqual([]);
  });

  it('refuses a different type argument, as the org does', () => {
    expect(batchCheck(`Database.Batchable<Object> b = new Job();`)).toEqual(['Illegal assignment from Job to Database.Batchable<Object>']);
  });
});

describe('inline SOQL type', () => {
  const sobj = (name: string): SObjectDescribe => ({ name, keyPrefix: '001', fields: [{ name: 'Id', type: 'id' }] });
  const org = syntheticSchema({ objects: [sobj('Account'), sobj('Contact')] });
  const problems = (script: string) => problemsWith(org, script);
  it('is a List of the queried object, so another list type is refused', () => {
    expect(problems(`List<Contact> cs = [SELECT Id FROM Account];`)).toEqual(['Illegal assignment from List<Account> to List<Contact>']);
    expect(problems(`List<Account> a = [SELECT Id FROM Account]; List<SObject> b = [SELECT Id FROM Account]; Account c = [SELECT Id FROM Account];`)).toEqual([]);
  });
});

describe('overload resolution (cases objects/101-103)', () => {
  const call = (decls: string, expr: string) => problems(`System.debug(new Ov().${expr});`, `public class Ov { ${decls} }`);
  const t = (a: string, b: string) => `public String n(${a} a, ${b} b) { return ''; }`;

  it('two overloads that each win one parameter are ambiguous', () => {
    expect(call(`${t('Object', 'String')} ${t('String', 'Object')}`, `n('a', 'b')`)).toEqual(['Ambiguous method signature: void n(String, String)']);
  });

  it('Integer and Long in opposite positions are ambiguous for two Integers', () => {
    expect(call(`${t('Integer', 'Long')} ${t('Long', 'Integer')}`, 'n(1, 1)')).toEqual(['Ambiguous method signature: void n(Integer, Integer)']);
  });

  it('a null argument is ambiguous between unrelated parameter types', () => {
    const decls = `public String u(Integer a) { return ''; } public String u(String a) { return ''; }`;
    expect(call(decls, 'u(null)')).toEqual(['Ambiguous method signature: void u(NULL)']);
  });

  it('one overload that is at least as specific everywhere wins', () => {
    const decls = `public String f(Object o) { return ''; } public String f(String s) { return ''; } public String g(Integer i) { return ''; } public String g(Long l) { return ''; }`;
    expect(call(decls, `f('x')`)).toEqual([]);
    expect(call(decls, 'g(1)')).toEqual([]);
  });
});

describe('an overload whose type arguments the checker cannot resolve leaves the call undecided', () => {
  const list = 'List<ConnectApi.FeedElement>';
  const map = 'Map<Id,List<Elsewhere>>';

  it('for methods, called with anything', () => {
    const cls = `public class Ov { public static void f(${list} a) {} public static void f(List<String> s) {} public static void g(${list} a) {} public static void g(Object o) {} }`;
    expect(problems(`Ov.f(new List<String>()); Ov.g((Object) null); Ov.g('a');`, cls)).toEqual([]);
  });

  it('for constructors', () => {
    const cls = `public class Ov { public Ov(${list} a) {} public Ov(List<String> s) {} }`;
    expect(problems(`Ov o = new Ov(new List<String>());`, cls)).toEqual([]);
  });

  it('for a Map against a List, and for an argument of such a type', () => {
    const cls = `public class Ov { public static void f(${map} m) {} public static void f(List<Account> l) {} }`;
    expect(problems(`Ov.f(new List<Account>()); Ov.f((${map}) null);`, cls)).toEqual([]);
  });
});

describe('a native superclass is searched, an unresolvable one is not', () => {
  const exception = { name: 'Exception', statics: new Map(), instance: new Map([['getmessage', [{ params: [], returns: 'String' }]]]), typeParams: [] };
  const natives = {
    findClass: (n: string) => (n.toLowerCase() === 'exception' ? exception : undefined),
    lineage: (c: typeof exception | undefined) => (c ? [c] : []),
  } as unknown as NativeTypes;
  function check(cls: string): string[] {
    const classes = new Map<string, UserClass>();
    for (const [k, c] of allClasses(buildClass(parseClass(cls)))) classes.set(k, c);
    return new Checker(classes, natives, {}).checkLoaded().problems.map((p) => p.message);
  }

  it('an unqualified call the native base lacks is an error', () => {
    expect(check(`public class SbBadException extends Exception { public String d() { return nope(); } }`)).toEqual([
      'Method does not exist or incorrect signature: void nope() from the type SbBadException',
    ]);
  });

  it('an unqualified call the native base has is fine', () => {
    expect(check(`public class SbOkException extends Exception { public String d() { return getMessage(); } }`)).toEqual([]);
  });

  it('an unresolvable base stays silent', () => {
    expect(check(`public class SbMystery extends Elsewhere.Base { public String d() { return nope(); } }`)).toEqual([]);
  });
});
