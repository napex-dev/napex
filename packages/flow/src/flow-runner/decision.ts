// Flow runner: the Decision element, which goes on along the connector of the first rule whose conditions hold, or the default one.

import { childrenNamed, type FlowElement } from '@napex/mirror';
import type { Build } from './compile.ts';
import type { Element } from './compiled.ts';
import { compileConditions } from './conditions.ts';

export function compileDecision(b: Build, el: FlowElement): Element {
  const rules = childrenNamed(el.node, 'rules').map((rule) => ({ holds: compileConditions(b, el.name, rule), next: b.link(rule) }));
  const otherwise = b.link(el.node, 'defaultConnector');
  return {
    name: el.name,
    run(fr) {
      const rule = rules.find((r) => r.holds(fr));
      return rule ? rule.next() : otherwise();
    },
  };
}
