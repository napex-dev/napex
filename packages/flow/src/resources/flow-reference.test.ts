// What a flow reference gives for each kind of flow resource in each use, and that the order of the elements in the file changes no answer (flow questions of #425).

import { describe, expect, it } from 'vitest';
import { NotImplementedError, findField, setField, sobjectOf, string, type ApexObject, type Value } from '@napex/apex-model';
import { assign, fakeFlows, flow, listValue, literal, record, reference, startAt, textsGiven, to, variable, widget } from '../running/fake-flow-host.ts';
import { unbuiltSteps } from '../running/unbuilt-steps.ts';

const child = flow('Child', startAt('Say') + assign('Say', 'out', literal('sub')) + variable('out', 'String', 'output'));
const template = (name: string, text: string) => `<textTemplates><name>${name}</name><text>${text}</text></textTemplates>`;
const formula = (name: string, expression: string) => `<formulas><name>${name}</name><dataType>String</dataType><expression>${expression}</expression></formulas>`;
const stores = '<storeOutputAutomatically>true</storeOutputAutomatically>';
const call = (next?: string, extra = stores) => `<subflows><name>Same</name><flowName>Child</flowName>${extra}${to(next)}</subflows>`;
const act = (type: string, extra = stores) => `<actionCalls><name>Same</name><actionName>Act</actionName><actionType>${type}</actionType>${extra}${to('Use')}</actionCalls>`;
const get = (extra: string) => `<recordLookups><name>Same</name><getFirstRecordOnly>true</getFirstRecordOnly><object>Widget__c</object>${extra}${to('Use')}</recordLookups>`;
const create = (extra: string) => `<recordCreates><name>Same</name><object>Widget__c</object>${extra}${to('Use')}</recordCreates>`;
const pick = (decision: string, rule: string, left: string) =>
  `<decisions><name>${decision}</name><rules><name>${rule}</name><conditionLogic>and</conditionLogic><conditions><leftValueReference>${left}</leftValueReference><operator>IsNull</operator><rightValue><booleanValue>true</booleanValue></rightValue></conditions>${to('Use')}</rules>${to('Use', 'defaultConnector')}</decisions>`;

const KINDS: Record<string, string> = {
  variable: variable('Same', 'String', 'input'),
  constant: `<constants><name>Same</name><dataType>String</dataType><value>${literal('const')}</value></constants>`,
  formula: formula('Same', '"f"'),
  template: template('Same', 'text'),
  outcome: pick('Pick', 'Same', 'vOut'),
  'loop item': `<loops><name>Same</name><collectionReference>vTexts</collectionReference>${to('Use', 'nextValueConnector')}</loops>`,
  'found record': get(stores),
  'created Id': create(stores),
  'subflow that stores': call('Use'),
  'action that stores': act('apex'),
  'subflow that stores nothing': call('Use', ''),
  'assignment': assign('Same', 'vPad', literal('x'), 'Use'),
  'decision': pick('Same', 'Yes', 'vPad'),
  'lookup into a variable': get('<outputAssignments><assignToReference>vPad</assignToReference><field>Name</field></outputAssignments>'),
  'creation that stores nothing': create(''),
  'action that stores nothing': act('apex', ''),
  'sort': `<collectionProcessors><name>Same</name>${to('Use')}</collectionProcessors>`,
  'transform': `<transforms><name>Same</name>${stores}${to('Use')}</transforms>`,
  'name of nothing': '',
};

const item = (operator: string, target: string, value: string) => `<assignments><name>Use</name><assignmentItems><assignToReference>${target}</assignToReference><operator>${operator}</operator><value>${value}</value></assignmentItems></assignments>`;
const USES = {
  read: assign('Use', 'vOut', reference('same')),
  field: assign('Use', 'vOut', reference('Same.Name')),
  write: assign('Use', 'Same', literal('new')),
  calculate: item('Add', 'Same', literal('+')),
  filter: `<recordLookups><name>Use</name><object>Widget__c</object>${stores}<filters><field>Name</field><operator>EqualTo</operator><value>${reference('Same')}</value></filters></recordLookups>`,
  template: assign('Use', 'vOut', reference('T')) + template('T', '[{!Same}]'),
  formula: assign('Use', 'vOut', reference('F')) + formula('F', '{!Same}'),
};

const row = record(widget, { Id: 'a01000000000001', Name: 'found' });
const host = {
  evaluateFormula: textsGiven,
  save: (_: unknown, rows: readonly ApexObject[]) => (rows.forEach((made) => setField(sobjectOf(made)!, findField(widget, 'Id')!, string('a01000000000002'))), []),
  queryMany: (queries: readonly unknown[]) => queries.map(() => [row]),
  invocable: () => ({ inputs: [], outputs: [{ name: 'back', type: { name: 'String' } }], call: (requests: readonly unknown[]) => requests.map(() => new Map([['back', string('acted')]])) }),
};

