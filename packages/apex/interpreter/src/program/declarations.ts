// What a class declares, and the key an object holds a field under.

import type * as A from '@napex/apex-parser';
import type { ApexObject } from '@napex/apex-model';
import type { UserClass } from '@napex/apex-type-checker';

export function members(decl: A.ClassDecl): (A.FieldDecl | A.PropertyDecl)[] {
  return [...decl.fields, ...decl.properties].sort((a, b) => a.loc.line - b.loc.line || a.loc.col - b.loc.col);
}

export function fieldKey(obj: ApexObject, declaredBy: UserClass, name: string): string {
  return obj.type.name === declaredBy.name ? name : `${declaredBy.decl.name}.${name}`;
}
