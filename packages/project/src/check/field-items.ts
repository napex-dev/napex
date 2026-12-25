// What `napex check` makes of the fields the checker reached and the schema lacks: the item to retrieve for each, and the problems that only say the same.

import type { OpenedProject, SourceUnit } from '../open/index.ts';
import type { MissingField } from '@napex/apex-type-checker';
import { recordTypeMessage, type Hint } from './hints.ts';
import { definedObjects, retrievable, usedAsChildren, type MissingKind, type Problem } from './retrievable.ts';

export interface FieldItems {
  add(kind: MissingKind, name: string, file?: string): void;
  hasRecordType(object: string): boolean;
  hint(hint: Omit<Hint, 'files'>, file: string): void;
}

const at = (l: { file: string; line: number; col: number }) => `${l.file}:${l.line}:${l.col}`;

function fieldOfProblem(message: string): { object?: string; field: string } | undefined {
  const named = /^Field does not exist: (\w+) on (\w+)$/.exec(message) ?? /No such column '(\w+)' on entity '(\w+)'/.exec(message);
  if (named) return { object: named[2]!, field: named[1]! };
  const bare = /^Variable does not exist: (\w+)$/.exec(message);
  return bare ? { field: bare[1]! } : undefined;
}

export function fieldItems(project: OpenedProject, problems: Problem[], reached: MissingField[], units: Iterable<SourceUnit>, out: FieldItems): Problem[] {
  const standardMissing = new Set(project.missingStandard.map((n) => n.toLowerCase()));
  const defined = definedObjects(project);
  const lines = new Map([...units].map((u) => [u.file, u.source.split('\n')]));
  const listed = new Set<string>();
  const unlisted = new Map<string, Problem>();

  const list = (object: string, field: string, file: string): boolean => {
    const r = retrievable(object, field, defined);
    if (r.as === 'field' || r.as === 'object') out.add(r.as, r.name, file);
    else if (r.as === 'recordType' && out.hasRecordType(r.object)) return true;
    else {
      if (r.as === 'recordType') out.hint({ kind: 'recordType', object: r.object, message: recordTypeMessage(r.object) }, file);
      return false;
    }
    return true;
  };

  for (const f of reached) {
    if (standardMissing.has(f.object.toLowerCase())) continue;
    if (f.written && usedAsChildren(lines.get(f.loc.file)?.[f.loc.line - 1] ?? '', f.written)) continue;
    const name = f.written ?? f.field;
    const key = `${at(f.loc)}:${name.toLowerCase()}`;
    if (list(f.object, f.field, f.loc.file)) listed.add(key);
    else unlisted.set(key, { message: `Field does not exist: ${name} on ${f.object}`, loc: f.loc });
  }

  const rest: Problem[] = [];
  for (const p of problems) {
    const m = fieldOfProblem(p.message);
    const key = m && `${at(p.loc)}:${m.field.toLowerCase()}`;
    if (key && listed.has(key)) continue;
    if (key && unlisted.delete(key)) rest.push(p);
    else if (!m?.object || !list(m.object, m.field, p.loc.file)) rest.push(p);
  }
  return [...rest, ...unlisted.values()];
}
