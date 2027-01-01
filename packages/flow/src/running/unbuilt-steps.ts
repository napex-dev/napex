// Flow runner: the steps of a flow that a run would stop at, as compiling it tells them, for `napex gaps`. A Gap that depends on a value is not among them.

import { feature } from '@napex/apex-model';
import { childText, type FlowDefinition, type XmlNode } from '@napex/schema';
import { compiledFlow, type Flows } from './compile.ts';
import type { UnbuiltStep } from './compiled.ts';

const targetsOf = (node: XmlNode): string[] => [...(node.name === 'targetReference' ? [node.text.trim()] : []), ...node.children.flatMap(targetsOf)];

function unreached(def: FlowDefinition): ReadonlySet<string> {
  const left = new Map(def.elements);
  const next = [def.start.connector ?? childText(def.node, 'startElementReference') ?? ''];
  for (const name of next) {
    const el = left.get(name);
    if (!el) continue;
    left.delete(name);
    next.push(...targetsOf(el.node));
  }
  return new Set(left.keys());
}

export function unbuiltSteps(flows: Flows, def: FlowDefinition): UnbuiltStep[] {
  const known = new Map<FlowDefinition, UnbuiltStep[]>();
  const stepsOf = (of: FlowDefinition): UnbuiltStep[] => {
    const held = known.get(of);
    if (held) return held;
    const found: UnbuiltStep[] = [];
    known.set(of, found);
    const skipped = unreached(of);
    found.push(...compiledFlow(flows, of).unbuilt.filter((s) => !skipped.has(s.step)));
    for (const el of of.elements.values()) {
      const name = el.kind === 'subflows' && !skipped.has(el.name) ? childText(el.node, 'flowName') : undefined;
      const callee = name ? flows.get(name.toLowerCase()) : undefined;
      if (callee && stepsOf(callee).length) {
        const { text: reason, general } = feature`the subflow ${name!}, which has a step that is not built`;
        found.push({ step: el.name, reason, general });
      }
    }
    return found;
  };
  return [...new Map(stepsOf(def).map((s) => [`${s.step}\n${s.reason}`, s])).values()];
}
