import { describe, expect, it } from 'vitest';
import type { OrgSchema, SObjectDescribe } from '@napex/apex-model';
import { parseAnonymous, parseClass } from '@napex/apex-parser';
import { Checker, allClasses, buildClass, type NativeTypes, type UserClass } from '@napex/apex-type-checker';
import { syntheticSchema } from '@napex/apex-model/org-kit';

const list = { name: 'List', statics: new Map(), instance: new Map(), typeParams: ['T'] };
const map = { name: 'Map', statics: new Map(), instance: new Map(), typeParams: ['K', 'V'] };
const noNatives: NativeTypes = { namespaceRequired: () => false, findClass: (n) => ({ list, map })[n.toLowerCase()], lineage: (c) => (c ? [c] : []), typeNames: (c) => new Set(c ? [c.name.toLowerCase()] : []) };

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
    const cls = `public class Holder { interface I { Integer n(); } class Nested implements I { } }`;
    expect(problems(`System.debug(1);`, cls)).toEqual(['Class Holder.Nested must implement the method: Integer Holder.I.n()']);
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
    const cls = `public class Holder { public class Nested {} Nested make() { Nested i = new Nested(); return i; } }`;
    expect(problemsWith(org, `Account a; Messaging.SingleEmailMessage m; Holder o; Holder.Nested i;`, cls)).toEqual([]);
  });

  it('not without the org\'s type names', () => {
    expect(problems(`Foo f = null;`)).toEqual([]);
  });

  it('not for inner types a class may inherit from a non-user superclass', () => {
    const cls = `public class Boom extends Exception { void f() { Detail d; } }`;
    expect(problemsWith(org, `System.debug(1);`, cls)).toEqual([]);
  });

  it('not for a missing inner type of a user class', () => {
    const cls = `public class Holder {}`;
    expect(problemsWith(org, `Holder.Nope n;`, cls)).toEqual([]);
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
  const natives: NativeTypes = { namespaceRequired: () => false, findClass: (n) => known[n.toLowerCase()], lineage: (c) => (c ? [c] : []), typeNames: (c) => new Set(c ? [c.name.toLowerCase()] : []) };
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

describe('calls of a native method', () => {
  const mailer = { name: 'Mailer', namespace: 'System', statics: new Map([['send', [{ params: ['SObject'], returns: 'Object' }]]]), instance: new Map(), typeParams: [] };
  const sobject = { name: 'SObject', statics: new Map(), instance: new Map(), typeParams: [] };
  const natives: NativeTypes = { namespaceRequired: () => false, findClass: (n) => ({ mailer, sobject })[n.toLowerCase()], lineage: (c) => (c ? [c] : []), typeNames: () => new Set() };
  const account: SObjectDescribe = { name: 'Account', keyPrefix: '001', fields: [{ name: 'Id', type: 'id' }] };
  const check = (call: string, listed: string[][]) => {
    const orgTypes = syntheticSchema({ objects: [account], platformMethod: () => ({ static: listed }) });
    return new Checker(new Map(), natives, { orgTypes }).checkAnonymous(parseAnonymous(`Account a = new Account();\n${call}`)).problems.map((p) => p.message);
  };

  it('compiles with arguments only the org lists, so that a run stops with a Gap', () => {
    expect(check('Mailer.send(a, a);', [['SObject'], ['SObject', 'Object']])).toEqual([]);
  });

  it('refuses a number of arguments neither Napex nor the org has', () => {
    expect(check('Mailer.send(a, a);', [['SObject']])).toEqual(['Method does not exist or incorrect signature: void send(Account, Account) from the type System.Mailer']);
  });

  it('does not let a listed Object widen an overload Napex builds', () => {
    expect(check("Mailer.send('x');", [['Object']])).toEqual(['Method does not exist or incorrect signature: void send(String) from the type System.Mailer']);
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

describe('a name that is both a field and a type (case compile/119)', () => {
  const tint = `public enum Tint { RED }`;

  it('is the type in static code and in a nested class, which see no instance field', () => {
    expect(problems('', `public class Paint { Tint tint; static Object a() { return Tint.RED; } class Part { Object b() { return Tint.RED; } } }`, tint)).toEqual([]);
  });

  it('is the field in instance code', () => {
    expect(problems('', `public class Paint { Tint tint; Object a() { return Tint.RED; } }`, tint)).toEqual(['Static field cannot be referenced from a non static context: RED from the type Tint']);
  });

  it('is the static field everywhere', () => {
    const expected = 'Static field cannot be referenced from a non static context: RED from the type Tint';
    expect(problems('', `public class Paint { static Tint tint; static Object a() { return Tint.RED; } Object b() { return Tint.RED; } }`, tint)).toEqual([expected, expected]);
  });
});

describe('members out of reach (case compile/119)', () => {
  it('an instance field in static code', () => {
    expect(problems('', `public class Paint { String word; static String a() { return word; } }`)).toEqual(['Variable does not exist: word']);
  });

  it('a member of an instance field in static code, unless the name may be a type or a namespace', () => {
    const cls = `public class Paint { String word; static Integer a() { return word.length(); } static Object b() { return word.Size; } }`;
    const missing = 'Variable does not exist: word';
    const check = (mayBeType: (name: string) => boolean) => problemsWith(syntheticSchema({ mayBeType }), '', cls);
    expect(check((name) => name === 'String' || name === 'Integer' || name === 'Object')).toEqual([missing, missing]);
    expect(check(() => true)).toEqual([]);
    expect(check((name) => name === 'word.Type.Inner')).toEqual([]);
  });

  it('but not a label, when the checker has no list of labels', () => {
    const cls = `public class Paint { String label; static Object a() { return Label.Hi; } static Boolean b() { return Label.Hi.startsWith('H'); } }`;
    expect(problemsWith(syntheticSchema({ mayBeType: (name) => /^(string|boolean|object)$/i.test(name) }), '', cls)).toEqual([]);
  });

  it('a field in the initializer of itself or of an earlier field', () => {
    expect(problems('', `public class Paint { Integer a = b; Integer b = b; Integer c = a; }`)).toEqual(['Illegal forward reference: b', 'Illegal forward reference: b']);
  });

  it('an instance method through its class name or from static code', () => {
    const expected = 'Non static method cannot be referenced from a static context: Integer Paint.one()';
    expect(problems('', `public class Paint { Integer one() { return 1; } Integer a() { return Paint.one(); } static Integer b() { return one(); } }`)).toEqual([expected, expected]);
  });
});

describe('unknown names before a dot (case compile/304)', () => {
  const org = syntheticSchema({ mayBeType: (name) => /^(string|boolean|object|integer)$/i.test(name) });
  const check = (statement: string) => problemsWith(org, '', `public class Own { public static Own one; void m() { ${statement} } }`);

  it('names the whole qualifier that is no type, and only the member of a type', () => {
    expect(check('Object v = nope.y;')).toEqual(['Variable does not exist: nope']);
    expect(check('nope.a.b();')).toEqual(['Variable does not exist: nope.a']);
    expect(check('Own.a.b = null;')).toEqual(['Variable does not exist: Own.a']);
    expect(check('Object v = Own.y;')).toEqual(['Variable does not exist: y']);
    expect(check('Own.y = null;')).toEqual(['Variable does not exist: y']);
  });

  it('takes a platform namespace for no variable, also when a type has its name', () => {
    const platform = syntheticSchema({ mayBeType: (name) => /^(object|metadata|metadata\.metadata)$/i.test(name) });
    const read = (statement: string) => problemsWith(platform, '', `public class Own { void m() { ${statement} } }`);
    expect(read('Object v = Metadata.y;')).toEqual(['Variable does not exist: Metadata']);
    expect(read('Metadata.go();')).toEqual(['Variable does not exist: Metadata']);
  });

  it('takes a variable, a class and its static field as known', () => {
    expect(check('Own o = null; Object v = o.one; Own.one.m(); Object w = Own.one;')).toEqual([]);
  });
});

describe('assignments and operators (cases compile/280 to 287)', () => {
  const classes = ['public virtual class Parent {}', 'public class Child extends Parent {}', 'public class Other {}', 'public class Sink { public static void take(Child c) {} }'];
  const check = (script: string) => problems(script, ...classes);

  it('refuses two sides with no type in common', () => {
    expect(check(`Integer i; String s; Object o = i == s;`)).toEqual(['Comparison arguments must be compatible types: Integer, String']);
    expect(check(`Boolean x; Integer i; String s; Object o = x ? i : s;`)).toEqual(['Incompatible types in ternary operator: String, Integer']);
    expect(check(`Integer i; String s; Object o = i ?? s;`)).toEqual(['Incompatible types in null coalescing operator: Integer, String']);
    expect(check(`Other a; Child c; Object o = (Child) a;`)).toEqual(['Incompatible types since an instance of Other is never an instance of Child']);
  });

  it('types a ternary and ?? as the wider side', () => {
    expect(check(`Boolean x; Parent p; Child c; Child r = x ? c : p;`)).toEqual(['Illegal assignment from Parent to Child']);
    expect(check(`Integer i; Long l; Integer r = i ?? l;`)).toEqual(['Illegal assignment from Long to Integer']);
  });

  it('refuses a parent where a user method takes the child', () => {
    expect(check(`Parent p; Sink.take(p);`)).toEqual(['Method does not exist or incorrect signature: void take(Parent) from the type Sink']);
  });

  it('refuses ordering what has no order, and a condition that is no Boolean', () => {
    expect(check(`Child c; Object o = c < c;`)).toEqual(['Inequality operator not allowed for this type: Child']);
    expect(check(`Object o; if (o) {}`)).toEqual(['Condition expression must be of type Boolean: Object']);
    expect(check(`Object o = 'a'++;`)).toEqual(['Expression cannot be assigned']);
  });
});

describe('a collection where another is wanted (hunt collection-types)', () => {
  const classes = ['public virtual class Parent {}', 'public class Child extends Parent {}'];
  const check = (script: string) => problems(script, ...classes);

  it('takes elements that fit', () => {
    expect(check(`List<Child> a; List<Parent> b = a; Map<String, Child> c; Map<String, Parent> d = c;`)).toEqual([]);
  });

  it('refuses elements that do not fit, at any depth', () => {
    expect(check(`List<Parent> a; List<Child> b = a;`)).toEqual(['Illegal assignment from List<Parent> to List<Child>']);
    expect(check(`List<List<Parent>> a; List<List<Child>> b = a;`)).toEqual(['Illegal assignment from List<List<Parent>> to List<List<Child>>']);
  });

  it('takes a class that names a native interface only as what it names', () => {
    const named = ['public class Call implements Callable { public Object call(String a, Map<String, Object> b) { return null; } }', 'public class Other {}'];
    const callable = { ...list, name: 'Callable', typeParams: [] };
    const natives: NativeTypes = { ...noNatives, findClass: (n) => (n.toLowerCase() === 'callable' ? callable : noNatives.findClass(n)) };
    const checker = (script: string) => {
      const classes = new Map(named.flatMap((src) => allClasses(buildClass(parseClass(src)))));
      return new Checker(classes, natives).checkAnonymous(parseAnonymous(script)).problems.map((p) => p.message);
    };
    expect(checker(`Call a; Callable b = a; List<Call> c; List<Callable> d = c;`)).toEqual([]);
    expect(checker(`List<Call> a; List<Other> b = a;`)).toEqual(['Illegal assignment from List<Call> to List<Other>']);
  });

  it('takes a value of a native interface only as that interface and Object', () => {
    const info = (name: string) => ({ ...list, name, namespace: 'System', typeParams: [] });
    const known = [info('Comparable'), info('Queueable')];
    const natives: NativeTypes = { ...noNatives, findClass: (n) => known.find((k) => k.name.toLowerCase() === n.toLowerCase()) ?? noNatives.findClass(n), typeNames: (c) => new Set([c!.name.toLowerCase()]) };
    const checker = (script: string) => new Checker(new Map(), natives).checkAnonymous(parseAnonymous(script)).problems.map((p) => p.message);
    expect(checker(`Comparable a; Comparable b = a; Object c = a;`)).toEqual([]);
    expect(checker(`Comparable a; Queueable b = a;`)).toEqual(['Illegal assignment from System.Comparable to System.Queueable']);
  });

  it('sorts a list by a Comparator of a type its elements fit', () => {
    const comparator = { ...list, name: 'Comparator', namespace: 'System' };
    const sort = { params: ['Comparator<T>'], returns: 'void', isStatic: false };
    const known = [{ ...list, instance: new Map([['sort', [sort]]]), typeParams: ['T'] }, comparator];
    const natives: NativeTypes = { ...noNatives, findClass: (n) => known.find((k) => k.name.toLowerCase() === n.toLowerCase()) ?? noNatives.findClass(n), lineage: (c) => (c ? [c] : []), typeNames: (c) => new Set([c!.name.toLowerCase()]) };
    const checker = (script: string) => new Checker(new Map(), natives).checkAnonymous(parseAnonymous(script)).problems.map((p) => p.message);
    expect(checker(`List<String> a; Comparator<Id> c; a.sort(c);`)).toEqual([]);
    expect(checker(`List<Object> a; Comparator<String> c; a.sort(c);`)).toEqual(['Incompatible Comparator argument type: String, for collection: List<Object>']);
  });

  it('takes only the same key type from Map to Map', () => {
    expect(check(`Map<Child, String> a; Map<Parent, String> b = a;`)).toEqual(['Illegal assignment from Map<Child,String> to Map<Parent,String>']);
  });
});

describe('declarations', () => {
  const declared = (body: string) => problems('', `public class C { ${body} }`);

  it('takes a modifier once', () => {
    expect(declared('public public void f() {}')).toContain('Duplicate modifier: public');
  });

  it('asks an override for its keyword', () => {
    expect(declared('public virtual class B { public virtual void f() {} } public class S extends B { public void f() {} }')).toContain('Method must use the override keyword: void C.S.f()');
  });

  it('asks for every method of a platform interface', () => {
    expect(problems('', 'public class C implements Schedulable {}')).toContain('Class C must implement the method: void System.Schedulable.execute(System.SchedulableContext)');
  });

  it('refuses a name declared twice', () => {
    expect(declared('Integer x; Integer x;')).toContain('Duplicate field: x');
    expect(declared('void f(Integer a) { { Integer a; } }')).toContain('Duplicate variable: a');
    expect(declared('Integer x; static Integer x;')).toEqual([]);
  });

  it('stores into a final field only where the object is built', () => {
    expect(declared('final Integer x; C() { x = 1; }')).toEqual([]);
    expect(declared('final Integer x; void f() { x = 1; }')).toContain('Final members can only be assigned in their declaration, init blocks, or constructors: x');
  });

  it('follows every path to a return or a throw', () => {
    expect(declared('Integer f() { while (true) { return 1; } }')).toContain('Missing return statement required return type: Integer');
    expect(declared('Integer f(Boolean b) { if (b) { return 1; } else { return 2; } }')).toEqual([]);
    expect(declared('void f() { return; f(); }')).toContain('Unreachable statement');
  });
});

describe('what suites write (cases compile/296, 297)', () => {
  const declared = (body: string) => problems('', `public class C { ${body} }`);

  it('lets an accessor or a constructor store into a final property', () => {
    expect(declared('public final Integer x { get { if (x == null) { x = 1; } return x; } private set; }')).toEqual([]);
    expect(declared('public static final Integer x { get; set; } public static void f() { x = 1; }')).toContain('Final members can only be assigned in their declaration, init blocks, or constructors: x');
  });

  it('refuses a store into a property without a setter', () => {
    expect(declared('public Integer x { get; } void f() { x = 1; }')).toContain('Variable is not visible: C.x');
  });

  it('takes a narrower return type of an interface method, and no other one of an override', () => {
    expect(declared('public interface I { Object f(); } public class S implements I { public String f() { return null; } }')).toEqual([]);
    expect(declared('public virtual class B { public virtual Object f() { return null; } } public class S extends B { public override String f() { return null; } }')).toContain('Method return types clash: String vs Object from the type C.S');
  });
});
