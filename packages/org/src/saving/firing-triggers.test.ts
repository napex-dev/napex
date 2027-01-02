import { NotImplementedError, findField, newSObject, sobjectOf, string, type ApexObject, type SObjectDescribe } from '@napex/apex-model';
import { describe, expect, it } from 'vitest';
import { fakeHost, type Trigger } from '../../test/fake-host.ts';
import { deliverEvents, save, type RowError, type SaveHost, type Verb } from './index.ts';

const field = (name: string, type: string) => ({ name, type, createable: true, updateable: true, nillable: true }) as unknown as SObjectDescribe['fields'][number];
const widget = { name: 'Widget__c', keyPrefix: 'a01', fields: [field('Id', 'id'), field('Name', 'string')] } as SObjectDescribe;
const ping = { name: 'Ping__e', fields: [field('ReplayId', 'string'), field('EventUuid', 'string'), field('Note__c', 'string')] } as SObjectDescribe;

const row = (d: SObjectDescribe, values: Record<string, string>): ApexObject => {
  const made = newSObject(d);
  for (const [name, value] of Object.entries(values)) sobjectOf(made)!.fields.set(name.toLowerCase(), { name: findField(d, name)!.name, value: string(value) });
  return made;
};
const text = (r: ApexObject | undefined, name: string): string | null => {
  const v = r && sobjectOf(r)!.fields.get(name.toLowerCase())?.value;
  return v?.t === 'String' ? v.v : null;
};
const setName = (r: ApexObject, name: string) => sobjectOf(r)!.fields.set('name', { name: 'Name', value: string(name) });

const errorsOf = (host: SaveHost, verb: Verb, values: Record<string, string>): RowError[] => save(host, { verb, rows: [row(widget, values)], allOrNone: false })[0]!.errors;
const inserted = (host: SaveHost, Name = 'a'): string => save(host, { verb: 'insert', rows: [row(widget, { Name })], allOrNone: true })[0]!.id!;
const failure = (trigger: string) => ({ trigger, message: 'System.MathException: Divide by 0', stackTrace: `Trigger.${trigger}: line 1, column 1` });

describe('the trigger context', () => {
  it('holds the lists and maps of each event, with no newMap before insert', () => {
    const seen: Record<string, unknown> = {};
    const names = (records: Iterable<ApexObject>) => [...records].map((r) => text(r, 'Name'));
    const byId = (map: Map<string, ApexObject> | null) => map && Object.fromEntries([...map].map(([id, r]) => [id, text(r, 'Name')]));
    const { host } = fakeHost([widget], {
      Widget__c: (s) => {
        seen[s.event] = { news: names(s.news), olds: names(s.olds), newMap: byId(s.newMap), oldMap: byId(s.oldMap) };
      },
    });
    const Id = inserted(host);
    for (const verb of ['update', 'delete', 'undelete'] as const) expect(errorsOf(host, verb, verb === 'update' ? { Id, Name: 'b' } : { Id })).toEqual([]);
    const updated = { news: ['b'], olds: ['a'], newMap: { [Id]: 'b' }, oldMap: { [Id]: 'a' } };
    const deleted = { news: [], olds: ['b'], newMap: null, oldMap: { [Id]: 'b' } };
    expect(seen).toEqual({
      'before insert': { news: ['a'], olds: [], newMap: null, oldMap: null },
      'after insert': { news: ['a'], olds: [], newMap: { [Id]: 'a' }, oldMap: null },
      'before update': updated,
      'after update': updated,
      'before delete': deleted,
      'after delete': deleted,
      'after undelete': { news: ['b'], olds: [], newMap: { [Id]: 'b' }, oldMap: null },
    });
  });

  it('is a gap for a statement of a flow that writes one record twice', () => {
    const { host } = fakeHost([widget], { Widget__c: () => {} });
    const Id = inserted(host);
    const twice = [row(widget, { Id, Name: 'b' }), row(widget, { Id, Name: 'c' })];
    expect(() => save(host, { verb: 'update', rows: twice, allOrNone: true, ofFlow: true })).toThrow('triggers of a statement of a flow that writes one Widget__c twice');
  });

  it('is shared by the triggers of an event: a later before trigger sees an earlier one\'s changes', () => {
    let seen: string | null = null;
    const { host } = fakeHost([widget], {
      Widget__c: {
        First: ({ event, news }) => void (event === 'before insert' && setName(news[0]!, 'by First')),
        Second: ({ event, news }) => void (event === 'before insert' && (seen = text(news[0], 'Name'))),
      },
    });
    inserted(host);
    expect(seen).toBe('by First');
  });

  it('is gone after a trigger ends with an exception that is no DML error', () => {
    let stops = true;
    const { host } = fakeHost([widget], {
      Widget__c: ({ event }) => {
        if (stops && event === 'before update') throw new NotImplementedError('something');
      },
    });
    const Id = inserted(host);
    for (let i = 0; i < 17; i++) expect(() => errorsOf(host, 'update', { Id, Name: 'b' })).toThrow(NotImplementedError);
    stops = false;
    expect(errorsOf(host, 'update', { Id, Name: 'b' })).toEqual([]);
  });
});

