// What `napex check` asks a retrieve for when source reaches a field the schema lacks: a field under the name the Metadata API holds it by, the object's definition, a record type, or nothing.

import type { OpenedProject } from '@napex/project';

/** The relationships and fields an object's own file switches on: activities, history, sharing. */
const FROM_DEFINITION = new Set(['tasks', 'events', 'activityhistories', 'openactivities', 'emails', 'lastactivitydate', 'histories', 'shares']);

export type Retrievable =
  | { as: 'field'; name: string }
  | { as: 'object'; name: string }
  /** No name retrieves it: it follows from another item, `recordTypes` of the object or one already listed. */
  | { as: 'recordType'; object: string }
  | { as: 'nothing' };

/** A custom field of Task or Event is a field of Activity, which is where it is retrieved from. */
export function retrievedName(object: string, field: string): string {
  return `${/^(task|event)$/i.test(object) && /__c$/i.test(field) ? 'Activity' : object}.${field}`;
}

/** The lowercase names of the objects whose definition the source holds. An object file with no settings, as a retrieve of its fields writes, is none. */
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

/** `<CustomObject/>`: an object file that says nothing of its object. */
export const isStubObjectFile = (xml: string): boolean => /<CustomObject\b[^>]*?(\/>|>\s*<\/CustomObject>)/.test(xml);

/** A `__r` name the line iterates, indexes, sizes or holds as a List is a child relationship: its lookup is a field of another object, which the name does not say. */
export const usedAsChildren = (line: string, name: string): boolean =>
  new RegExp(`\\b${name}\\s*(\\[|\\??\\.\\s*(size|isEmpty)\\s*\\()|:\\s*[\\w.?]*\\b${name}\\s*\\)|\\bList<\\w+>\\s+\\w+\\s*=\\s*[\\w.?]*\\b${name}\\s*;`, 'i').test(line);

export function retrievable(object: string, field: string, defined: Set<string>): Retrievable {
  const key = field.toLowerCase();
  if (key === 'recordtypeid') return { as: 'recordType', object };
  if (FROM_DEFINITION.has(key)) return /__c$/i.test(object) && !defined.has(object.toLowerCase()) ? { as: 'object', name: object } : { as: 'nothing' };
  return { as: 'field', name: retrievedName(object, field) };
}
