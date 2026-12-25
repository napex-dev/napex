// What `napex check` asks a retrieve for when source reaches a field the schema lacks: a field under the name the Metadata API holds it by, the object's definition, a record type, or nothing.

import type { OpenedProject } from '../open/index.ts';

export type MissingKind = 'object' | 'field' | 'class' | 'label' | 'customPermission' | 'flow' | 'picklistValue' | 'recordType' | 'profile' | 'permissionSet' | 'globalValueSet';

export interface MissingItem {
  kind: MissingKind;
  name: string;
  files: string[];
}

export interface Problem {
  message: string;
  loc: { file: string; line: number; col: number };
}

const FROM_DEFINITION = new Set(['tasks', 'events', 'activityhistories', 'openactivities', 'emails', 'lastactivitydate', 'histories', 'shares']);

export type Retrievable =
  | { as: 'field'; name: string }
  | { as: 'object'; name: string }
  | { as: 'recordType'; object: string }
  | { as: 'nothing' };

export function retrievedName(object: string, field: string): string {
  return `${/^(task|event)$/i.test(object) && /__c$/i.test(field) ? 'Activity' : object}.${field}`;
}

export function definedObjects(project: OpenedProject): Set<string> {
  const defined = new Set<string>();
  for (const { tree, namespace } of project.sources) {
    for (const o of tree.objects()) {
      const file = o.retrieved ?? o.meta;
      if (!file || isStubObjectFile(file.text())) continue;
      defined.add(o.name.toLowerCase());
      if (namespace) defined.add(`${namespace}__${o.name}`.toLowerCase());
    }
  }
  return defined;
}

export const isStubObjectFile = (xml: string): boolean => /<CustomObject\b[^>]*?(\/>|>\s*<\/CustomObject>)/.test(xml);

export const usedAsChildren = (line: string, name: string): boolean =>
  new RegExp(`\\b${name}\\s*(\\[|\\??\\.\\s*(size|isEmpty)\\s*\\()|:\\s*[\\w.?]*\\b${name}\\s*\\)|\\bList<\\w+>\\s+\\w+\\s*=\\s*[\\w.?]*\\b${name}\\s*;`, 'i').test(line);

export function retrievable(object: string, field: string, defined: Set<string>): Retrievable {
  const key = field.toLowerCase();
  if (key === 'recordtypeid') return { as: 'recordType', object };
  if (FROM_DEFINITION.has(key)) return /__c$/i.test(object) && !defined.has(object.toLowerCase()) ? { as: 'object', name: object } : { as: 'nothing' };
  return { as: 'field', name: retrievedName(object, field) };
}
