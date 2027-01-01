import { findField, newSObject, NotImplementedError, sobjectOf, string, type ApexObject, type AskedRules, type LeavesOut, type RuleCriteria, type SObjectDescribe } from '@napex/apex-model';
import { describe, expect, it } from 'vitest';
import { fakeHost } from '../../../test/fake-host.ts';
import { deliverEvents, save, type FlowPort } from '../index.ts';

const field = (name: string, type: string, extra: object = {}) => ({ name, type, createable: true, updateable: true, nillable: true, ...extra });
const caseWith = (more: Partial<SObjectDescribe> = {}) =>
  ({ name: 'Ticket__c', keyPrefix: 'a01', fields: [field('Id', 'id'), field('Name', 'string'), field('Subject', 'string'), field('Shout__c', 'string', { formula: 'UPPER(Subject)' }), field('EntitlementId', 'reference', { referenceTo: ['Entitlement'] })], ...more }) as unknown as SObjectDescribe;
const entitlement = { name: 'Entitlement', keyPrefix: '550', fields: [field('Id', 'id'), field('Name', 'string'), field('SlaProcessId', 'string')] } as unknown as SObjectDescribe;
const ping = { name: 'Ping__e', fields: [field('ReplayId', 'string'), field('EventUuid', 'string'), field('Note__c', 'string')], eventProcesses: [{ name: 'OnPing' }] } as unknown as SObjectDescribe;

const subject = (value: string, of = 'Ticket__c'): RuleCriteria => ({ items: [{ field: `${of}.Subject`, operation: 'equals', value }] });
const ruled = (kind: 'assignmentRules' | 'autoResponseRules' | 'escalationRules', ...entries: RuleCriteria[]) => caseWith({ [kind]: [{ name: 'Route', entries }] });

const rowOf = (d: SObjectDescribe, values: Record<string, string>): ApexObject => {
  const row = newSObject(d);
  for (const [name, value] of Object.entries(values)) sobjectOf(row)!.fields.set(name.toLowerCase(), { name: findField(d, name)!.name, value: string(value) });
  return row;
};

function inserted(d: SObjectDescribe, values: Record<string, string>, { asks, onRecord, flows }: { asks?: AskedRules; onRecord?: AskedRules; flows?: FlowPort } = {}): string {
  const { host } = fakeHost([d, entitlement], {}, flows && { flows });
  const row = rowOf(d, values);
  if (onRecord) sobjectOf(row)!.asksRules = onRecord;
  try {
    save(host, { verb: 'insert', rows: [row], allOrNone: true, options: asks && { asksRules: asks } });
    return 'saved';
  } catch (err) {
    return (err as Error).message;
  }
}

const go = { Subject: 'go' };
const stay = { Subject: 'stay' };

describe('assignment rules', () => {
  const d = ruled('assignmentRules', subject('other'), subject('go'));

  it('stop a save that asks for them and meets an entry (case order/054)', () => {
    const gap = 'not implemented: assignment rule Route on Ticket__c';
    expect(inserted(d, go, { asks: { assignment: 'default' } })).toBe(gap);
    expect(inserted(d, go, { onRecord: { assignment: 'default' } })).toBe(gap);
  });

  it('leave a save that does not ask, or meets no entry (case order/053)', () => {
    expect(inserted(d, go)).toBe('saved');
    expect(inserted(d, stay, { asks: { assignment: 'default' } })).toBe('saved');
    expect(inserted(caseWith(), go, { asks: { assignment: 'default' } })).toBe('saved');
  });

  it('stop a save that names one by Id, which source does not hold', () => {
    expect(inserted(d, stay, { asks: { assignment: { id: '01Q000000000001' } } })).toBe('not implemented: assignment rule 01Q000000000001 on Ticket__c');
  });
});

describe('auto-response rules', () => {
  const d = ruled('autoResponseRules', subject('go'));

  it('stop only a save that asks for their email and meets an entry', () => {
    expect(inserted(d, go, { asks: { autoResponse: true } })).toBe('not implemented: auto-response rule Route on Ticket__c');
    expect(inserted(d, stay, { asks: { autoResponse: true } })).toBe('saved');
    expect(inserted(d, go)).toBe('saved');
  });
});

