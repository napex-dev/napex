// Flow runner: what an assignment does to a record collection: Add and Add at Start put copies of records into a new list, Count counts its items (flow questions of #179).

import type { XmlNode } from '@napex/schema';
import { feature, safeToShow, referenceName, decimal, Decimal, sobjectOf, type Value } from '@napex/apex-model';
import type { Build, Frame, Read, Write } from '../running/compiled.ts';
import { flowGap } from '../running/gap.ts';
import { automaticOutput, calledSlot } from './automatic-output.ts';
import { copyToCollect, isCollection, itemsOf } from './collections.ts';
import { doubleForm } from './number-scale.ts';
import { compileRead, compileWrite } from './references.ts';
import { isText } from './variable-types.ts';
import { findsFirstRecord, resourceNamed, variableNamed } from './flow-reference.ts';

type Item = (fr: Frame) => void;

interface Source {
  holds: 'record' | 'records';
}

function sourceOf(b: Build, node: XmlNode | undefined): Source | undefined {
  const value = node?.children[0];
  if (value?.name !== 'elementReference') return undefined;
  const resource = resourceNamed(b.def, value.text);
  switch (resource?.kind) {
    case 'variable':
      return resource.variable.objectType ? { holds: resource.variable.isCollection ? 'records' : 'record' } : undefined;
    case 'loop item':
      return { holds: 'record' };
    case 'found records':
      return { holds: findsFirstRecord(resource.element) ? 'record' : 'records' };
    default:
      return undefined;
  }
}

const isRecord = (v: Value): boolean => v?.t === 'Ref' && !!sobjectOf(v.v);

export function recordCollection(b: Build, name: string): string | undefined {
  const variable = variableNamed(b.def, name);
  return variable?.isCollection ? variable.objectType : undefined;
}

export function compileRecordAdd(b: Build, element: string, target: string, operator: 'Add' | 'AddAtStart', value: Read, node: XmlNode | undefined): Item {
  const object = recordCollection(b, target)!;
  const source = sourceOf(b, node);
  const current = compileRead(b, element, target);
  const write = compileWrite(b, element, target);
  const unbuilt = feature`assignment operator ${safeToShow(operator)} on ${referenceName(target)} of anything but a record variable, a loop item or what Get Records found`;
  if (!source) return b.gap(element, unbuilt);
  return (fr) => {
    const gap = () => flowGap(fr, element, unbuilt.text);
    const before = current(fr);
    const added = value(fr);
    let more: Value[];
    if (source.holds === 'record') {
      if (added !== null && !isRecord(added)) throw gap();
      more = [copyToCollect(added)];
    } else {
      if (added !== null && !isCollection(added)) throw gap();
      more = itemsOf(added).map(copyToCollect);
      if (!more.length && before === null && operator === 'Add') more = [null];
    }
    const held = itemsOf(before);
    write(fr, fr.host.typedList(object, operator === 'Add' ? [...held, ...more] : [...more, ...held]));
  };
}

export function compileCount(b: Build, element: string, target: string, value: Read, node: XmlNode | undefined): Item {
  const source = sourceOf(b, node);
  const variable = variableNamed(b.def, target);
  const write: Write = compileWrite(b, element, target);
  const from = node?.children[0];
  const ofAction = from?.name === 'elementReference' && automaticOutput(b, from.text)?.element.kind === 'actionCalls';
  if ((source?.holds !== 'records' && !ofAction) || variable?.dataType !== 'Number' || variable.isCollection) return b.gap(element, feature`assignment operator AssignCount on ${referenceName(target)} of anything but a record collection`);
  return (fr) => {
    write(fr, decimal(doubleForm(Decimal.fromInt(itemsOf(value(fr)).length))));
  };
}

function holdsRecords(b: Build, reference: string): boolean {
  if (recordCollection(b, reference)) return true;
  const stored = automaticOutput(b, reference);
  return stored?.element.kind === 'actionCalls' || (!!stored?.variable?.isCollection && !!stored.variable.objectType);
}

function emptyTextsBeforeCall(b: Build, target: string, value: Read, reference: string): Read {
  const variable = variableNamed(b.def, target);
  const stored = variable?.isCollection && isText({ ...variable, isCollection: false }) ? automaticOutput(b, reference) : undefined;
  if (stored?.element.kind !== 'actionCalls') return value;
  const called = b.slotOf(calledSlot(stored.element.name));
  return (fr) => value(fr) ?? (fr.slots[called] === null ? fr.host.typedList('String', []) : null);
}

export function emptyWhenUnset(b: Build, target: string, value: Read, node: XmlNode | undefined): Read {
  const object = recordCollection(b, target);
  const from = node?.children[0];
  if (from?.name !== 'elementReference') return value;
  if (!object) return emptyTextsBeforeCall(b, target, value, from.text);
  if (!holdsRecords(b, from.text)) return value;
  return (fr) => value(fr) ?? fr.host.typedList(object, []);
}
