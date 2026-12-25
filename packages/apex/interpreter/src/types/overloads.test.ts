import { afterEach, describe, expect, it } from 'vitest';
import { Run } from '../run/run.ts';
import { runAnonymous } from '../host/entry.ts';
import { runHost } from '../host/run-host.ts';
import { Program } from '../program/program.ts';
import { World } from '../program/world.ts';
import { parseAnonymous, parseClass, setParseCache } from '@napex/apex-parser';
import { connectedPorts } from '@napex/project';
import { createRuntime } from '@napex/apex-interpreter';
import { CheckCache, allClasses, buildClass } from '@napex/apex-type-checker';
import { builtInClasses } from '@napex/apex-classes';
import { NativeRegistry } from '../program/registry.ts';

function debug(classes: string[], script: string, checkCache?: CheckCache): string[] {
  const rt = createRuntime({ nativeClasses: builtInClasses, ...connectedPorts(), checkCache });
  for (const source of classes) rt.loadClass(source, `${/(?:class|interface) (\w+)/.exec(source)![1]}.cls`);
  const result = rt.runAnonymous(script);
  expect(result.compileProblem ?? result.notImplemented ?? result.exception).toBeNull();
  return result.debug.map((d) => d.message);
}

const BASE = `public virtual class Base {
  public virtual String f(Object o) { return 'base object'; }
  public virtual String f(String s) { return 'base string'; }
}`;
const CHILD = `public class Child extends Base {
  public override String f(Object o) { return 'child object'; }
  public String f(Integer i) { return 'child integer'; }
  public String viaSuper(Object o) { return super.f(o); }
}`;

describe('a chosen overload', () => {
  it('runs the override of the signature the static types chose, not one the value would fit better', () => {
    expect(debug([BASE, CHILD], `Object o = 1; Base b = new Child(); System.debug(b.f(o)); System.debug(((Child) b).viaSuper(o));`)).toEqual(['child object', 'base object']);
  });

  it('runs the implementation of a chosen interface method', () => {
    const iface = `public interface Named { String of(Object o); String of(String s); }`;
    const impl = `public class Impl implements Named { public String of(Object o) { return 'object'; } public String of(String s) { return 'string'; } }`;
    expect(debug([iface, impl], `Named n = new Impl(); Object o = 'x'; System.debug(n.of(o)); System.debug(n.of('x'));`)).toEqual(['object', 'string']);
  });

  it('holds for constructors and this(…) chains, unqualified calls and script methods', () => {
    const cls = `public class Built {
      public String which;
      public Built(Object o) { which = 'object'; }
      public Built(String s) { which = 'string'; }
      public Built(Object o, Boolean chain) { this(o); }
      public static String f(Object o) { return 'object'; }
      public static String f(String s) { return 'string'; }
      public static String unqualified(Object o) { return f(o); }
    }`;
    const script = `String g(Object o) { return 'object'; } String g(String s) { return 'string'; }
      Object o = 'x';
      System.debug(new Built(o).which); System.debug(new Built(o, true).which); System.debug(Built.unqualified(o)); System.debug(g(o));`;
    expect(debug([cls], script)).toEqual(['object', 'object', 'object', 'object']);
  });

  it('is chosen from the run-time values where no checker ran', () => {
    const natives = new NativeRegistry();
    for (const p of builtInClasses) natives.use(p);
    const source = `public class Pick { public static String f(Integer i) { return 'integer'; } public static String f(String s) { return 'string'; } }`;
    const classes = new Map(allClasses(buildClass(parseClass(source))));
    const interp = new Run(runHost, new Program({ natives, classes, world: new World(natives, classes) }));
    runAnonymous(interp, parseAnonymous(`System.debug(Pick.f(1)); System.debug(Pick.f('x'));`));
    expect(interp.debugLog.map((d) => d.message)).toEqual(['integer', 'string']);
  });
});

describe('a choice on an AST that runs share', () => {
  afterEach(() => setParseCache(undefined));

  it('is each run’s own', () => {
    const kept = new Map<string, string>();
    setParseCache({ get: (k) => kept.get(k), set: (k, v) => void kept.set(k, v) });
    const caller = `public class Caller {
      public static String f(Object o) { return 'object'; }
      public static String f(String s) { return 'string'; }
      public static String run() { return f(Dep.value()); }
    }`;
    const dep = (type: string) => `public class Dep { public static ${type} value() { return 'x'; } }`;
    const script = 'System.debug(Caller.run());';
    const checkCache = new CheckCache();
    expect(debug([caller, dep('String')], script, checkCache)).toEqual(['string']);
    expect(debug([caller, dep('Object')], script, checkCache)).toEqual(['object']);
    expect(debug([caller, dep('String')], script, checkCache)).toEqual(['string']);
  });
});