describe('the triggers of one event', () => {
  const recording = (ran: string[], on: string, failing: string): Record<string, Trigger> =>
    Object.fromEntries(['First', 'Second', 'Third'].map((name) => [name, ({ event }) => (event !== on ? undefined : (ran.push(name), name === failing ? failure(name) : undefined))]));

  it('run in load order in a save, and the first that throws stops the rest and fails the row', () => {
    const ran: string[] = [];
    const { host } = fakeHost([widget], { Widget__c: recording(ran, 'before insert', 'Second') });
    const [error] = errorsOf(host, 'insert', { Name: 'a' });
    expect(ran).toEqual(['First', 'Second']);
    expect(error).toMatchObject({ code: 'CANNOT_INSERT_UPDATE_ACTIVATE_ENTITY', message: expect.stringMatching(/^Second: execution of BeforeInsert\n\ncaused by: System.MathException: Divide by 0/) });
  });

  it('all run in an event delivery, also after one that throws', () => {
    const ran: string[] = [];
    const { host } = fakeHost([ping], { Ping__e: recording(ran, 'after insert', 'First') });
    save(host, { verb: 'insert', rows: [row(ping, { Note__c: 'a' })], allOrNone: false, entry: 'eventBus' });
    expect(ran).toEqual([]);
    deliverEvents(host.run, host);
    expect(ran).toEqual(['First', 'Second', 'Third']);
  });
});

describe('a record saved again from inside its own trigger', () => {
  function nested(event: string, verb: 'update' | 'delete'): RowError[] | undefined {
    let errors: RowError[] | undefined;
    const holder: { host?: SaveHost } = {};
    const { host } = fakeHost([widget], {
      Widget__c: {
        First: () => {},
        Second: (s) => {
          if (s.event !== event || errors) return;
          errors = [];
          errors = errorsOf(holder.host!, verb, { Id: text(s.olds[0], 'Id')! });
        },
      },
    });
    holder.host = host;
    const Id = inserted(host);
    errorsOf(host, event.endsWith('update') ? 'update' : 'delete', { Id });
    return errors;
  }
  const refused = (verb: string) => [{ code: 'SELF_REFERENCE_FROM_TRIGGER', message: expect.stringMatching(new RegExp(`is currently in trigger Second, therefore it cannot recursively ${verb} itself$`)), fields: [] }];

  it('is refused before update, naming the trigger that runs (cases dml/548, 549, 550)', () => {
    expect(nested('before update', 'update')).toEqual(refused('update'));
    expect(nested('before update', 'delete')).toEqual(refused('delete'));
  });

  it('is refused a delete before delete, and not an update (cases dml/465, tests/Tst_S88Refusals)', () => {
    expect(nested('before delete', 'delete')).toEqual(refused('delete'));
    expect(nested('before delete', 'update')).toEqual([]);
  });

  it('is refused from a trigger further inside too, while another record is saved', () => {
    const holder: { host?: SaveHost } = {};
    const errors: Record<string, RowError[]> = {};
    const { host } = fakeHost([widget], {
      Widget__c: ({ event, olds }) => {
        if (event !== 'before update') return;
        const other = text(olds[0], 'Id') === first ? second : first;
        errors[other] = errorsOf(holder.host!, 'update', { Id: other });
      },
    });
    holder.host = host;
    const first = inserted(host);
    const second = inserted(host);
    expect(errorsOf(host, 'update', { Id: first })).toEqual([]);
    expect(errors[second]).toEqual([]);
    expect(errors[first]).toMatchObject([{ code: 'SELF_REFERENCE_FROM_TRIGGER' }]);
  });

  it('is not refused after update', () => {
    expect(nested('after update', 'update')).toEqual([]);
    expect(nested('after update', 'delete')).toEqual([]);
  });
});

