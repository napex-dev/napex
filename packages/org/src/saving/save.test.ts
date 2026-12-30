import { NotImplementedError, findField, newSObject, sobjectOf, string, type ApexObject, type SObjectDescribe } from '@napex/apex-model';
import { describe, expect, it } from 'vitest';
import { queuedEvents } from './platform-events/event-bus.ts';
import { fakeHost, type Trigger } from '../../test/fake-host.ts';
import { PHASES } from './phases/index.ts';
import { save } from './order-of-execution/save.ts';
import { standardPlan } from './phases/names.ts';
import type { SaveRequest } from './order-of-execution/types.ts';
import type { SaveHost } from './save-host.ts';

const field = (name: string, type: string, extra: object = {}) => ({ name, type, createable: true, updateable: true, nillable: true, ...extra }) as unknown as SObjectDescribe['fields'][number];
const widget: SObjectDescribe = { name: 'Widget__c', keyPrefix: 'a01', fields: [field('Id', 'id'), field('Name', 'string'), field('Note__c', 'string'), field('Code__c', 'string', { nillable: false, custom: true })] } as SObjectDescribe;
const plain: SObjectDescribe = { name: 'Plain__c', keyPrefix: 'a04', fields: [field('Id', 'id'), field('Name', 'string'), field('Code__c', 'string', { nillable: false, custom: true })] } as SObjectDescribe;
const group: SObjectDescribe = { name: 'Group', keyPrefix: '00G', fields: [field('Id', 'id'), field('Name', 'string'), field('Type', 'picklist'), field('RelatedId', 'reference')] } as SObjectDescribe;
const role: SObjectDescribe = { name: 'UserRole', keyPrefix: '00E', fields: [field('Id', 'id'), field('Name', 'string')] } as SObjectDescribe;
const box: SObjectDescribe = {
  name: 'Box__c',
  keyPrefix: 'a02',
  fields: [field('Id', 'id'), field('Name', 'string'), field('Items__c', 'double', { scale: 0, precision: 18, calculated: true, custom: true, rollup: { op: 'count', child: 'Item__c', field: 'Box__c' } })],
} as SObjectDescribe;
const item: SObjectDescribe = {
  name: 'Item__c',
  keyPrefix: 'a03',
  fields: [field('Id', 'id'), field('Name', 'string'), field('Box__c', 'reference', { custom: true, referenceTo: ['Box__c'], relationshipName: 'Box__r' })],
} as SObjectDescribe;
const ping: SObjectDescribe = { name: 'Ping__e', fields: [field('CreatedDate', 'datetime'), field('CreatedById', 'reference'), field('ReplayId', 'string'), field('EventUuid', 'string'), field('Note__c', 'string')] } as SObjectDescribe;
const setName = { name: 'SetName', field: 'Name', operation: 'Literal', literal: 'by workflow' };
const equalsWf = [{ field: 'Guarded__c.Code__c', operation: 'equals', value: 'WF' }];
const guarded: SObjectDescribe = {
  ...plain,
  name: 'Guarded__c',
  keyPrefix: 'a06',
  workflowRules: [{ name: 'Wf', trigger: 'onAllChanges', items: equalsWf, actions: [{ type: 'FieldUpdate', name: 'SetName' }] }],
  workflowFieldUpdates: [setName],
} as SObjectDescribe;
const flowed: SObjectDescribe = {
  ...guarded,
  name: 'Flowed__c',
  keyPrefix: 'a05',
  workflowRules: [{ name: 'Wf', trigger: 'onAllChanges', items: [{ ...equalsWf[0]!, field: 'Flowed__c.Code__c' }], actions: [{ type: 'Alert', name: 'Mail' }] }],
} as SObjectDescribe;

const withFlows: SObjectDescribe = {
  ...plain,
  name: 'WithFlows__c',
  keyPrefix: 'a07',
  recordFlows: [{ name: 'Bf', phase: 'before', on: ['insert'] }, { name: 'Af', phase: 'after', on: ['update', 'delete'] }],
} as SObjectDescribe;

const text = (r: ApexObject, name: string): string | null => {
  const v = sobjectOf(r)!.fields.get(name.toLowerCase())?.value;
  return v?.t === 'String' ? v.v : null;
};

const row = (d: SObjectDescribe, values: Record<string, string>, id?: string): ApexObject => {
  const obj = newSObject(d);
  for (const [k, v] of Object.entries({ ...values, ...(id ? { Id: id } : {}) })) sobjectOf(obj)!.fields.set(k.toLowerCase(), { name: findField(d, k)!.name, value: string(v) });
  return obj;
};
const stored = (host: SaveHost, d: SObjectDescribe) => host.run.store.records.rowsOf(d);
const run = (host: SaveHost, request: Partial<SaveRequest> & Pick<SaveRequest, 'verb' | 'rows'>) => save(host, { allOrNone: true, ...request });