describe('conditions that cannot be told', () => {
  const item = (field: string, value: string) => ({ field: `Ticket__c.${field}`, operation: 'equals', value });
  const under = (criteria: RuleCriteria) => inserted(ruled('escalationRules', criteria), go);
  const needs = (what: string) => `not implemented: escalation rule Route on Ticket__c, whose conditions need rule criteria: ${what}`;

  it('stop a save on a calculated field and on a lookup, which source names by its record', () => {
    expect(under({ items: [item('Shout__c', 'GO')] })).toBe(needs('the criteria field Ticket__c.Shout__c, which is calculated'));
    expect(under({ items: [item('EntitlementId', 'Gold')] })).toBe(needs('a criteria item on a reference field'));
  });

  it('leave a save that another condition decides', () => {
    const calculated = item('Shout__c', 'GO');
    expect(under({ items: [calculated, item('Subject', 'stay')] })).toBe('saved');
    expect(under({ items: [calculated, item('Subject', 'go')], filter: '1 AND NOT 2' })).toBe('saved');
    expect(under({ items: [calculated, item('Subject', 'go')], filter: '1 OR 2' })).toBe('not implemented: escalation rule Route on Ticket__c');
  });
});

describe('escalation rules', () => {
  it('stop every save that meets an entry, and an entry without criteria is met', () => {
    const gap = 'not implemented: escalation rule Route on Ticket__c';
    expect(inserted(ruled('escalationRules', subject('go')), go)).toBe(gap);
    expect(inserted(ruled('escalationRules', {}), stay)).toBe(gap);
    expect(inserted(ruled('escalationRules', subject('go')), stay)).toBe('saved');
  });

  it('stop at criteria that cannot be told, naming the rule', () => {
    const unknown = (entry: RuleCriteria) => inserted(ruled('escalationRules', entry), stay);
    expect(unknown(subject('go', 'Account'))).toMatch(/escalation rule Route on Ticket__c, whose conditions need .*Account\.Subject/);
    expect(unknown(subject('go,stay'))).toMatch(/escalation rule Route on Ticket__c, whose conditions need .*lists several/);
    expect(unknown(subject(''))).toMatch(/escalation rule Route on Ticket__c, whose conditions need .*of a blank/);
  });
});

describe('processes', () => {
  const flows = (acts: boolean): FlowPort => ({ run: () => [], runOnEvents: () => [], unbuiltActs: () => acts });
  const d = caseWith({ processes: [{ name: 'Notify' }] });

  it('stop a save the process acts on', () => {
    expect(inserted(d, go, { flows: flows(true) })).toBe('not implemented: Process Builder process Notify on Ticket__c');
    expect(inserted(d, go, { flows: flows(false) })).toBe('saved');
  });

  it('that run for a new record only leave an update (case workflow/017)', () => {
    const createOnly = caseWith({ processes: [{ name: 'Notify', createOnly: true }] });
    let acts = false;
    const { host } = fakeHost([createOnly], {}, { flows: { run: () => [], runOnEvents: () => [], unbuiltActs: () => acts } });
    const [made] = save(host, { verb: 'insert', rows: [rowOf(createOnly, go)], allOrNone: true });
    acts = true;
    expect(save(host, { verb: 'update', rows: [rowOf(createOnly, { ...stay, Id: made!.id! })], allOrNone: true })[0]!.errors).toEqual([]);
  });
});

describe('entitlement processes', () => {
  it('stop a save of a record whose entitlement has one', () => {
    const d = caseWith();
    const { host } = fakeHost([d, entitlement]);
    const entitled = (values: Record<string, string>) => save(host, { verb: 'insert', rows: [rowOf(entitlement, values)], allOrNone: true })[0]!.id!;
    const insertWith = (id: string) => save(host, { verb: 'insert', rows: [rowOf(d, { EntitlementId: id })], allOrNone: true });
    expect(insertWith(entitled({ Name: 'plain' }))[0]!.errors).toEqual([]);
    const held = entitled({ Name: 'gold', SlaProcessId: '552000000000001AAA' });
    expect(() => insertWith(held)).toThrow('not implemented: entitlement process 552000000000001AAA on Ticket__c');
  });
});

describe('processes on a platform event', () => {
  const delivered = (acts: boolean) => {
    const { host } = fakeHost([ping], {}, { flows: { run: () => [], runOnEvents: () => [], unbuiltActs: () => acts } });
    save(host, { verb: 'insert', rows: [rowOf(ping, { Note__c: 'a' })], allOrNone: false, entry: 'eventBus' });
    return () => deliverEvents(host.run, host);
  };

  it('stop the delivery of an event that starts one', () => {
    expect(delivered(true)).toThrow('not implemented: Process Builder process OnPing on Ping__e');
    expect(delivered(false)).not.toThrow();
  });
});