function outcomeOf(kind: string, use: keyof typeof USES): unknown {
  const starts = kind === 'outcome' ? 'Pick' : /<(variables|constants|formulas|textTemplates)>/.test(KINDS[kind]!) || !KINDS[kind] ? 'Use' : 'Same';
  const first = kind === 'sort' || kind === 'transform' ? 'Use' : starts;
  const definition = flow('Main', startAt(first) + USES[use] + KINDS[kind] + variable('vOut', 'String', 'output') + variable('vPad') + variable('vTexts', 'String', 'input', true));
  const flows = fakeFlows([definition, child], host as never);
  try {
    const { vOut } = flows.invoke({ Same: string('var'), vTexts: listValue([string('a')]) } as Record<string, Value>);
    return use === 'filter' ? 'reads' : use === 'write' || use === 'calculate' ? 'writes' : vOut;
  } catch (e) {
    if (!(e instanceof NotImplementedError)) throw e;
    return 'Gap';
  }
}

const USES_IN_ORDER = Object.keys(USES) as (keyof typeof USES)[];
const GAPS = ['Gap', 'Gap', 'Gap', 'Gap', 'Gap', 'Gap', '{}'];
const EMPTY_IN_A_TEMPLATE = ['Gap', 'Gap', 'Gap', 'Gap', 'Gap', '[]', '{}'];
const ID = 'a01000000000002';

const ANSWERS: Record<string, unknown[]> = {
  variable: ['var', 'Gap', 'writes', 'writes', 'reads', '[var]', '{"same":"var"}'],
  constant: ['Gap', 'Gap', 'Gap', 'Gap', 'reads', 'Gap', '{}'],
  formula: ['{}', 'Gap', 'Gap', 'Gap', 'reads', '[{}]', '{}'],
  template: ['text', 'Gap', 'Gap', 'Gap', 'reads', '[text]', '{}'],
  outcome: GAPS,
  'loop item': ['a', 'Gap', 'writes', 'Gap', 'reads', '[a]', '{"same":"a"}'],
  'found record': ['Gap', 'found', 'writes', 'Gap', 'Gap', '[[object Object]]', '{}'],
  'created Id': [ID, 'Gap', 'writes', 'Gap', 'reads', `[${ID}]`, `{"same":"${ID}"}`],
  'subflow that stores': GAPS,
  'action that stores': GAPS,
  'subflow that stores nothing': EMPTY_IN_A_TEMPLATE,
  'assignment': EMPTY_IN_A_TEMPLATE,
  'decision': EMPTY_IN_A_TEMPLATE,
  'lookup into a variable': GAPS,
  'creation that stores nothing': GAPS,
  'action that stores nothing': GAPS,
  'sort': GAPS,
  'transform': GAPS,
  'name of nothing': GAPS,
};

describe('each kind of flow resource in each use', () => {
  it.each(Object.keys(KINDS))('%s', (kind) => {
    expect(USES_IN_ORDER.map((use) => outcomeOf(kind, use))).toEqual(ANSWERS[kind]);
  });
});

describe('the stored output of a called element', () => {
  const bare = assign('Never', 'vOut', reference('Same'));
  const reads = (parts: string[]) => fakeFlows([flow('Main', startAt('Same') + parts.join('') + variable('vOut', 'String', 'output')), child], host as never).invoke();
  const use = (output: string) => assign('Use', 'vOut', reference(`Same.${output}`));

  it.each([['subflow', call('Use'), 'out', 'sub'], ['called Apex class', act('apex'), 'back', 'acted']])('of a %s is the same wherever an element that reads the bare name stands', (_, called, output, value) => {
    expect(reads([bare, called, use(output)])).toEqual({ vOut: value });
    expect(reads([called, use(output), bare])).toEqual({ vOut: value });
  });
});

describe('a reference to what cannot be read', () => {
  const stepsOf = (kind: string) => unbuiltSteps(new Map([['child', child]]), flow('Main', startAt('Use') + USES.read + KINDS[kind] + variable('vOut', 'String', 'output'))).map((s) => `${s.step}: ${s.reason}`);

  it.each([
    ['transform', 'the output of an element that is not built (transforms)'],
    ['subflow that stores', 'all the outputs an element stored as one value'],
    ['creation that stores nothing', 'whether an element did anything'],
    ['assignment', 'an element that stores nothing'],
  ])('of a %s is listed as a step that is not built', (kind, reason) => {
    expect(stepsOf(kind)).toEqual([`Use: reading same, ${reason}`]);
  });

  it('stops no interview that never reaches it', () => {
    const body = startAt('Done') + assign('Done', 'vOut', literal('done')) + USES.read + KINDS.transform + variable('vOut', 'String', 'output');
    expect(fakeFlows([flow('Main', body)]).invoke()).toEqual({ vOut: 'done' });
  });
});
