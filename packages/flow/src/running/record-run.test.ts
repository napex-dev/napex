import { describe, expect, it } from 'vitest';
import { assign, fakeFlows, flow, literal, read, record, recordStart, reference, sobjectNamed, variable, widget } from './fake-flow-host.ts';

const ordered = (order: number | undefined) => (order === undefined ? '' : `<triggerOrder>${order}</triggerOrder>`);

const before = (name: string, order?: number, extra = '') =>
  flow(name, `${assign('Put', '$Record.Tag__c', literal(name))}${ordered(order)}${recordStart('Put', 'RecordBeforeSave', extra)}`);

const chained = (name: string, order?: number) =>
  flow(name, `${assign('See', `$Record.Seen_${name}__c`, reference('$Record.Last__c'), 'Put')}${assign('Put', '$Record.Last__c', literal(name))}${ordered(order)}${recordStart('See', 'RecordBeforeSave')}`);

describe('flows on one object and trigger type', () => {
  const ran = (flows: ReturnType<typeof chained>[]) => {
    const object = sobjectNamed('Widget__c', ['Last__c', ...flows.map((f) => `Seen_${f.name}__c`)]);
    const row = record(object);
    fakeFlows(flows, {}, [object]).save([row], { object, phase: 'before' });
    const order = [read(row, 'Last__c') as string];
    while (read(row, `Seen_${order[0]}__c`) !== null) order.unshift(read(row, `Seen_${order[0]}__c`) as string);
    return order;
  };

  it('run by trigger order 1 to 1,000, then without a trigger order by API name, then 1,001 to 2,000, ties by API name', () => {
    const flows = [chained('Gamma'), chained('Late_B', 1500), chained('Beta'), chained('Zed', 1), chained('Late_A', 1500), chained('Alpha'), chained('Early_B', 10), chained('Early_A', 10), chained('High', 1001), chained('Edge', 1000)];
    expect(ran(flows)).toEqual(['Zed', 'Early_A', 'Early_B', 'Edge', 'Alpha', 'Beta', 'Gamma', 'High', 'Late_A', 'Late_B']);
  });

  it('run by API name, case-insensitively, when none has a trigger order, whatever order the object lists them in', () => {
    expect(ran([chained('gamma'), chained('Alpha'), chained('Beta')])).toEqual(['Alpha', 'Beta', 'gamma']);
  });
});

describe('flows without a trigger order', () => {
  const warningsOf = (flows: ReturnType<typeof before>[]) => {
    const run = fakeFlows(flows);
    run.save([record(widget)], { phase: 'before' });
    return run.warnings;
  };

  it('are named when more than one runs in a phase of a save', () => {
    expect(warningsOf([before('Zeta'), before('Alpha'), before('First', 1)])).toEqual([
      'flows Alpha and Zeta run before save on Widget__c: they have no trigger order, so the org runs them by activation date, which source does not hold, and this run took them by API name. Give each a trigger order',
    ]);
  });

  it('are not named when only one of them runs, or all have an order', () => {
    expect(warningsOf([before('Alpha'), before('First', 1), before('Last', 2000)])).toEqual([]);
  });
});

describe('one statement that writes one record twice', () => {
  const gated = `<filterLogic>and</filterLogic><filters><field>Name</field><operator>EqualTo</operator><value>${literal('mine')}</value></filters>`;
  const twice = (name: string) => [record(widget, { Id: 'a01', Name: name }), record(widget, { Id: 'a01', Name: name })];
  const flows = fakeFlows([flow('Sees', assign('Put', '$Record.Tag__c', literal('ran')) + recordStart('Put', 'RecordAfterSave', gated))]);

  it('is a gap where a record-triggered flow starts for it', () => {
    expect(() => flows.save(twice('mine'), { event: 'update', writesOneTwice: true })).toThrow('flow Sees: a statement that writes one record twice');
  });

  it('runs where none does, and for a statement that writes each record one way', () => {
    expect(flows.save(twice('other'), { event: 'update', writesOneTwice: true })).toEqual([]);
    expect(flows.save(twice('mine'), { event: 'update' })).toEqual([]);
  });
});

