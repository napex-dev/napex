// Interpreter: world — one set of loaded classes, and what has been worked out about them. What a compiled form resolved holds for one world (docs/explanation/design/language.md).

import type * as A from '@napex/apex-parser';
import type { ApexObject } from '@napex/apex-model';
import { ClassTable, type UserClass } from '@napex/apex-type-checker';
import type { NativeClass, NativeRegistry } from './registry.ts';

export interface FoundMethod {
  m: A.MethodDecl;
  owner: UserClass;
}

export class ClassInfo {
  readonly world: World;
  readonly cls: UserClass;
  lineage?: readonly UserClass[];
  nativeBase?: NativeClass | null;
  typeNames?: ReadonlySet<string>;
  fieldKeys?: readonly string[];
  staticNames?: readonly string[];
  readonly lookups = new Map<string, UserClass | null>();
  readonly implementations = new Map<A.MethodDecl, FoundMethod | null>();
  readonly byArity = new Map<string, FoundMethod | null>();
  readonly acceptedBy = new Map<string, boolean>();

  constructor(world: World, cls: UserClass) {
    this.world = world;
    this.cls = cls;
  }
}

export class World {
  readonly natives: NativeRegistry;
  readonly classes: ReadonlyMap<string, UserClass>;
  readonly scriptClasses: ReadonlyMap<string, UserClass>;
  readonly table: ClassTable;
  private readonly unnamed = new Map<string, A.ClassDecl | undefined>();
  readonly nativeAccepted = new Map<string, Map<string, boolean>>();
  readonly sobjectAccepted = new Map<string, Map<string, boolean>>();
  private readonly infos = new Map<UserClass, ClassInfo>();

  constructor(natives: NativeRegistry, classes: ReadonlyMap<string, UserClass>, scriptClasses: ReadonlyMap<string, UserClass> = new Map()) {
    this.natives = natives;
    this.classes = classes;
    this.scriptClasses = scriptClasses;
    this.table = new ClassTable(classes as Map<string, UserClass>, scriptClasses as Map<string, UserClass>);
    this.table.resolved = this.unnamed;
  }

  dependsOn(key: string): boolean {
    return this.unnamed.has(key);
  }

  info(cls: UserClass): ClassInfo {
    let info = this.infos.get(cls);
    if (!info) this.infos.set(cls, (info = new ClassInfo(this, cls)));
    return info;
  }

  named(key: string): UserClass | undefined {
    return this.scriptClasses.get(key) ?? this.classes.get(key);
  }

  withScript(scriptClasses: ReadonlyMap<string, UserClass>): World {
    return scriptClasses.size ? new World(this.natives, this.classes, scriptClasses) : this;
  }
}

export class Worlds {
  private readonly natives: NativeRegistry;
  private readonly made: { world: World; classes: Map<string, UserClass> }[] = [];

  constructor(natives: NativeRegistry) {
    this.natives = natives;
  }

  over(loaded: ReadonlyMap<string, UserClass>): World {
    for (const { world, classes } of this.made) {
      const added = [...loaded].filter(([key, cls]) => classes.get(key) !== cls);
      if (added.some(([key]) => classes.has(key) || world.dependsOn(key))) continue;
      for (const [key, cls] of added) classes.set(key, cls);
      return world;
    }
    const classes = new Map(loaded);
    const world = new World(this.natives, classes);
    this.made.unshift({ world, classes });
    this.made.length = Math.min(this.made.length, 4);
    return world;
  }
}

export function infoIn(world: World, obj: ApexObject): ClassInfo | undefined {
  const made = obj.user as ClassInfo | undefined;
  if (made === undefined || made.world === world) return made;
  const cls = world.named(obj.type.name.toLowerCase());
  return cls && world.info(cls);
}