describe('leaving one out', () => {
  const assignmentRule = { name: 'AssignmentRule', keyPrefix: '01Q', fields: [field('Id', 'id'), field('Name', 'string')] } as unknown as SObjectDescribe;
  const acting: FlowPort = { run: () => [], runOnEvents: () => [], unbuiltActs: () => true };
  const both = { assignment: 'default', autoResponse: true } as const;

  function saving(d: SObjectDescribe, values: Record<string, string>, named: string[], asks?: AskedRules) {
    const left: string[] = [];
    const met = (starts: () => boolean) => {
      try {
        return starts();
      } catch (err) {
        if (err instanceof NotImplementedError) return true;
        throw err;
      }
    };
    const leavesOut: LeavesOut = (what, starts) => named.includes(what) && met(starts) && !!left.push(what);
    const { host } = fakeHost([d, entitlement, assignmentRule, ping], {}, { flows: acting, leavesOut });
    const insert = (of: SObjectDescribe, given: Record<string, string>, asking?: AskedRules) => save(host, { verb: 'insert', rows: [rowOf(of, given)], allOrNone: of !== ping, ...(of === ping && { entry: 'eventBus' as const }), options: asking && { asksRules: asking } })[0]!.id!;
    return { left, insert, host, go: () => insert(d, values, asks) };
  }
  const offeredBy = (run: () => unknown) => {
    try {
      run();
    } catch (err) {
      if (err instanceof NotImplementedError) return err.canLeaveOut;
      throw err;
    }
    return 'saved';
  };

  it.each([
    ['an assignment rule', ruled('assignmentRules', subject('go')), 'AssignmentRule:Ticket__c.Route'],
    ['an auto-response rule', ruled('autoResponseRules', subject('go')), 'AutoResponseRule:Ticket__c.Route'],
    ['an escalation rule', ruled('escalationRules', subject('go')), 'EscalationRule:Ticket__c.Route'],
    ['a rule whose conditions cannot be told', ruled('escalationRules', subject('go', 'Account')), 'EscalationRule:Ticket__c.Route'],
    ['a process', caseWith({ processes: [{ name: 'Notify' }] }), 'Flow:Notify'],
  ])('is offered by the Gap of %s, and lets the save go on', (_, d, name) => {
    expect(offeredBy(saving(d, go, [], both).go)).toBe(name);
    const left = saving(d, go, [name], both);
    expect(offeredBy(left.go)).toBe('saved');
    expect(left.left).toEqual([name]);
  });

  it('marks nothing for a save that does not meet the conditions', () => {
    const { left, go: run } = saving(ruled('escalationRules', subject('go')), stay, ['EscalationRule:Ticket__c.Route']);
    run();
    expect(left).toEqual([]);
  });

  it('leaves the other rules of the object to stop the save', () => {
    const d = caseWith({ ...ruled('escalationRules', subject('go')), processes: [{ name: 'Notify' }] });
    expect(offeredBy(saving(d, go, ['Flow:Notify']).go)).toBe('EscalationRule:Ticket__c.Route');
  });

  it('names a rule that is asked for by Id by its name, as the Id is made up', () => {
    const d = ruled('assignmentRules', subject('go'));
    const run = (named: string[]) => {
      const { insert, left } = saving(d, go, named);
      const id = insert(assignmentRule, { Name: 'Route' });
      return { left, offer: offeredBy(() => insert(d, stay, { assignment: { id } })) };
    };
    expect(run([]).offer).toBe('AssignmentRule:Ticket__c.Route');
    expect(run(['AssignmentRule:Ticket__c.Route'])).toEqual({ left: ['AssignmentRule:Ticket__c.Route'], offer: 'saved' });
  });

  it('works for an entitlement process', () => {
    const run = (named: string[]) => {
      const { insert, left } = saving(caseWith(), go, named);
      const held = insert(entitlement, { Name: 'gold', SlaProcessId: '552000000000001AAA' });
      return { left, offer: offeredBy(() => insert(caseWith(), { EntitlementId: held })) };
    };
    const name = 'EntitlementProcess:552000000000001AAA';
    expect(run([]).offer).toBe(name);
    expect(run([name])).toEqual({ left: [name], offer: 'saved' });
  });

  it('works for a process that an event starts', () => {
    const run = (named: string[]) => {
      const { insert, left, host } = saving(ping, {}, named);
      insert(ping, { Note__c: 'a' });
      return { left, offer: offeredBy(() => deliverEvents(host.run, host)) };
    };
    expect(run([]).offer).toBe('Flow:OnPing');
    expect(run(['Flow:OnPing'])).toEqual({ left: ['Flow:OnPing'], offer: 'saved' });
  });
});
