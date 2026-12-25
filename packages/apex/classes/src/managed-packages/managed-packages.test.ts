import { describe, expect, it } from 'vitest';
import { fromSymbolTables, type SymbolTable } from '@napex/real-org';
import { connectedPorts } from '@napex/project';
import { createRuntime } from '@napex/apex-interpreter';
import { fakeSource, builtInClasses, packageStub, type PackageSignatures } from '@napex/apex-classes';

const g = ['global'];
const gs = ['global', 'static'];

const tables: SymbolTable[] = [
  {
    name: 'Acme.Log',
    tableDeclaration: { modifiers: g },
    constructors: [],
    methods: [
      { name: 'error', modifiers: gs, returnType: 'Entry', parameters: [{ name: 'm', type: 'String' }, { name: 'e', type: 'Exception' }] },
      { name: 'size', modifiers: gs, returnType: 'Integer', parameters: [] },
      { name: 'save', modifiers: gs, returnType: 'void', parameters: [{ name: 'how', type: 'Mode' }] },
      { name: 'hidden', modifiers: ['public', 'static'], returnType: 'void', parameters: [] },
    ],
    properties: [],
    innerClasses: [{ name: 'Mode', tableDeclaration: { modifiers: g }, methods: [], innerClasses: [] }],
  },
  {
    name: 'Acme.Entry',
    tableDeclaration: { modifiers: g },
    constructors: [{ name: 'Entry', modifiers: g, parameters: [{ name: 'text', type: 'String' }] }],
    methods: [{ name: 'text', modifiers: g, returnType: 'String', parameters: [] }, { name: 'records', modifiers: g, returnType: 'List', parameters: [] }],
    properties: [],
    innerClasses: [],
  },
  { name: 'Acme.Internal', tableDeclaration: { modifiers: ['public'] }, methods: [] },
];

const sigs = fromSymbolTables('Acme', tables);

function run(script: string, fakes: string[] = []) {
  const rt = createRuntime({ nativeClasses: [...builtInClasses, packageStub(sigs)], ...connectedPorts() });
  for (const [i, f] of fakes.entries()) rt.loadClass(f, `fake${i}.cls`, 'Acme');
  return rt.runAnonymous(script);
}
const lines = (r: ReturnType<typeof run>) => r.debug.map((d) => d.message);

describe('signatures from SymbolTables', () => {
  it('keeps global classes and members, and qualifies same-package types', () => {
    const log = sigs.classes.find((c) => c.name === 'Log')!;
    expect(sigs.classes.map((c) => c.name)).toEqual(['Entry', 'Log']);
    expect(log.methods.map((m) => m.name)).toEqual(['error', 'size', 'save']);
    expect(log.methods[0]).toEqual({
      name: 'error',
      static: true,
      params: [{ name: 'm', type: 'String' }, { name: 'e', type: 'Exception' }],
      returns: 'Acme.Entry',
    });
    expect(log.methods[2]!.params[0]!.type).toBe('Acme.Log.Mode');
    expect(log.inner.map((c) => c.name)).toEqual(['Mode']);
  });

  it('leaves erased generic types as the org reports them', () => {
    expect(sigs.classes[0]!.methods[1]!.returns).toBe('List');
  });
});

describe('package stub', () => {
  it('returns null from every method and does nothing for void ones', () => {
    const r = run(`
      System.debug(Acme.Log.size());
      System.debug(Acme.Log.error('x', new DmlException('y')));
      Acme.Log.save(null);
      Acme.Entry e = new Acme.Entry('t');
      System.debug(e.text());`);
    expect(r.notImplemented).toBeNull();
    expect(lines(r)).toEqual(['null', 'null', 'null']);
  });

  it('stops on a method the package does not have', () => {
    expect(run(`Acme.Log.nope();`).notImplemented).toMatch(/^not implemented: Acme\.Log\.nope\(\)/);
  });
});

