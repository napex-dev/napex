import { describe, expect, it } from 'vitest';
import { connectedPorts } from '@napex/project';
import type { NativeClasses } from '@napex/apex-model';
import { createRuntime } from '@napex/apex-interpreter';
import { builtInClasses } from '@napex/apex-classes';

const runtime = () => createRuntime({ nativeClasses: builtInClasses, ...connectedPorts() });

describe('runtime', () => {
  it('runs a static method on a loaded class', () => {
    const rt = runtime();
    rt.loadClass(
      `public class Greeter {
         public static String greet(String name) { return 'Hello ' + name; }
         public static Integer twice(Integer n) { return helper(n) * 2; }
         private static Integer helper(Integer n) { return n; }
       }`,
      'Greeter.cls',
    );
    const r = rt.runAnonymous(`System.debug(Greeter.greet('Apex'));\nSystem.debug(greeter.TWICE(21));`);
    expect(r.debug.map((d) => d.message)).toEqual(['Hello Apex', '42']);
  });

  it('stops with not implemented, file and line for unsupported features', () => {
    const r = runtime().runAnonymous(`System.debug('ok');\nObject xs = [FIND 'x' IN ALL FIELDS RETURNING Account UPDATE TRACKING];`, 'script.apex');
    expect(r.debug).toHaveLength(1);
    expect(r.notImplemented).toBe('not implemented: SOSL with UPDATE (script.apex:2:13)');
  });

  it('stops on a declared type it does not know instead of guessing', () => {
    const r = runtime().runAnonymous(`List<Account> xs = null;`, 'script.apex');
    expect(r.notImplemented).toBe('not implemented: type Account (script.apex:1:6)');
  });

  it('reports unknown native methods as not implemented', () => {
    const r = runtime().runAnonymous(`System.foo(1);`);
    expect(r.notImplemented).toMatch(/^not implemented: System\.foo\(Integer\)/);
  });

  it('stops on Map.putAll(List) for a key type that is not recorded', () => {
    const r = runtime().runAnonymous(`new Map<Object, SObject>().putAll(new List<SObject>());`);
    expect(r.notImplemented).toMatch(/^not implemented: Map<Object, X>\.putAll\(List\)/);
  });

  it('reports syntax errors as compile problems', () => {
    const r = runtime().runAnonymous(`Integer x = ;`);
    expect(r.compiled).toBe(false);
    expect(r.compileProblem).toMatch(/<anonymous>:1:/);
  });

  it('words a syntax error in one line: the first thing it could not read, and where', () => {
    expect(runtime().runAnonymous(`Integer x = ;\nString = 1 2;`).compileProblem).toBe("<anonymous>:1:13 unexpected ';'.");
    expect(runtime().runAnonymous(`if (true) {`).compileProblem).toBe('<anonymous>:1:12 unexpected end of file.');
    expect(runtime().runAnonymous(`Integer x = 1\nSystem.debug(x);`).compileProblem).toBe("<anonymous>:2:1 unexpected 'System'.");
  });

  it('keeps the JS stack of a native method that broke, in a test method and in a script', () => {
    const boom: NativeClasses = { name: 'test/boom', register: (r) => r.defineClass('Boom', { statics: { go: { params: [], returns: 'void', impl: () => (null as unknown as { x(): null }).x() } } }) };
    const rt = createRuntime({ nativeClasses: [...builtInClasses, boom], ...connectedPorts() });
    rt.loadClass('@IsTest class T { @IsTest static void a() { Boom.go(); } }', 'T.cls');
    const [method] = rt.runTests('T').methods;
    expect(method!.message).toMatch(/^Napex bug: Boom\.go threw TypeError/);
    expect(method!.stackTrace).toMatch(/TypeError[\s\S]*\n\s+at /);
    const { exception } = rt.runAnonymous('Boom.go();');
    expect(exception).toMatchObject({ type: 'Napex bug', message: expect.stringMatching(/^Boom\.go threw TypeError/), stackTrace: expect.stringMatching(/\n\s+at /) });
  });

  it('resolves unqualified calls two levels deep inside a class', () => {
    const rt = runtime();
    rt.loadClass(
      `public class Chain {
         public static Integer f() { return g(); }
         static Integer g() { return h(); }
         static Integer h() { return 7; }
       }`,
      'Chain.cls',
    );
    const r = rt.runAnonymous(`Integer h() { return -1; }\nSystem.debug(Chain.f());`);
    expect(r.notImplemented).toBeNull();
    expect(r.debug[0]?.message).toBe('7');
  });

  it('fails loudly on a superclass it cannot find', () => {
    const rt = runtime();
    rt.loadClass(
      `public class Init extends Missing {
         public static Integer one() { return 1; }
       }`,
      'Init.cls',
    );
    const r = rt.runAnonymous(`System.debug(Init.one());`);
    expect(r.debug).toEqual([]);
    expect(r.notImplemented).toMatch(/^not implemented: superclass Missing of Init \(Init\.cls:1:\d+\)$/);
  });

  it('rejects cyclic inheritance instead of hanging', () => {
    const rt = runtime();
    rt.loadClass(`public virtual class CycA extends CycB {}`, 'CycA.cls');
    rt.loadClass(`public virtual class CycB extends CycA {}`, 'CycB.cls');
    const r = rt.runAnonymous(`System.debug(new CycA());`);
    expect(r.compiled).toBe(false);
    expect(r.compileProblem).toMatch(/Circular definition/);
  });

  it('finds an overload declared in a superclass when the subclass has another', () => {
    const rt = runtime();
    const r = rt.runAnonymous(
      `class P { public String f(Integer i) { return 'int'; } }
class C extends P { public String f(String s) { return 'str'; } }
System.debug(new C().f(1) + new C().f('x'));`,
    );
    expect(r.notImplemented).toBeNull();
    expect(r.debug[0]?.message).toBe('intstr');
  });

  it('dispatches an override whose parameter type names the library namespace', () => {
    const rt = runtime();
    rt.loadClass(`public virtual class Base { public class Ctx {} public virtual String hook(Ctx c) { return 'base'; } public String run() { return hook(new Ctx()); } }`, 'Base.cls', 'lib');
    rt.loadClass(`public class Sub extends lib.Base { public override String hook(lib.Base.Ctx c) { return 'sub'; } }`, 'Sub.cls');
    const r = rt.runAnonymous(`System.debug(new Sub().run());`);
    expect(r.notImplemented).toBeNull();
    expect(r.debug[0]?.message).toBe('sub');
  });

  it('takes native classes beside the built-in ones', () => {
    const rt = createRuntime({
      ...connectedPorts(),
      nativeClasses: [
        ...builtInClasses,
        {
          name: 'test/answer',
          register: (r) =>
            r.defineClass('Answer', {
              namespace: 'Acme',
              statics: { get: { params: [], returns: 'Integer', impl: () => ({ t: 'Integer', v: 42 }) } },
            }),
        },
      ],
    });
    expect(rt.runAnonymous(`System.debug(Answer.get() + Acme.Answer.get());`).debug[0]?.message).toBe('84');
  });

  it.each([
    [`Decimal.valueOf('1E-999999999').toPlainString();`, 'spans more than 100000 places'],
    [`Decimal.valueOf('1E-999999999').format();`, 'spans more than 100000 places'],
    [`Datetime d = Datetime.newInstanceGmt(2024, 1, 1) + Decimal.valueOf('1E999999999');`, 'past the last Datetime'],
  ])('stops at a Decimal too large to work with: %s', (script, gap) => {
    expect(runtime().runAnonymous(script).notImplemented).toContain(gap);
  });
});