describe('an empty lookup', () => {
  it('is saved as null on a record a flow inserts, which keeps the empty text in memory', () => {
    const { host } = fakeHost([item, box]);
    const given = row(item, { Name: 'a', Box__c: '' });
    run(host, { verb: 'insert', rows: [given], ofFlow: true });
    expect(stored(host, item)[0]!.fields.get('box__c')?.value).toBeNull();
    expect(text(given, 'Box__c')).toBe('');
  });
});

describe('the standard plan', () => {
  it('lists every phase once: those Salesforce documents, in its order, and the two Napex names', () => {
    expect(standardPlan).toEqual([
      'systemValidation',
      'copies',
      'beforeSaveFlows',
      'beforeTriggers',
      'customValidation',
      'deleteRestrictions',
      'duplicateRules',
      'write',
      'afterTriggers',
      'assignmentRules',
      'autoResponseRules',
      'workflowRules',
      'escalationRules',
      'processes',
      'afterSaveFlows',
      'entitlements',
      'parentSave',
      'criteriaBasedSharing',
      'commit',
      'postCommit',
    ]);
    expect(Object.keys(PHASES).sort()).toEqual([...standardPlan].sort());
  });
});

describe('phases per row kind', () => {
  it('an insert runs before triggers, the write, then after triggers, which see the stored record', () => {
    const events: string[] = [];
    const { host } = fakeHost([widget], {
      Widget__c: ({ event, news }) => {
        events.push(`${event} ${text(news[0]!, 'Id') ? 'with id' : 'no id'} stored=${stored(host, widget).length}`);
      },
    });
    const [r] = run(host, { verb: 'insert', rows: [row(widget, { Name: 'a', Code__c: 'x' })] });
    expect(events).toEqual(['before insert no id stored=0', 'after insert with id stored=1']);
    expect(r!.errors).toEqual([]);
    expect(r!.id).toMatch(/^a01/);
  });

  it('an update gives Trigger.old the stored values and Trigger.new the merged ones, and does not hand the caller the before trigger changes', () => {
    const { host } = fakeHost([widget], {
      Widget__c: ({ event, news, olds }) => {
        if (event === 'before update') {
          expect(text(olds[0]!, 'Note__c')).toBe('old');
          expect(text(news[0]!, 'Note__c')).toBe('new');
          sobjectOf(news[0]!)!.fields.set('name', { name: 'Name', value: string('set by trigger') });
        }
      },
    });
    const [saved] = run(host, { verb: 'insert', rows: [row(widget, { Name: 'a', Note__c: 'old', Code__c: 'x' })] });
    const update = row(widget, { Note__c: 'new' }, saved!.id!);
    run(host, { verb: 'update', rows: [update] });
    expect(stored(host, widget)[0]!.fields.get('name')!.value).toEqual(string('set by trigger'));
    expect(text(update, 'Name')).toBeNull();
  });

  it('a delete gives triggers Trigger.old only and removes the record', () => {
    const events: string[] = [];
    const { host } = fakeHost([widget], { Widget__c: ({ event, news, olds }) => void events.push(`${event} new=${news.length} old=${olds.length}`) });
    const [saved] = run(host, { verb: 'insert', rows: [row(widget, { Name: 'a', Code__c: 'x' })] });
    events.length = 0;
    run(host, { verb: 'delete', rows: [row(widget, {}, saved!.id!)] });
    expect(events).toEqual(['before delete new=0 old=1', 'after delete new=0 old=1']);
    expect(stored(host, widget)).toHaveLength(0);
  });

  it('an upsert saves its new rows as inserts first, then its existing rows as updates, each with its own trigger events', () => {
    const events: string[] = [];
    const { host } = fakeHost([widget], { Widget__c: ({ event, news }) => void events.push(`${event} ${news.map((n) => text(n, 'Name')).join(',')}`) });
    const [first] = run(host, { verb: 'insert', rows: [row(widget, { Name: 'old', Code__c: 'x' })] });
    events.length = 0;
    const results = run(host, { verb: 'upsert', rows: [row(widget, { Name: 'changed' }, first!.id!), row(widget, { Name: 'fresh', Code__c: 'y' })] });
    expect(events).toEqual(['before insert fresh', 'after insert fresh', 'before update changed', 'after update changed']);
    expect(results.map((r) => r.created)).toEqual([false, true]);
  });

  it('merge is a Gap', () => {
    const { host } = fakeHost([widget]);
    expect(() => run(host, { verb: 'merge', rows: [] })).toThrow(NotImplementedError);
  });

  it('an undelete brings a deleted row back under after undelete only, and refuses a row that is not in the recycle bin', () => {
    const events: string[] = [];
    const { host } = fakeHost([widget], { Widget__c: ({ event, news }) => void events.push(`${event} ${news.length}`) });
    const [first] = run(host, { verb: 'insert', rows: [row(widget, { Name: 'a', Code__c: 'x' })] });
    const gone = row(widget, {}, first!.id!);
    events.length = 0;
    expect(run(host, { verb: 'undelete', rows: [gone], allOrNone: false })[0]!.errors[0]!.code).toBe('UNDELETE_FAILED');
    run(host, { verb: 'delete', rows: [gone] });
    events.length = 0;
    expect(run(host, { verb: 'undelete', rows: [gone] })[0]!.errors).toEqual([]);
    expect(events).toEqual(['after undelete 1']);
  });
});