describe('fakes', () => {
  const logFake = `
    global class Log {
      static Integer count = 0;
      global static Acme.Entry error(String m, Exception e) {
        count++;
        return new Acme.Entry(m + ': ' + e.getMessage());
      }
      global static Integer size() { return count; }
      public static void reset() { count = 0; }
    }`;

  it('override the static methods they declare; the rest stay stubbed', () => {
    const r = run(
      `Acme.Log.error('a', new DmlException('b'));
       Acme.Log.error('c', new DmlException('d'));
       Acme.Log.save(null);
       System.debug(Acme.Log.size());
       Acme.Log.reset();
       System.debug(Acme.Log.size());`,
      [logFake],
    );
    expect(r.notImplemented).toBeNull();
    expect(lines(r)).toEqual(['2', '0']);
  });

  it('override instance methods, and use the stub constructor when they declare none', () => {
    const entryFake = `global class Entry { global String text() { return 'faked'; } }`;
    const r = run(`Acme.Entry e = new Acme.Entry('t'); System.debug(e.text()); System.debug(e.records());`, [entryFake]);
    expect(r.notImplemented).toBeNull();
    expect(lines(r)).toEqual(['faked', 'null']);
  });

  const builderFake = `global class Entry {
    String t;
    Entry() { t = 'built'; }
    global Entry setRecord(String r) { t = t + '+' + r; return this; }
    global String text() { return t; }
  }`;
  const logBuilderFake = `global class Log { global static Acme.Entry error(String m, Exception e) { return new Acme.Entry(); } }`;

  it('can declare a constructor the package does not list, and it runs', () => {
    const r = run(`System.debug(Acme.Log.error('m', null).setRecord('r').text());`, [builderFake, logBuilderFake]);
    expect(r.notImplemented).toBeNull();
    expect(lines(r)).toEqual(['built+r']);
  });

  it('keep a declared constructor out of reach of code outside the Fake', () => {
    const r = run(`Acme.Entry e = new Acme.Entry();`, [builderFake]);
    expect(r.compiled).toBe(false);
    expect(r.compileProblem).toMatch(/Constructor not defined: \[Entry\]/);
  });

  it('can call stubbed members of their own class unqualified', () => {
    const fake = `global class Log { global static Integer size() { save(null); return 7; } }`;
    expect(lines(run(`System.debug(Acme.Log.size());`, [fake]))).toEqual(['7']);
  });

  it('are instances of the stubbed type', () => {
    const entryFake = `global class Entry { }`;
    const r = run(`Object e = new Acme.Entry('t'); System.debug(e instanceof Acme.Entry);`, [entryFake]);
    expect(lines(r)).toEqual(['true']);
  });
});

describe('fake source', () => {
  it('writes every method with exact signatures, returning null like the stub', () => {
    const src = fakeSource(sigs, 'log');
    expect(src).toContain('global class Log {');
    expect(src).toContain('  global static Acme.Entry error(String m, Exception e) { return null; }');
    expect(src).toContain('  global static void save(Acme.Log.Mode how) {}');
    expect(src).not.toContain('hidden');
  });

  it('writes only the named methods, and constructors only for the full class', () => {
    expect(fakeSource(sigs, 'Log', ['size'])).toMatch(/global class Log \{\n  global static Integer size\(\) \{ return null; \}\n\}/);
    expect(fakeSource(sigs, 'Entry')).toContain('global Entry(String text) {}');
    expect(fakeSource(sigs, 'Entry', ['text'])).not.toContain('global Entry(');
  });

  it('gives erased collections Object arguments, and drops overloads that become the same', () => {
    const erased: PackageSignatures = {
      namespace: 'Acme',
      classes: [
        {
          name: 'Job',
          constructors: [],
          properties: [],
          inner: [],
          methods: [
            { name: 'run', static: false, params: [{ name: 'xs', type: 'List' }], returns: 'Map' },
            { name: 'run', static: false, params: [{ name: 'ys', type: 'List' }], returns: 'Map' },
          ],
        },
      ],
    };
    const src = fakeSource(erased, 'Job');
    expect(src.match(/run\(/g)).toHaveLength(1);
    expect(src).toContain('global Map<Object, Object> run(List<Object> xs) { return null; }');
  });

  it('runs as written: a generated fake behaves like the stub until edited', () => {
    const src = fakeSource(sigs, 'Log').replace('global static Integer size() { return null; }', 'global static Integer size() { return 42; }');
    expect(lines(run(`System.debug(Acme.Log.size()); System.debug(Acme.Log.error('x', new DmlException('y')));`, [src]))).toEqual(['42', 'null']);
  });

  it('names what is missing', () => {
    expect(() => fakeSource(sigs, 'Nope')).toThrow('Acme has no global class Nope. Its classes: Entry, Log');
    expect(() => fakeSource(sigs, 'Log', ['nope'])).toThrow('Acme.Log has no method nope');
  });
});

describe('a stub class with properties and interfaces', () => {
  const global = { properties: [], inner: [], constructors: [{ params: [] }], methods: [] };
  const acme = packageStub({
    namespace: 'Acme',
    classes: [
      { ...global, name: 'Named', constructors: [] },
      { ...global, name: 'Hook', interfaces: ['Acme.Named'], properties: [{ name: 'Name', type: 'String', static: false }, { name: 'ON', type: 'Boolean', static: true }] },
    ],
  });
  const debugged = (script: string) => {
    const r = createRuntime({ nativeClasses: [...builtInClasses, acme], ...connectedPorts() }).runAnonymous(script);
    return r.compileProblem ?? r.notImplemented ?? r.debug.map((d) => d.message);
  };

  it('holds what is written to a property, and null before that', () => {
    expect(debugged(`Acme.Hook h = new Acme.Hook(); System.debug(h.Name); h.Name = 'x'; System.debug(h.Name);
      System.debug(Acme.Hook.ON); Acme.Hook.ON = true; System.debug(Acme.Hook.ON);`)).toEqual(['null', 'x', 'null', 'true']);
  });

  it('is an instance of its interfaces', () => {
    expect(debugged(`Acme.Named n = new Acme.Hook(); System.debug(n instanceof Acme.Hook); Object o = n; System.debug(o instanceof Acme.Named);`)).toEqual(['true', 'true']);
  });
});
