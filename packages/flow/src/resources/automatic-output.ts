// Flow runner: the outputs an Apex action or a subflow stores under its own name (`storeOutputAutomatically`), which a later `{!Element.output}` reads: those of its last call, and nothing before the first. Of an Apex action, numbers, texts, dates, records and lists of records or texts are kept (case core/042, flow questions of #185 and #201).

import { childText, type FlowElement, type FlowVariable, type XmlNode } from '@napex/schema';
import { boolean, sobjectOf, temporalOf, type InvocableParam, type Value } from '@napex/apex-model';
import type { Build, Frame, Read } from '../running/compiled.ts';
import { flowGap } from '../running/gap.ts';
import { GROUPED_FROM, named } from './resources.ts';
import { elementNamed } from './names.ts';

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
    if (v === UNRECORDED) throw flowGap(fr, element.name, `reading ${output}, an output the org's recordings do not pin down (not an output of what was called, or of an Apex type whose stored value no recording gives)`);
    return v;
  };
}

const mentions = (node: XmlNode, pattern: RegExp): number => (node.text.match(pattern)?.length ?? 0) + node.children.reduce((sum, child) => sum + mentions(child, pattern), 0);

export const namedMoreThanOnce = (b: Build, reference: string): boolean => mentions(b.def.node, new RegExp(`(?<=^\\s*|\\{!\\s*)${reference.replaceAll('.', '\\.')}(?=\\.|\\s*\\}|\\s*$)`, 'gi')) > 1;

export function compileTemplateOutput(element: string, { element: owner, variable, output }: AutomaticOutput, read: Read, ofRecord: boolean): Read {
  const ofAction = owner.kind === 'actionCalls';
  return (fr) => {
    const v = read(fr);
    if (ofAction && v?.t === 'Ref' && !temporalOf(v)) throw flowGap(fr, element, `${output}, a record or a collection an Apex action stored, in a text template`);
    if (ofAction && !ofRecord) return v;
    const unrecorded = temporalOf(v)?.kind === 'Datetime' ? 'a DateTime' : v?.t !== 'Decimal' ? undefined : variable?.dataType === 'Currency' ? 'a Currency' : Math.abs(v.v.toNumber()) >= GROUPED_FROM ? `a number of ${GROUPED_FROM} or more` : undefined;
    if (unrecorded) throw flowGap(fr, element, `${output}, ${unrecorded}, in a text template`);
    return v;
  };
}

function store(b: Build, owner: string, fr: Frame, result: ReadonlyMap<string, Value>, kept: (name: string, v: Value) => Value): void {
  for (const [name, slot] of b.outputSlots(owner)) {
    const key = [...result.keys()].find((k) => k.toLowerCase() === name);
    fr.slots[slot] = key === undefined ? UNRECORDED : kept(name, result.get(key)!);
  }
}

export const storeSubflowOutputs = (b: Build, owner: string, fr: Frame, outputs: ReadonlyMap<string, Value>): void => store(b, owner, fr, outputs, (_, v) => v);

function isRecorded(fr: Frame, { type }: InvocableParam, v: Value): boolean {
  const item = type.name.toLowerCase() === 'list' ? type.args?.[0]?.name : undefined;
  if (item !== undefined) return item.toLowerCase() === 'string' || fr.host.sobject(item) !== undefined;
  return v?.t !== 'Ref' || temporalOf(v)?.kind === 'Date' || !!sobjectOf(v.v);
}

export const calledSlot = (owner: string): string => `$called:${owner}`;

export function storeActionOutputs(b: Build, owner: string, fr: Frame, result: ReadonlyMap<string, Value>, declared: readonly InvocableParam[]): void {
  fr.slots[b.slotOf(calledSlot(owner))] = boolean(true);
  store(b, owner, fr, result, (name, v) => (isRecorded(fr, declared.find((p) => p.name.toLowerCase() === name)!, v) ? v : UNRECORDED));
}