describe('save attempts', () => {
  const refuseBad: Trigger = ({ event, news }) => {
    if (event !== 'before insert') return;
    for (const n of news) if (text(n, 'Name') === 'bad') sobjectOf(n)!.errors = [{ message: 'no bad names', fields: [] }];
  };

  it('undoes an attempt with a failed row and tries again without it: the triggers run again', () => {
    const seen: string[][] = [];
    const { host } = fakeHost([widget], { Widget__c: (s) => (s.event === 'before insert' ? void seen.push(s.news.map((n) => text(n, 'Name')!)) : undefined, refuseBad(s)) });
    const results = run(host, { verb: 'insert', allOrNone: false, rows: [row(widget, { Name: 'good', Code__c: 'x' }), row(widget, { Name: 'bad', Code__c: 'x' })] });
    expect(seen).toEqual([['good', 'bad'], ['good']]);
    expect(results.map((r) => r.errors.length)).toEqual([0, 1]);
    expect(results[1]!.errors[0]).toMatchObject({ code: 'FIELD_CUSTOM_VALIDATION_EXCEPTION', message: 'no bad names' });
    expect(results[1]!.id).toBeNull();
    expect(stored(host, widget)).toHaveLength(1);
  });

  it('does not try again when every row fails', () => {
    let runs = 0;
    const { host } = fakeHost([widget], { Widget__c: (s) => (s.event === 'before insert' ? void runs++ : undefined, refuseBad(s)) });
    const results = run(host, { verb: 'insert', allOrNone: false, rows: [row(widget, { Name: 'bad', Code__c: 'x' })] });
    expect(runs).toBe(1);
    expect(results[0]!.errors).toHaveLength(1);
    expect(stored(host, widget)).toHaveLength(0);
  });

  it('under all or none throws the DmlException of the first failed row and saves nothing', () => {
    const { host } = fakeHost([widget], { Widget__c: refuseBad });
    const rows = [row(widget, { Name: 'good', Code__c: 'x' }), row(widget, { Name: 'bad', Code__c: 'x' })];
    expect(() => run(host, { verb: 'insert', rows })).toThrow('Insert failed. First exception on row 1; first error: FIELD_CUSTOM_VALIDATION_EXCEPTION, no bad names: []');
    expect(stored(host, widget)).toHaveLength(0);
    expect(text(rows[0]!, 'Id')).toBeNull();
  });

  it('refuses a row the platform refuses before any trigger runs without undoing the others', () => {
    let runs = 0;
    const { host } = fakeHost([widget], { Widget__c: (s) => void (s.event === 'before update' && runs++) });
    const [a] = run(host, { verb: 'insert', rows: [row(widget, { Name: 'a', Code__c: 'x' })] });
    const results = run(host, { verb: 'update', allOrNone: false, rows: [row(widget, { Name: 'b' }), row(widget, { Name: 'c' }, a!.id!)] });
    expect(results[0]!.errors[0]!.code).toBe('MISSING_ARGUMENT');
    expect(results[1]!.errors).toEqual([]);
    expect(runs).toBe(1);
  });
});