describe('the batches of a call', () => {
  const gadget = { ...widget, name: 'Gadget__c', keyPrefix: 'a02' } as SObjectDescribe;
  const many = (count: number, d = widget) => Array.from({ length: count }, (_, i) => row(d, { Name: `${d.name[0]}${i}` }));

  function watched(refuse: string[] = []) {
    const runs: string[] = [];
    const watch: Trigger = ({ event, news, olds }) => {
      const rows = [...(news.length ? news : olds)];
      runs.push(`${event} ${rows.length} from ${text(rows[0], 'Name')}`);
      if (event === 'before insert') for (const r of rows) if (refuse.includes(text(r, 'Name')!)) (sobjectOf(r)!.errors ??= []).push({ message: 'no', fields: [] });
    };
    return { host: fakeHost([widget, gadget], { Widget__c: watch, Gadget__c: watch }).host, runs };
  }

  it('end their after triggers before the next batch of 200 starts', () => {
    const { host, runs } = watched();
    save(host, { verb: 'insert', rows: many(450), allOrNone: true });
    expect(runs).toEqual(['before insert 200 from W0', 'after insert 200 from W0', 'before insert 200 from W200', 'after insert 200 from W200', 'before insert 50 from W400', 'after insert 50 from W400']);
  });

  it('start again where the next object does, ten at most', () => {
    const { host, runs } = watched();
    save(host, { verb: 'insert', rows: [...many(201), ...many(2, gadget)], allOrNone: true });
    expect(runs.filter((r) => r.startsWith('before'))).toEqual(['before insert 200 from W0', 'before insert 1 from W200', 'before insert 2 from G0']);
    expect(() => save(host, { verb: 'insert', rows: [...many(1801), ...many(1, gadget)], allOrNone: true })).toThrow('Cannot have more than 10 chunks');
    expect(save(host, { verb: 'insert', rows: many(2001), allOrNone: true })).toHaveLength(2001);
  });

  it('cut a delete by a List<SObject> only, and no undelete', () => {
    const { host, runs } = watched();
    const ids = save(host, { verb: 'insert', rows: many(201), allOrNone: true }).map(({ id }) => row(widget, { Id: id! }));
    for (const list of [{}, { asSObjects: true as const }]) {
      runs.length = 0;
      save(host, { verb: 'delete', rows: ids, allOrNone: true, ...list });
      save(host, { verb: 'undelete', rows: ids, allOrNone: true, ...list });
      const deleted = list.asSObjects ? ['before delete 200 from W0', 'after delete 200 from W0', 'before delete 1 from W200', 'after delete 1 from W200'] : ['before delete 201 from W0', 'after delete 201 from W0'];
      expect(runs).toEqual([...deleted, 'after undelete 201 from W0']);
    }
  });

  it('are tried again one by one when a row fails, and run to the last before an all or none call throws', () => {
    const partial = watched(['W10']);
    const results = save(partial.host, { verb: 'insert', rows: many(201), allOrNone: false });
    expect(results.flatMap((r, i) => (r.errors.length ? [i] : []))).toEqual([10]);
    expect(partial.runs).toEqual(['before insert 200 from W0', 'after insert 199 from W0', 'before insert 199 from W0', 'after insert 199 from W0', 'before insert 1 from W200', 'after insert 1 from W200']);
    const all = watched(['W10', 'W200']);
    const rows = many(202);
    expect(() => save(all.host, { verb: 'insert', rows, allOrNone: true })).toThrow('First exception on row 10');
    expect(all.runs).toEqual(['before insert 200 from W0', 'after insert 199 from W0', 'before insert 2 from W200', 'after insert 1 from W201']);
    expect(rows.some((r) => text(r, 'Id'))).toBe(false);
  });
});
