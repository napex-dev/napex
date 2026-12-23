// The classes the source's flows call as Apex actions, which no Apex source names: reachability adds them once their flow can run.

import type { XmlNode } from '@napex/mirror';
import type { Project, SourceClass } from './sources.ts';

/** The `actionName` of every Apex action (`actionCalls` with `actionType` apex) under `node`. */
function apexActions(node: XmlNode, out: string[] = []): string[] {
  if (node.name === 'actionCalls') {
    const text = (n: string) => node.children.find((c) => c.name === n)?.text.trim();
    if (text('actionType') === 'apex' && text('actionName')) out.push(text('actionName')!);
  }
  for (const c of node.children) apexActions(c, out);
  return out;
}

/** A flow that calls classes, and the object, lowercase, whose saves run it. */
export interface CallingFlow {
  object: string | undefined;
  calls: readonly SourceClass[];
}

const callingFlows = new WeakMap<Project, readonly CallingFlow[]>();

/** The project's flows that call classes of it as Apex actions, read from their XML once. */
export function flowsCalling(project: Project): readonly CallingFlow[] {
  let flows = callingFlows.get(project);
  if (!flows) {
    flows = [...project.flows.values()].flatMap((flow) => {
      // A package's class is `ns__Class` in the flow and `ns.Class` in the project.
      const calls = apexActions(flow.node).flatMap((name) => project.classes.get(name.toLowerCase()) ?? project.classes.get(name.replace(/^([A-Za-z0-9]+)__(?=[A-Za-z])/, '$1.').toLowerCase()) ?? []);
      return calls.length ? [{ object: flow.start.object?.toLowerCase(), calls }] : [];
    });
    callingFlows.set(project, flows);
  }
  return flows;
}

/**
 * The classes called as Apex actions by the project's flows that can run: a record-triggered flow whose object the
 * reached code names, and any flow without an object (autolaunched, called by another flow or by Apex).
 */
export function flowActionClasses(project: Project, names: ReadonlySet<string>): SourceClass[] {
  return flowsCalling(project).flatMap(({ object, calls }) => (object && !names.has(object) ? [] : calls));
}