describe('the jobs of a refused DML (case tests/Tst_RefusedListJobs)', () => {
  const queueing = () => {
    const queue: Trigger = ({ event, news }) => {
      if (event !== 'before insert') return;
      made.enqueue('queueable');
      made.enqueue('future');
      for (const n of news) if (text(n, 'Name') === 'bad') sobjectOf(n)!.errors = [{ message: 'no', fields: [] }];
    };
    const made = fakeHost([plain, widget], { Plain__c: queue, Widget__c: queue });
    return made;
  };
  const rows = () => [row(plain, { Name: 'good', Code__c: 'x' }), row(widget, { Name: 'bad', Code__c: 'x' })];

  it('all or none over several types drops every Queueable, whichever type was refused', () => {
    const { host, queued } = queueing();
    expect(() => run(host, { verb: 'insert', rows: rows() })).toThrow('no');
    expect(queued()).toEqual(['future', 'future']);
  });

  it('not all or none keeps the Queueable of the types saved before the refused one', () => {
    const { host, queued } = queueing();
    run(host, { verb: 'insert', allOrNone: false, rows: rows() });
    expect(queued()).toEqual(['queueable', 'future', 'future']);
  });
});

describe('one path', () => {
  it('an object with no triggers runs the same checks as one with triggers', () => {
    const noTriggers = fakeHost([plain]);
    const withTriggers = fakeHost([plain], { Plain__c: () => {} });
    for (const { host } of [noTriggers, withTriggers]) {
      const [r] = run(host, { verb: 'insert', allOrNone: false, rows: [row(plain, { Name: 'a' })] });
      expect(r!.errors[0]).toMatchObject({ code: 'REQUIRED_FIELD_MISSING', fields: ['Code__c'] });
      const [ok] = run(host, { verb: 'insert', rows: [row(plain, { Name: 'a', Code__c: 'x' })] });
      expect(ok!.id).toMatch(/^a04/);
    }
  });

  it('refuses the delete of a role Group with or without a trigger on Group', () => {
    for (const triggers of [{}, { Group: () => {} }] as Record<string, Trigger>[]) {
      const { host } = fakeHost([group], triggers);
      const id = '00G000000000001AAA';
      host.run.store.records.insert(group, new Map([['type', { name: 'Type', value: string('Role') }]]), { id });
      const [gone] = run(host, { verb: 'delete', allOrNone: false, rows: [row(group, {}, id)] });
      expect(gone!.errors[0]!.code).toBe('INSUFFICIENT_ACCESS_ON_CROSS_REFERENCE_ENTITY');
      expect(stored(host, group)).toHaveLength(1);
    }
  });

  it('saves rows of several objects without triggers', () => {
    const { host } = fakeHost([plain, widget]);
    const results = run(host, { verb: 'insert', rows: [row(plain, { Code__c: 'a' }), row(widget, { Code__c: 'b' }), row(plain, { Code__c: 'c' })] });
    expect(results.map((r) => r.id!.slice(0, 3))).toEqual(['a04', 'a01', 'a04']);
  });

  it('saves rows of several objects in chunks of one object, in the list order, when one has triggers (case triggers/057)', () => {
    const { host } = fakeHost([plain, widget], { Widget__c: () => {} });
    const results = run(host, { verb: 'insert', rows: [row(plain, { Code__c: 'a' }), row(widget, { Code__c: 'b' }), row(plain, { Code__c: 'c' })] });
    expect(results.map((r) => r.id!.slice(0, 3))).toEqual(['a04', 'a01', 'a04']);
  });

  it('saves rows of several objects a run at a time, each run with its own triggers', () => {
    const seen: string[] = [];
    const { host } = fakeHost([plain, widget], { Widget__c: ({ event }) => void seen.push(event) });
    const results = run(host, { verb: 'insert', rows: [row(widget, { Code__c: 'a' }), row(plain, { Code__c: 'b' }), row(widget, { Code__c: 'c' })] });
    expect(results.map((r) => r.id!.slice(0, 3))).toEqual(['a01', 'a04', 'a01']);
    expect(seen.length % 2).toBe(0);
    expect(seen.length).toBeGreaterThanOrEqual(4);
  });

  it('refuses a list of more than ten runs', () => {
    const { host } = fakeHost([plain, widget]);
    const rows = Array.from({ length: 11 }, (_, i) => (i % 2 ? row(widget, { Code__c: `w${i}` }) : row(plain, { Code__c: `p${i}` })));
    expect(() => run(host, { verb: 'insert', rows })).toThrow(/Cannot have more than 10 chunks/);
  });
});

