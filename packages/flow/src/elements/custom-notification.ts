// Flow runner: the action Send Custom Notification (spec #268, #202). Nothing is sent: the action is what it refuses, in the org's words.

import { childText, childrenNamed, hasChild, type FlowElement } from '@napex/schema';
import { feature, platformName, validId18, type Value } from '@napex/apex-model';
import type { Build, Element, Frame } from '../running/compiled.ts';
import { faultPath, refusal, refusedFault } from '../running/fault.ts';
import { flowGap } from '../running/gap.ts';
import { isCollection, itemsOf } from '../resources/collections.ts';
import { compileActionInput } from '../resources/constants.ts';

const INPUTS = ['customNotifTypeId', 'recipientIds', 'title', 'body', 'targetId'];

const NO_TARGET = "You can't send a custom notification without a navigation target. Specify either a Target ID or Target Page Reference on the Send Custom Notification action.";

const textOf = (v: Value): string => (v?.t === 'String' && v.v.trim() !== '' ? v.v : '');

const TAKES_UNRECORDED = new Set(['Group', 'Opportunity']);

interface Problem {
  message: string;
  code?: string;
}

const missing = (name: string): Problem => ({ message: `Missing required input parameter: ${name}`, code: 'REQUIRED_FIELD_MISSING' });

const invalid = (name: string): Problem => ({ message: `Invalid parameter value for: ${name}` });

export function compileCustomNotification(b: Build, el: FlowElement): Element {
  const written = childrenNamed(el.node, 'inputParameters').map((p) => ({ name: childText(p, 'name') ?? '', value: p.children.find((c) => c.name === 'value') }));
  const unbuilt = written.filter((i) => !INPUTS.includes(i.name)).map((i) => b.gap(el.name, feature`Send Custom Notification with the input ${platformName(i.name)}`));
  if (hasChild(el.node, 'outputParameters')) unbuilt.push(b.gap(el.name, feature`Send Custom Notification with an output`));
  const reads = new Map(written.filter((i) => INPUTS.includes(i.name)).map((i) => [i.name, compileActionInput(b, el.name, i.value)]));
  const onFault = hasChild(el.node, 'faultConnector') ? b.link(el.node, 'faultConnector') : undefined;
  const next = b.link(el.node);
  const gap = (fr: Frame, what: string, kind?: 'project-data') => flowGap(fr, el.name, what, kind);

  const missingInput = (fr: Frame, value: (name: string) => Value): Problem | undefined => {
    const names = ['customNotifTypeId', 'recipientIds', 'title', 'body'].filter((name) => (name === 'recipientIds' ? value(name) === null : textOf(value(name)) === ''));
    if (names.length > 1) throw gap(fr, `a custom notification without ${names.join(' and ')}`);
    return names[0] === undefined ? undefined : missing(names[0]);
  };

  const wrongType = (fr: Frame, value: Value): Problem | undefined => {
    const text = textOf(value);
    const id = validId18(text);
    const held = fr.host.idsOf('CustomNotificationType');
    if (id !== undefined && held.includes(id)) return undefined;
    if (id?.startsWith('0ML') && !held.length) throw gap(fr, `the notification type ${text}, of which the project's data holds none`, 'project-data');
    return invalid('customNotifTypeId');
  };

  const wrongRecipient = (fr: Frame, users: ReadonlySet<string>, value: Value): Problem | undefined => {
    const id = validId18(textOf(value));
    if (id === undefined) return invalid('recipientIds');
    if (users.has(id)) return undefined;
    const object = fr.host.sobjectByKeyPrefix(id.slice(0, 3))?.name;
    if (object === 'Account') return { message: 'Enable Account Team Selling to send notifications to account team' };
    if (object === undefined || TAKES_UNRECORDED.has(object)) throw gap(fr, `a custom notification to a ${object ?? 'record of no known object'}`);
    return invalid('recipientIds');
  };

  const wrongRecipients = (fr: Frame, items: Value[]): Problem | undefined => {
    const users = new Set(fr.host.idsOf('User'));
    const wrong = new Map(items.flatMap((item) => wrongRecipient(fr, users, item) ?? []).map((p) => [p.message, p]));
    if (wrong.size > 1) throw gap(fr, 'a custom notification to recipients that are wrong in two ways');
    return [...wrong.values()][0];
  };

  const wrongTarget = (value: Value): Problem | undefined => {
    const text = textOf(value);
    if (text === '') return { message: NO_TARGET };
    return validId18(text) === undefined ? invalid('targetId') : undefined;
  };

  const problemOf = (fr: Frame, value: (name: string) => Value): Problem | undefined => {
    const absent = missingInput(fr, value);
    if (absent) return absent;
    const recipients = value('recipientIds');
    if (!isCollection(recipients)) throw gap(fr, 'recipients of a custom notification that are no collection');
    if (!itemsOf(recipients).length) return { message: 'Missing parameter: recipientIds' };
    const type = wrongType(fr, value('customNotifTypeId'));
    const others = wrongRecipients(fr, itemsOf(recipients)) ?? wrongTarget(value('targetId'));
    if (type && others) throw gap(fr, 'a custom notification with a wrong type beside another wrong input');
    return type ?? others;
  };

  return {
    name: el.name,
    run(fr) {
      unbuilt[0]?.(fr);
      const given = new Map([...reads].map(([name, read]) => [name, read(fr)]));
      const problem = problemOf(fr, (name) => given.get(name) ?? null);
      if (!problem) return next();
      const { message, code } = problem;
      if (!onFault && fr.onEvent) throw gap(fr, `an unhandled custom notification fault in a platform event flow (${message})`);
      if (!onFault && fr.record && !code) throw gap(fr, `the status code of a custom notification fault in a record-triggered flow (${message})`);
      return { batch: refusal, request: refusedFault(code ?? 'FLOW_EXCEPTION', `${message}\n`, fr.host.runningTest()), then: next(), ...faultPath(onFault) };
    },
  };
}
