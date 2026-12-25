import { describe, expect, it } from 'vitest';
import { defineNativeClasses } from '@napex/apex-model';
import { connectedPorts } from '@napex/project';
import { createRuntime } from '@napex/apex-interpreter';
import { builtInClasses } from '@napex/apex-classes';

const broken = (): never => (null as unknown as { v: never }).v;

const brokenClasses = defineNativeClasses({
  name: 'test/broken',
  register(r) {
    r.defineClass('Broken', {
      statics: { call: { params: [], returns: 'void', impl: broken } },
      instance: { use: { params: [], returns: 'void', impl: broken } },
      constructors: [{ params: [], impl: () => {} }],
      properties: { State: { type: 'Integer', get: broken } },
      getters: { Held: { type: 'Integer', get: broken } },
    });
  },
});

const caught = (statement: string) => `try { ${statement} } catch (Exception e) {} finally { System.debug('finally'); }`;

const source = `@IsTest private class T {
  @IsTest static void a() { ${caught('Broken.call();')} }
  @IsTest static void b() { ${caught('new Broken().use();')} }
  @IsTest static void c() { ${caught('Integer i = Broken.State;')} }
  @IsTest static void d() { ${caught('Integer i = new Broken().Held;')} }
  @IsTest static void passes() {}
}`;

describe('a JS error out of a native method', () => {
  const runtime = createRuntime({ nativeClasses: [...builtInClasses, brokenClasses], ...connectedPorts() });
  runtime.loadClass(source, 'T.cls');
  const methods = runtime.runTests('T').methods;

  it.each([
    ['a', 'Broken.call'],
    ['b', 'Broken.use'],
    ['c', 'Broken.State'],
    ['d', 'Broken.Held'],
  ])('fails %s, past its catch, naming %s and asking for a report', (name, method) => {
    const m = methods.find((x) => x.name === name)!;
    expect(m.outcome).toBe('Fail');
    expect(m.message).toContain(`${method} threw TypeError`);
    expect(m.message).toContain('Please report it');
    expect(m.notImplemented).toBeUndefined();
    expect(m.debug).toEqual([]);
  });

  it('leaves the other methods to run', () => {
    expect(methods.find((x) => x.name === 'passes')!.outcome).toBe('Pass');
  });
});