describe('what is checked once per call', () => {
  const calls: Record<string, (id: string) => Pick<SaveRequest, 'verb' | 'rows'>> = {
    insert: () => ({ verb: 'insert', rows: [row(widget, { Name: 'a' })] }),
    update: () => ({ verb: 'update', rows: [row(widget, { Name: 'a' })] }),
    upsert: () => ({ verb: 'upsert', rows: [row(widget, { Name: 'a' })] }),
    delete: () => ({ verb: 'delete', rows: [row(widget, {})] }),
  };

  for (const [verb, call] of Object.entries(calls)) {
    it(`counts a ${verb} as one DML statement of its rows, with or without all or none`, () => {
      const { host } = fakeHost([widget]);
      const once = () => {
        try {
          run(host, { ...call('a01000000000001AAA'), allOrNone: false });
        } catch (e) {
          if (!/Invalid id/.test((e as Error).message)) throw e;
        }
      };
      for (let i = 0; i < 150; i++) once();
      expect(once).toThrow('Too many DML statements: 151');
    });
  }

  it('does not count a call with no rows', () => {
    const { host } = fakeHost([widget]);
    for (let i = 0; i < 151; i++) expect(run(host, { verb: 'insert', rows: [] })).toEqual([]);
  });

  it('refuses the same record twice on insert and upsert, and a delete of a row with no Id', () => {
    const { host } = fakeHost([widget]);
    const same = row(widget, { Name: 'a', Code__c: 'x' });
    for (const verb of ['insert', 'upsert'] as const) {
      expect(() => run(host, { verb, rows: [same, same] })).toThrow('Before Insert or Upsert list must not have two identically equal elements');
    }
    expect(() => run(host, { verb: 'delete', rows: [row(widget, {})] })).toThrow('Invalid id at index 0: null');
    expect(stored(host, widget)).toHaveLength(0);
  });

  it('saves a record that carries an addError from outside the save', () => {
    const { host } = fakeHost([widget]);
    const bad = row(widget, { Name: 'a', Code__c: 'x' });
    sobjectOf(bad)!.errors = [{ message: 'no', fields: [] }];
    run(host, { verb: 'insert', rows: [bad] });
    expect(stored(host, widget)).toHaveLength(1);
  });

  it('refuses a setup object after a data object: a result per row, or the DmlException under all or none', () => {
    const { host } = fakeHost([widget, role]);
    run(host, { verb: 'insert', rows: [row(widget, { Name: 'a', Code__c: 'x' })] });
    const [refused] = run(host, { verb: 'insert', allOrNone: false, rows: [row(role, { Name: 'g' })] });
    expect(refused!.errors[0]!.code).toBe('MIXED_DML_OPERATION');
    expect(() => run(host, { verb: 'insert', rows: [row(role, { Name: 'g' })] })).toThrow('Insert failed. First exception on row 0; first error: MIXED_DML_OPERATION');
    expect(stored(host, role)).toHaveLength(0);
  });

  it('refuses the save whose triggers would run past a depth of 16, naming the trigger and the events running (case triggers/023)', () => {
    let runs = 0;
    const holder: { host?: SaveHost } = {};
    const { host } = fakeHost([widget], { Widget__c: (s) => void (s.event === 'after insert' && (runs++, run(holder.host!, { verb: 'insert', rows: [row(widget, { Code__c: 'x' })] }))) });
    holder.host = host;
    expect(() => run(host, { verb: 'insert', rows: [row(widget, { Code__c: 'x' })] })).toThrow(/Widget__c_Trg: maximum trigger depth exceeded\n(Widget trigger event AfterInsert\n){15}Widget trigger event AfterInsert: \[\]/);
    expect(runs).toBe(16);
    const quiet = fakeHost([widget]);
    expect(run(quiet.host, { verb: 'insert', rows: [row(widget, { Code__c: 'x' })] })[0]!.errors).toEqual([]);
  });
});

describe('the parent save', () => {
  const objects = [box, item];
  const boxIn = (host: SaveHost) => run(host, { verb: 'insert', rows: [row(box, { Name: 'b' })] })[0]!.id!;

  it('a child that moves a roll-up saves its parent inside the module, with the parent update triggers', () => {
    const events: string[] = [];
    const { host } = fakeHost(objects, { Box__c: ({ event }) => void events.push(event) });
    const id = boxIn(host);
    events.length = 0;
    run(host, { verb: 'insert', rows: [row(item, { Name: 'i', Box__c: id })] });
    expect(events).toEqual(['before update', 'after update']);
  });

  it('a parent whose triggers refuse the save fails the child row and undoes it', () => {
    const { host } = fakeHost(objects, {
      Box__c: ({ event, news }) => {
        if (event === 'before update') sobjectOf(news[0]!)!.errors = [{ message: 'parent says no', fields: [] }];
      },
    });
    const id = boxIn(host);
    const [r] = run(host, { verb: 'insert', allOrNone: false, rows: [row(item, { Name: 'i', Box__c: id })] });
    expect(r!.errors[0]!.message).toContain('parent says no');
    expect(stored(host, item)).toHaveLength(0);
  });

  it('counts toward the trigger depth: the triggers of a parent save are triggers running', () => {
    let runs = 0;
    const holder: { host?: SaveHost } = {};
    const { host } = fakeHost(objects, {
      Box__c: ({ event, news }) => {
        if (event !== 'after update') return;
        runs++;
        run(holder.host!, { verb: 'insert', rows: [row(item, { Name: 'i', Box__c: text(news[0]!, 'Id')! })] });
      },
    });
    holder.host = host;
    const id = boxIn(host);
    expect(() => run(host, { verb: 'insert', rows: [row(item, { Name: 'i', Box__c: id })] })).toThrow(/maximum trigger depth exceeded/);
    expect(runs).toBe(16);
  });
});