describe('entry conditions', () => {
  it('do not reach a comparison not built when one before it already fails', () => {
    const filters = `<filterLogic>and</filterLogic><filters><field>Name</field><operator>EqualTo</operator><value>${literal('other')}</value></filters><filters><field>Tag__c</field><operator>IsEmpty</operator><value>${literal('x')}</value></filters>`;
    const flows = fakeFlows([flow('Gated', assign('Put', '$Record.Tag__c', literal('ran')) + recordStart('Put', 'RecordBeforeSave', filters))]);
    const row = record(widget, { Name: 'mine' });
    flows.save([row], { phase: 'before' });
    expect(read(row, 'Tag__c')).toBeNull();
    expect(() => flows.save([record(widget, { Name: 'other' })], { phase: 'before' })).toThrow('condition 2, operator IsEmpty');
  });

  const filtered = (name: string, operator: string, value: string, extra = '', field = 'Name') =>
    before(name, undefined, `${extra}<filters><field>${field}</field><operator>${operator}</operator><value>${value}</value></filters>`);
  const save = (definition: ReturnType<typeof before>, stated = {}) => {
    const rows = [record(widget, { Name: 'yes' }), record(widget, { Name: 'no' })];
    fakeFlows([definition, flow('Unused', variable('vCopy'))], stated).save(rows, { phase: 'before', flows: [definition.name] });
    return rows.map((r) => read(r, 'Tag__c'));
  };
  const text = literal('w');
  const yes = '<booleanValue>true</booleanValue>';
  const isNull = '<filters><field>Name</field><operator>IsNull</operator><value><booleanValue>false</booleanValue></value></filters>';

  it('start the flow for the rows the filters admit', () => {
    expect(save(filtered('By_Name', 'EqualTo', literal('yes')))).toEqual(['By_Name', null]);
  });

  it.each([
    ['StartsWith', 'YE', [true, false]],
    ['EndsWith', 'O', [false, true]],
    ['In', 'yes', [false, false]],
    ['NotIn', 'yes', [true, true]],
  ])('start the flow for the rows %s %s admits', (operator, value, admitted) => {
    expect(save(filtered('By_Text', operator, literal(value))).map((tag) => tag !== null)).toEqual(admitted);
  });

  it('start the flow for the rows the formula admits', () => {
    const formula = before('By_Formula', undefined, '<filterFormula>{!$Record.Name} = "yes"</filterFormula>');
    expect(save(formula, { evaluateFormula: (f: { record: Parameters<typeof read>[0] }) => ({ t: 'Boolean', v: read(f.record, 'Name') === 'yes' }) })).toEqual(['By_Formula', null]);
  });

  it.each<[string, ReturnType<typeof before>, string]>([
    ['a comparison not built', filtered('A', 'IsEmpty', yes), 'flow A, its entry conditions: condition 1, operator IsEmpty'],
    ['an In on a field of an unrecorded type', filtered('I', 'In', text, '', 'Id'), 'flow I, its entry conditions: condition 1, operator In on a field of the type id'],
    ['an IsChanged whose value is text', filtered('B', 'IsChanged', literal('true')), 'flow B, its entry conditions: condition 1, operator IsChanged with a value of stringValue'],
    ['an IsNull whose value is a reference', filtered('C', 'IsNull', reference('vCopy')), 'flow C, its entry conditions: condition 1, operator IsNull with a value of elementReference'],
    ['GreaterThan on text', filtered('D', 'GreaterThan', '<numberValue>1</numberValue>'), 'flow D, its entry conditions: condition 1, operator GreaterThan on a String'],
    ['EqualTo on text and a number', filtered('E', 'EqualTo', '<numberValue>1</numberValue>'), 'flow E, its entry conditions: condition 1, operator EqualTo on a String and a Double'],
    ['a logic that lacks a condition', before('F', undefined, `<filterLogic>1 AND 2</filterLogic>${isNull}`), 'flow F, its entry conditions: condition logic 1 AND 2'],
    ['a logic left open', before('G', undefined, `<filterLogic>(1 AND 1</filterLogic>${isNull}`), 'flow G, its entry conditions: condition logic (1 AND 1'],
    ['a field the object lacks', filtered('H', 'IsChanged', yes, '', 'Gone__c'), 'flow H, its entry conditions: condition 1, a field Gone__c the object Widget__c lacks'],
  ])('are a gap for %s', (_, definition, message) => {
    expect(() => save(definition)).toThrow(message);
  });
});

describe('an IsChanged of a Decision on anything but a field of $Record', () => {
  it('is a gap naming flow and element', () => {
    const decision = `<decisions><name>Check</name><rules><name>Moved</name><conditionLogic>and</conditionLogic><conditions><leftValueReference>vCopy</leftValueReference><operator>IsChanged</operator><rightValue><booleanValue>true</booleanValue></rightValue></conditions></rules></decisions>`;
    const run = fakeFlows([flow('Var_Changed', `${variable('vCopy')}${decision}${recordStart('Check', 'RecordBeforeSave')}`)]);
    expect(() => run.save([record(widget)], { phase: 'before' })).toThrow('flow Var_Changed.Check: condition IsChanged on vCopy');
  });
});
