// Checker: declarations — what a class or interface may extend and implement (case compile/291).

import type * as A from '@napex/apex-parser';
import type { Checker } from '../checker.ts';
import { PRIMITIVES } from '../types/static-type.ts';
import type { UserClass } from './classes.ts';
import { platformInterface, takesTypeArgument } from './platform-interfaces.ts';

const NOT_INTERFACES = new Set([...Object.keys(PRIMITIVES), 'object', 'sobject', 'list', 'set', 'map', 'exception']);

const HOMES: Record<string, string> = { batchable: 'database', stateful: 'database', inboundemailhandler: 'messaging', schedulable: 'system' };

function wrongNamespace(written: string): boolean {
  const parts = written.toLowerCase().split('.');
  const home = HOMES[parts.at(-1)!];
  return !!home && (parts.length > 1 ? parts[0] !== home : home !== 'system');
}

export function checkHierarchy(ck: Checker, cls: UserClass, shown: (ref: A.TypeRef) => string) {
  const d = cls.decl;
  const at = d.loc;
  const userType = (ref: A.TypeRef) => ck.table.lookup(ref.name, cls.outer ?? cls);
  if (d.typeKind === 'class' && d.extends) {
    const parent = userType(d.extends);
    const extendable = () => parent!.decl.modifiers.some((m) => m === 'virtual' || m === 'abstract');
    if (parent && circular(ck, cls)) ck.report(`Circular definition: ${parent.name}`, at);
    else if (parent?.decl.typeKind === 'interface' || (!parent && platformInterface(d.extends))) ck.report(`Invalid class: ${d.extends.name}`, at);
    else if (parent ? !extendable() && !ck.table.foreignBase(parent) : PRIMITIVES[d.extends.name.toLowerCase()]) ck.report(`Non-virtual, non-abstract type cannot be extended: ${parent?.name ?? d.extends.name}`, at);
  }
  for (const [i, ref] of d.implements.entries()) {
    if (d.implements.findIndex((other) => other.name.toLowerCase() === ref.name.toLowerCase()) !== i) ck.report(`Interface already implemented: ${ref.name}`, at);
    const found = userType(ref);
    const platform = !found && platformInterface(ref);
    if (!found && wrongNamespace(ref.name)) ck.report(`Invalid type: ${ref.name}`, at);
    else if (found === cls) ck.report(`Circular definition: ${cls.name}`, at);
    else if (found ? found.decl.typeKind !== 'interface' : NOT_INTERFACES.has(ref.name.toLowerCase())) ck.report(`Invalid interface: ${shown(ref)}`, at);
    else if (platform) {
      if (takesTypeArgument(platform) && !ref.args.length) ck.report(`No type arguments provided for a parameterized type: ${platform.name}`, at);
    } else if (!found) {
      const native = ck.natives.findClass(ref.name);
      if (native && ck.natives.namespaceRequired(ref.name)) ck.report(`Invalid type: ${ref.name}`, at);
      else ck.resolveRef(ref, cls);
    }
  }
}

function circular(ck: Checker, cls: UserClass): boolean {
  const seen = new Set<UserClass>();
  for (let c = ck.table.superOf(cls); c && !seen.has(c); c = ck.table.superOf(c)) {
    if (c === cls) return true;
    seen.add(c);
  }
  return cls.decl.extends!.name.toLowerCase() === cls.decl.name.toLowerCase();
}