describe('phases that are not built', () => {
  it('do nothing for an object whose source has no such automation', () => {
    const { host } = fakeHost([plain]);
    expect(run(host, { verb: 'insert', rows: [row(plain, { Code__c: 'x' })] })[0]!.errors).toEqual([]);
  });

  it('leave a record a workflow rule of the source does not fire for as it is', () => {
    const { host } = fakeHost([guarded]);
    expect(run(host, { verb: 'insert', rows: [row(guarded, { Code__c: 'OTHER', Name: 'mine' })] })[0]!.errors).toEqual([]);
    expect(stored(host, guarded)[0]!.fields.get('name')!.value).toEqual(string('mine'));
  });

  it('save the field update of a workflow rule that fires (cases workflow/001, triggers/024)', () => {
    const { host } = fakeHost([guarded]);
    expect(run(host, { verb: 'insert', rows: [row(guarded, { Code__c: 'wf', Name: 'mine' })] })[0]!.errors).toEqual([]);
    expect(stored(host, guarded)[0]!.fields.get('name')!.value).toEqual(string('by workflow'));
  });

  it('stop with a Gap for a rule action that is not a field update, when the rule fires', () => {
    const { host } = fakeHost([flowed]);
    expect(run(host, { verb: 'insert', rows: [row(flowed, { Code__c: 'OTHER' })] })[0]!.errors).toEqual([]);
    expect(() => run(host, { verb: 'insert', rows: [row(flowed, { Code__c: 'WF' })] })).toThrow(NotImplementedError);
  });

  it('stop with a Gap for a save a before-save flow of the source runs on when the run has no Flow runner, before the write', () => {
    const { host } = fakeHost([withFlows]);
    expect(() => run(host, { verb: 'insert', rows: [row(withFlows, { Code__c: 'x' })] })).toThrow(NotImplementedError);
    expect(stored(host, withFlows)).toHaveLength(0);
  });

  it('stop after the write for an after-save flow, on the events it runs on only', () => {
    const { host } = fakeHost([withFlows]);
    const id = host.run.store.records.insert(withFlows, new Map([['code__c', { name: 'Code__c', value: string('x') }]]), { asIs: true });
    expect(() => run(host, { verb: 'update', rows: [row(withFlows, { Code__c: 'y' }, id)] })).toThrow(NotImplementedError);
    expect(() => run(host, { verb: 'delete', rows: [row(withFlows, {}, id)] })).toThrow(NotImplementedError);
  });

  it('do nothing for a save no flow of the source runs on', () => {
    const noInsert: SObjectDescribe = { ...withFlows, name: 'NoInsert__c', recordFlows: [{ name: 'Af', phase: 'after', on: ['update'] }] } as SObjectDescribe;
    const { host } = fakeHost([noInsert]);
    expect(run(host, { verb: 'insert', rows: [row(noInsert, { Code__c: 'x' })] })[0]!.errors).toEqual([]);
  });
});

describe('a malformed address the store already holds', () => {
  const mailed = { ...plain, name: 'Mailed__c', keyPrefix: 'a08', fields: [field('Id', 'id'), field('Name', 'string'), field('Email__c', 'email')] } as SObjectDescribe;

  it('does not stop an update of another field, and is a Gap for one that writes it again', () => {
    const { host } = fakeHost([mailed]);
    const id = host.run.store.records.insert(mailed, new Map([['email__c', { name: 'Email__c', value: string(' John.Doe@Example ') }]]), { asIs: true });
    expect(run(host, { verb: 'update', rows: [row(mailed, { Name: 'x' }, id)] })[0]!.errors).toEqual([]);
    expect(() => run(host, { verb: 'update', rows: [row(mailed, { Email__c: 'john.doe@example' }, id)] })).toThrow('writes the malformed email address Mailed__c already holds');
  });
});

