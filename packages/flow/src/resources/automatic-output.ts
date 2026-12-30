// Flow runner: the outputs an Apex action or a subflow stores under its own name (`storeOutputAutomatically`), which a later `{!Element.output}` reads: those of its last call, and nothing before the first (case core/042, flow questions of #185).

import { childText, type FlowElement, type FlowVariable, type XmlNode } from '@napex/schema';
import { temporalOf, type Value } from '@napex/apex-model';
import type { Build, Frame, Read } from '../running/compiled.ts';
import { flowGap } from '../running/gap.ts';
import { elementNamed, named } from './resources.ts';

const UNRECORDED = { t: 'String', v: 'unrecorded output' } as const satisfies Value;

export const storesAutomatically = (el: FlowElement): boolean =>
  childText(el.node, 'storeOutputAutomatically') === 'true' && (el.kind === 'subflows' || (el.kind === 'actionCalls' && childText(el.node, 'actionType') === 'apex'));

interface AutomaticOutput {
  element: FlowElement;
  output: string;
  slot: number;
  variable: FlowVariable | undefined;
}

export function automaticOutput(b: Build, reference: string): AutomaticOutput | undefined {
  const [owner = '', output] = reference.split('.');
  const element = output === undefined || b.existingSlot(owner) !== undefined ? undefined : elementNamed(b, owner);
  if (!element || !storesAutomatically(element)) return undefined;
  const callee = element.kind === 'subflows' ? b.resolveFlow(childText(element.node, 'flowName') ?? '') : undefined;
  const variable = callee && named(callee.def.variables, output!);
  return { element, output: output!, slot: b.outputSlot(owner, output!.toLowerCase()), variable };
}

export function compileAutomaticRead(b: Build, found: AutomaticOutput): Read {
  const { element, output, slot } = found;
  return (fr) => {
    const v = fr.slots[slot]!;
    if (v === UNRECORDED) throw flowGap(fr, element.name, `reading ${output}, an output the org's recordings do not pin down (not an output of what was called, or a record or collection of an Apex action)`);
    return v;
  };
}

const mentions = (node: XmlNode, pattern: RegExp): number => (node.text.match(pattern)?.length ?? 0) + node.children.reduce((sum, child) => sum + mentions(child, pattern), 0);

export const namedMoreThanOnce = (b: Build, reference: string): boolean => mentions(b.def.node, new RegExp(`(?<=^\\s*|\\{!\\s*)${reference.replaceAll('.', '\\.')}(?=\\.|\\s*\\}|\\s*$)`, 'gi')) > 1;

const GROUPED_FROM = 1000;

export function compileTemplateOutput(element: string, { variable, output }: AutomaticOutput, read: Read): Read {
  return (fr) => {
    const v = read(fr);
    const unrecorded = temporalOf(v)?.kind === 'Datetime' ? 'a DateTime' : v?.t !== 'Decimal' ? undefined : variable?.dataType === 'Currency' ? 'a Currency' : Math.abs(v.v.toNumber()) >= GROUPED_FROM ? `a number of ${GROUPED_FROM} or more` : undefined;
    if (unrecorded) throw flowGap(fr, element, `${output}, ${unrecorded}, in a text template`);
    return v;
  };
}

function store(b: Build, owner: string, fr: Frame, result: ReadonlyMap<string, Value>, kept: (v: Value) => Value): void {
  for (const [name, slot] of b.outputSlots(owner)) {
    const key = [...result.keys()].find((k) => k.toLowerCase() === name);
    fr.slots[slot] = key === undefined ? UNRECORDED : kept(result.get(key)!);
  }
}

export const storeSubflowOutputs = (b: Build, owner: string, fr: Frame, outputs: ReadonlyMap<string, Value>): void => store(b, owner, fr, outputs, (v) => v);

export const storeActionOutputs = (b: Build, owner: string, fr: Frame, result: ReadonlyMap<string, Value>): void => store(b, owner, fr, result, (v) => (v?.t === 'Ref' ? UNRECORDED : v));
