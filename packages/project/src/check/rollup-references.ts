// What `napex check` finds missing behind the roll-up summary fields of source: the child object, and its lookup, summarized and filter fields.

import type { OpenedProject } from '../open/index.ts';

export interface RollupReference {
  object: string;
  field?: string;
  file: string;
}

function fieldFilesByName(project: OpenedProject): (object: string, field: string) => string | undefined {
  const files = new Map<string, string>();
  for (const { tree, namespace } of project.sources) {
    if (namespace) continue;
    for (const o of tree.objects()) {
      for (const f of o.fields) files.set(`${o.name}.${f.name}`.toLowerCase(), f.path);
      if (o.retrieved) for (const m of o.retrieved.text().matchAll(/<fields>\s*<fullName>(\w+)<\/fullName>/g)) files.set(`${o.name}.${m[1]}`.toLowerCase(), o.retrieved.path);
    }
  }
  return (object, field) => files.get(`${object}.${field}`.toLowerCase());
}

export function rollupReferences(project: OpenedProject): RollupReference[] {
  const fileOf = fieldFilesByName(project);
  const out: RollupReference[] = [];
  for (const object of project.schema.sobjectNames()) {
    if (!project.sources.some((s) => !s.namespace && s.tree.objects().some((o) => o.name === object))) continue;
    for (const f of project.schema.sobject(object)!.fields) {
      const file = f.rollup && fileOf(object, f.name);
      if (!file) continue;
      const { child, field, summarized, filters = [] } = f.rollup!;
      const d = project.schema.sobject(child);
      if (!d) {
        if (child.includes('__')) out.push({ object: child, file });
        continue;
      }
      if (d.partial || d.missingFromStandard) continue;
      const has = new Set(d.fields.map((x) => x.name.toLowerCase()));
      for (const name of [field, ...(summarized ? [summarized] : []), ...filters.map((x) => x.field)]) {
        if (/__c$/i.test(name) && !has.has(name.toLowerCase())) out.push({ object: d.name, field: name, file });
      }
    }
  }
  return out;
}