describe('the event bus as the second write adapter', () => {
  it('queues an __e insert on the event bus and never stores it in the org store', () => {
    const { host } = fakeHost([ping]);
    const [res] = run(host, { verb: 'insert', rows: [row(ping, { Note__c: 'a' })], allOrNone: false, entry: 'eventBus' });
    expect(res).toMatchObject({ id: 'e00xx0000000001AAA', success: true });
    expect(res!.errors.map((e) => e.code)).toEqual(['OPERATION_ENQUEUED']);
    expect(queuedEvents(host.run)).toHaveLength(1);
    expect(stored(host, ping)).toEqual([]);
  });

  it('numbers the events of a call by their place in it and gives each a ReplayId', () => {
    const { host } = fakeHost([ping]);
    const rows = [row(ping, { Note__c: 'a' }), row(ping, { Note__c: 'b' })];
    expect(run(host, { verb: 'insert', rows, allOrNone: false, entry: 'eventBus' }).map((r) => r.id)).toEqual(['e00xx0000000001AAA', 'e00xx0000000002AAA']);
    expect(queuedEvents(host.run).map((e) => text(e, 'ReplayId'))).toEqual(['1', '2']);
  });

  it('lets EventBus.publish publish an event again, and refuses the Id on any other insert', () => {
    const { host } = fakeHost([ping]);
    const held = row(ping, { Note__c: 'a' });
    run(host, { verb: 'insert', rows: [held], allOrNone: false, entry: 'eventBus' });
    expect(run(host, { verb: 'insert', rows: [held], allOrNone: false, entry: 'eventBus' })[0]!.success).toBe(true);
    const refused = run(host, { verb: 'insert', rows: [held], allOrNone: false })[0]!;
    expect(refused.errors[0]).toMatchObject({ code: 'INVALID_FIELD_FOR_INSERT_UPDATE', message: "The event can't be published because it contains an ID value." });
    expect(queuedEvents(host.run)).toHaveLength(2);
    expect(() => run(host, { verb: 'insert', rows: [held] })).toThrow('with id e00xx0000000001AAA');
  });

  it('refuses the insert statement, update and delete of an event and counts nothing', () => {
    const { host } = fakeHost([ping]);
    expect(() => run(host, { verb: 'insert', rows: [row(ping, {})], entry: 'statement' })).toThrow('use insertAsync() or insertImmediate() instead');
    expect(() => run(host, { verb: 'update', rows: [row(ping, {})] })).toThrow('use updateAsync() or updateImmediate() instead');
    expect(() => run(host, { verb: 'delete', rows: [row(ping, {})] })).toThrow('use deleteAsync() or deleteImmediate() instead');
    expect(queuedEvents(host.run)).toHaveLength(0);
  });
});

