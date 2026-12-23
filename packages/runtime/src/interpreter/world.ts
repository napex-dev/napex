// Interpreter: world — one set of loaded classes, and what has been worked out about them. What a compiled form resolved holds for one world (docs/explanation/design/language.md).

import type * as A from '@napex/parser';
import type { ApexObject } from '@napex/plugin-api';
import type { UserClass } from '@napex/types';
import type { NativeClass, NativeRegistry } from '../registry.ts';
import type { FoundMethod } from '../interpreter.ts';
import type { Access } from './names.ts';

/** What is worked out about a source class, each once per world. An object of the class points at it (`ApexObject.user`). */
export class ClassInfo {
  readonly world: World;
  readonly cls: UserClass;
  /** null: it has none. */
  superclass?: UserClass | null;
  lineage?: readonly UserClass[];
  nativeBase?: NativeClass | null;
  typeNames?: ReadonlySet<string>;
  /** The storage keys of the instance fields and properties, superclasses' too, in the order objects hold them. */
  fieldKeys?: readonly string[];
  /** The static fields and properties by declared name, in source order. */
  staticNames?: readonly string[];
  /** What the field initializers set (interpreter/construct.ts). */
  staticTargets?: readonly (Access | undefined)[];
  instanceTargets?: readonly (Access | undefined)[];
  /** Type names looked up from the class's code, as written. */
  readonly lookups = new Map<string, UserClass | null>();
  /** What each chosen method runs on the class (interpreter/dispatch.ts). */
  readonly implementations = new Map<A.MethodDecl, FoundMethod | null>();
  /** Methods by lowercase name and number of parameters: `equals/1`. */
  readonly byArity = new Map<string, FoundMethod | null>();
  /** Whether a parameter of the written type takes the class's objects. */
  readonly acceptedBy = new Map<string, boolean>();

  constructor(world: World, cls: UserClass) {
    this.world = world;
    this.cls = cls;
  }
}

/**
 * Holds no state of a run, and nothing a run's own set of loaded classes decides: runs whose sets agree on every name either
 * code asked for share it (`Worlds`). What only the run knows, such as the class a string names, is asked of `Interpreter.classes`.
 */
export class World {
  readonly natives: NativeRegistry;
  /** Every class of the runs that share the world, by lowercase name. */
  readonly classes: ReadonlyMap<string, UserClass>;
  /** The classes declared in the anonymous script or trigger that runs. */
  readonly scriptClasses: ReadonlyMap<string, UserClass>;
  /** Lowercase names code asked for that no loaded class had. */
  readonly missed = new Set<string>();
  /** Whether a parameter type takes the objects of a native type, by the parameter, then the type. */
  readonly nativeAccepted = new Map<string, Map<string, boolean>>();
  /** The same for records, by the parameter, then the object. */
  readonly sobjectAccepted = new Map<string, Map<string, boolean>>();
  private readonly infos = new Map<UserClass, ClassInfo>();

  constructor(natives: NativeRegistry, classes: ReadonlyMap<string, UserClass>, scriptClasses: ReadonlyMap<string, UserClass> = new Map()) {
    this.natives = natives;
    this.classes = classes;
    this.scriptClasses = scriptClasses;
  }

  info(cls: UserClass): ClassInfo {
    let info = this.infos.get(cls);
    if (!info) this.infos.set(cls, (info = new ClassInfo(this, cls)));
    return info;
  }

  /** The class a script or the loaded classes have under the lowercase name. */
  named(key: string): UserClass | undefined {
    return this.scriptClasses.get(key) ?? this.classes.get(key);
  }

  /** The world of a script over the same loaded classes: itself when the script declares none. */
  withScript(scriptClasses: ReadonlyMap<string, UserClass>): World {
    return scriptClasses.size ? new World(this.natives, this.classes, scriptClasses) : this;
  }
}

/**
 * The worlds of the runtimes a session makes one after another from one project. A test class loads the classes its source can
 * reach, so the sets differ from one to the next and still agree on what every shared class's code names.
 */
export class Worlds {
  private readonly natives: NativeRegistry;
  private readonly made: { world: World; classes: Map<string, UserClass> }[] = [];

  constructor(natives: NativeRegistry) {
    this.natives = natives;
  }

  /** A world that has the loaded classes: one made before when nothing asked of it has another answer now, else a new one. */
  over(loaded: ReadonlyMap<string, UserClass>): World {
    for (const { world, classes } of this.made) {
      const added = [...loaded].filter(([key, cls]) => classes.get(key) !== cls);
      if (added.some(([key]) => classes.has(key) || world.missed.has(key))) continue;
      for (const [key, cls] of added) classes.set(key, cls);
      return world;
    }
    const classes = new Map(loaded);
    const world = new World(this.natives, classes);
    // The latest few are kept: a set that agrees with none of them is rare.
    this.made.unshift({ world, classes });
    this.made.length = Math.min(this.made.length, 4);
    return world;
  }
}

/** An object's source class as `world` has it: an object another set of classes made is found by its class's name. Undefined for a native object. */
export function infoIn(world: World, obj: ApexObject): ClassInfo | undefined {
  const made = obj.user as ClassInfo | undefined;
  if (made === undefined || made.world === world) return made;
  const cls = world.named(obj.type.name.toLowerCase());
  return cls && world.info(cls);
}
