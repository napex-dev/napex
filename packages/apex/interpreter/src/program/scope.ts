// What a body of Apex can name where it is compiled, and the frame that holds its values as it runs (docs/explanation/design/language.md).

import type * as A from '@napex/apex-parser';
import type { ApexObject, Value } from '@napex/apex-model';
import type { Marks } from '../coverage/coverage-lines.ts';
import type { UserClass } from '@napex/apex-type-checker';

export interface Local {
  slot: number;
  type: A.TypeRef;
}

class Slots {
  count = 0;
  readonly last = new Map<string, Local>();
}

export class Names {
  private readonly vars = new Map<string, Local>();
  private readonly parent: Names | null;
  readonly body: Slots;

  constructor(parent: Names | null = null) {
    this.parent = parent;
    this.body = parent ? parent.body : new Slots();
  }

  declare(name: string, type: A.TypeRef): Local {
    const key = name.toLowerCase();
    const ended = this.lookup(key) ? undefined : this.body.last.get(key);
    const local = { slot: ended ? ended.slot : this.body.count++, type };
    this.vars.set(key, local);
    this.body.last.set(key, local);
    return local;
  }

  lookup(name: string): Local | undefined {
    const key = name.toLowerCase();
    for (let n: Names | null = this; n; n = n.parent) {
      const found = n.vars.get(key);
      if (found) return found;
    }
    return undefined;
  }

  bound(name: string, locals: readonly (Value | undefined)[]): Value | undefined {
    const key = name.toLowerCase();
    for (let n: Names | null = this; n; n = n.parent) {
      const found = n.vars.get(key);
      const value = found && locals[found.slot];
      if (value !== undefined) return value;
    }
    const ended = this.body.last.get(key);
    return ended && locals[ended.slot];
  }
}

export interface Build {
  names: Names;
  readonly owned: boolean;
  readonly instance: boolean;
  readonly accessor?: string;
  readonly scriptMethod?: true;
  readonly census: boolean;
  readonly marks?: Marks;
}

export interface CallSite {
  readonly exprs: readonly A.Expr[];
  readonly b: Build;
}

export interface Frame {
  readonly owner: UserClass | undefined;
  readonly self: ApexObject | undefined;
  readonly locals: Value[];
  ret: Value;
}

export interface CodeFrame {
  readonly f: Frame;
  readonly b: Build;
}

export interface Calling {
  readonly site: CallSite;
  readonly owner: UserClass | undefined;
  readonly script: CodeFrame | undefined;
}