describe('upsert', () => {
  const keyed: SObjectDescribe = { ...plain, name: 'Keyed__c', keyPrefix: 'a07', fields: [...plain.fields, field('Ext__c', 'string', { custom: true, externalId: true, caseSensitive: false })] } as SObjectDescribe;
  const on = { sobject: 'Keyed__c', field: 'Ext__c' };
  const keyedRow = (values: Record<string, string>, id?: string) => row(keyed, { Code__c: 'c', ...values }, id);
  const seeded = () => {
    const events: string[] = [];
    const made = fakeHost([keyed], { Keyed__c: ({ event, news }) => void events.push(`${event} ${news.length}`) });
    const [a] = run(made.host, { verb: 'insert', rows: [keyedRow({ Name: 'a', Ext__c: 'K1' })] });
    events.length = 0;
    return { ...made, events, existing: a!.id! };
  };

  it('upserts by Id: a row with an Id is updated and one without is inserted, inserts before updates', () => {
    const { host, events, existing } = seeded();
    const results = run(host, { verb: 'upsert', rows: [keyedRow({ Name: 'b' }, existing), keyedRow({ Name: 'c' })] });
    expect(results.map((r) => r.created)).toEqual([false, true]);
    expect(events).toEqual(['before insert 1', 'after insert 1', 'before update 1', 'after update 1']);
    expect(stored(host, keyed)).toHaveLength(2);
  });

  it('upserts by a match field: a known key updates its row, an unknown key inserts, and the caller gets the Ids after the save', () => {
    const { host, existing } = seeded();
    const hit = keyedRow({ Name: 'b', Ext__c: 'k1' });
    const miss = keyedRow({ Name: 'c', Ext__c: 'K2' });
    const results = run(host, { verb: 'upsert', rows: [miss, hit], matchOn: on });
    expect(results.map((r) => r.created)).toEqual([true, false]);
    expect(results[1]!.id).toBe(existing);
    expect(text(hit, 'Id')).toBe(existing);
    expect(stored(host, keyed)).toHaveLength(2);
    expect(stored(host, keyed).find((r) => r.id === existing)!.fields.get('name')!.value).toEqual(string('b'));
  });

  it('refuses a key twice in the list, with all or none and without', () => {
    const { host } = seeded();
    const rows = () => [keyedRow({ Ext__c: 'D' }), keyedRow({ Ext__c: 'D' })];
    const results = run(host, { verb: 'upsert', rows: rows(), matchOn: on, allOrNone: false });
    expect(results.map((r) => r.errors[0]!.code)).toEqual(['DUPLICATE_VALUE', 'DUPLICATE_VALUE']);
    expect(results[0]!.errors[0]!.message).toBe('Duplicate external id specified: D');
    expect(() => run(host, { verb: 'upsert', rows: rows(), matchOn: on })).toThrow(/DUPLICATE_VALUE/);
    expect(stored(host, keyed)).toHaveLength(1);
  });

  it('refuses a row with neither key nor Id, and saves the rows beside it', () => {
    const { host } = seeded();
    const results = run(host, { verb: 'upsert', rows: [keyedRow({}), keyedRow({ Ext__c: 'K9' })], matchOn: on, allOrNone: false });
    expect(results[0]!.errors[0]!.code).toBe('MISSING_ARGUMENT');
    expect(results[1]!.errors).toEqual([]);
    expect(results[1]!.created).toBe(true);
    expect(stored(host, keyed)).toHaveLength(2);
  });

  it('refuses an Id whose key matches no row as an insert with an Id, and leaves the stored row alone', () => {
    const { host, existing } = seeded();
    const [res] = run(host, { verb: 'upsert', rows: [keyedRow({ Ext__c: 'NEW' }, existing)], matchOn: on, allOrNone: false });
    expect(res!.errors[0]).toMatchObject({ code: 'INVALID_FIELD_FOR_INSERT_UPDATE', fields: ['Id'] });
    expect(res!.created).toBe(true);
    expect(stored(host, keyed)).toHaveLength(1);
  });

  it('updates by Id when the key names the same row', () => {
    const { host, existing } = seeded();
    const [res] = run(host, { verb: 'upsert', rows: [keyedRow({ Ext__c: 'K1', Name: 'z' }, existing)], matchOn: on });
    expect(res).toMatchObject({ id: existing, created: false, errors: [] });
  });

  it('stops with a Gap for a field that is no external Id', () => {
    const { host } = seeded();
    expect(() => run(host, { verb: 'upsert', rows: [keyedRow({})], matchOn: { sobject: 'Keyed__c', field: 'Name' } })).toThrow(NotImplementedError);
  });
});

describe('the trace', () => {
  it('names the object, the phase and the rows of every step, saves inside saves indented, and why a row was refused', () => {
    const lines: string[] = [];
    const inner: Trigger = ({ event, news }) => {
      if (event === 'after insert' && text(news[0]!, 'Name') === 'outer') run(made.host, { verb: 'insert', allOrNone: false, rows: [row(plain, { Name: 'inner' })] });
    };
    const made = fakeHost([plain, widget], { Widget__c: inner }, { trace: (line) => void lines.push(line) });
    run(made.host, { verb: 'insert', rows: [row(widget, { Name: 'outer', Code__c: 'x' })] });
    expect(lines).toContain('Widget__c insert afterTriggers: row 0');
    expect(lines).toContain('  Plain__c insert customValidation: row 0 refused: REQUIRED_FIELD_MISSING: Required fields are missing: [Code__c] [Code__c]');
    expect(lines.filter((l) => l.includes('postCommit'))).toEqual([]);
  });

  it('names the phase that added an error, though a later phase refuses the row for it', () => {
    const lines: string[] = [];
    const refusing: Trigger = ({ news }) => void (sobjectOf(news[0]!)!.errors = [{ message: 'no bad names', fields: ['Name'] }]);
    const made = fakeHost([widget], { Widget__c: refusing }, { trace: (line) => void lines.push(line) });
    run(made.host, { verb: 'insert', allOrNone: false, rows: [row(widget, { Name: 'bad', Code__c: 'x' })] });
    expect(lines.filter((l) => l.includes('refused'))).toEqual(['Widget__c insert beforeTriggers: row 0 refused: FIELD_CUSTOM_VALIDATION_EXCEPTION: no bad names [Name]']);
  });
});
