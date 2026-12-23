import { NotImplementedError, findField, newSObject, sobjectOf, string, unreadSettings, type ApexObject, type NativeContext, type OrgSettings, type SObjectDescribe } from '@napex/plugin-api';
import { describe, expect, it } from 'vitest';
import { nativeContext } from '../../plugin-api/test/org-kit.ts';
import { PHASES, createdPlanFor, planFor, resolve, standardPlan } from '../src/order-of-execution/index.ts';
import type { Attempt, AttemptRow } from '../src/order-of-execution/types.ts';

// The email family: fills run before the required check, the letterhead refusal, the verbs it knows. Phases are run directly on a bare attempt.

const field = (name: string, type: string, extra: object = {}) => ({ name, type, createable: true, nillable: true, ...extra }) as unknown as SObjectDescribe['fields'][number];
const message = { name: 'EmailMessage', fields: [field('Id', 'id'), field('Subject', 'string'), field('Status', 'picklist', { nillable: false })] } as SObjectDescribe;
const template = {
  name: 'EmailTemplate',
  fields: ['Id', 'TemplateType', 'TemplateStyle', 'UiType', 'BrandTemplateId'].map((n) => field(n, n === 'Id' ? 'id' : 'string')),
} as SObjectDescribe;
const ctx = nativeContext();

function attemptOf(d: SObjectDescribe, values: Record<string, string>) {
  const incoming: ApexObject = newSObject(d);
  for (const [k, v] of Object.entries(values)) sobjectOf(incoming)!.fields.set(k.toLowerCase(), { name: findField(d, k)!.name, value: string(v) });
  const row = { index: 0, kind: 'insert', incoming } as unknown as AttemptRow;
  const at = { ctx, rows: [row], errors: new Map(), refused: new Set(), stop: false } as unknown as Attempt;
  return { at, row };
}

const enhanced: OrgSettings = { ...unreadSettings(), enhancedEmail: true };
const phasesOf = (object: string, settings = enhanced) => resolve(ctx, planFor(ctx, object, 'insert'), settings);
const before = (object: string) => phasesOf(object)[standardPlan.indexOf('customValidation')]!;
const read = (row: AttemptRow, name: string) => (sobjectOf(row.incoming!)!.fields.get(name.toLowerCase())?.value as { v: string } | undefined)?.v;

describe('the email platform family', () => {
  it('runs its fill just before the required check, in the position of the standard plan', () => {
    for (const object of ['EmailMessage', 'EmailTemplate']) {
      const phases = phasesOf(object);
      expect(phases).toHaveLength(standardPlan.length + (object === 'EmailMessage' ? 2 : 1));
      expect(phases[standardPlan.indexOf('customValidation') + 1]).toBe(PHASES.customValidation);
    }
  });

  it('an EmailMessage without a Status gets 5, one with a Status keeps it', () => {
    const none = attemptOf(message, { Subject: 'a' });
    before('EmailMessage')(none.at);
    expect(read(none.row, 'Status')).toBe('5');
    const own = attemptOf(message, { Subject: 'a', Status: '3' });
    before('EmailMessage')(own.at);
    expect(read(own.row, 'Status')).toBe('3');
  });

  it('a text EmailTemplate gets TemplateStyle none and UiType Aloha', () => {
    const t = attemptOf(template, { TemplateType: 'text' });
    before('EmailTemplate')(t.at);
    expect([read(t.row, 'TemplateStyle'), read(t.row, 'UiType')]).toEqual(['none', 'Aloha']);
  });

  it('an html EmailTemplate without a letterhead is refused with the org status code and message', () => {
    const t = attemptOf(template, { TemplateType: 'html' });
    before('EmailTemplate')(t.at);
    expect(t.at.errors.get(0)).toEqual([{ code: 'FIELD_INTEGRITY_EXCEPTION', message: 'The task you attempted requires a Letterhead.: Letterhead ID', fields: ['BrandTemplateId'] }]);
  });

  it('a style no recording covers is a Gap', () => {
    const t = attemptOf(template, { TemplateType: 'text', TemplateStyle: 'freeForm' });
    expect(() => before('EmailTemplate')(t.at)).toThrow(NotImplementedError);
  });

  it('an EmailMessage insert is a Gap naming Enhanced Email when the setting is unread, and when it is off (no recording of that)', () => {
    expect(() => phasesOf('EmailMessage', unreadSettings())).toThrow(/enhancedEmail is not read/);
    expect(() => phasesOf('EmailMessage', { ...unreadSettings(), enhancedEmail: false })).toThrow(/enhancedEmail = false/);
    expect(() => phasesOf('EmailTemplate', unreadSettings())).not.toThrow();
  });

  describe('the Task copy', () => {
    const task = { name: 'Task', fields: ['Id', 'Subject', 'Status', 'Description', 'WhatId', 'OwnerId'].map((n) => field(n, n === 'Id' ? 'id' : 'string')) } as SObjectDescribe;
    const userCtx = nativeContext({ objects: [task], orgSettings: () => enhanced, user: () => ({ timeZone: 'GMT', locale: 'en_US' }), runState: ((_k: unknown, init: () => unknown) => init()) as NativeContext['runState'] });

    function copyOf(stored: Record<string, string>) {
      const fields = new Map(Object.entries(stored).map(([k, v]) => [k.toLowerCase(), { name: k, value: string(v) }]));
      const row = { index: 0, kind: 'insert', savedAs: 'em1' } as unknown as AttemptRow;
      const created: unknown[][] = [];
      const store = { records: { get: () => ({ fields }), update: (_id: string, fn: (f: typeof fields) => void) => fn(fields) } };
      const saveCreated = (...args: unknown[]) => (created.push(args), [{ id: 'task1', errors: [] }]);
      const at = { ctx: userCtx, rows: [row], errors: new Map(), refused: new Set(), stop: false, store, saveCreated } as unknown as Attempt;
      phasesOf('EmailMessage')[standardPlan.indexOf('write') + 2]!(at);
      return { created, fields };
    }

    it('is made for a message related to an Account, with its subject, status, description and owner, and the message points at it', () => {
      const { created, fields } = copyOf({ Subject: 'Hi', Status: '3', ToAddress: 'a@x.com;b@x.com', TextBody: 'Body', RelatedToId: `001${'0'.repeat(15)}` });
      const [by, object, kind, records] = created[0]! as [string, string, string, Map<string, { value: { v: string } }>[]];
      expect([by, object, kind]).toEqual(['EmailMessage', 'Task', 'insert']);
      const values = Object.fromEntries([...records[0]!].map(([k, s]) => [k, s.value.v]));
      expect(values).toMatchObject({ subject: 'Email: Hi', status: 'Completed', whatid: `001${'0'.repeat(15)}`, description: 'To: a@x.com; b@x.com\nCC: \nBCC: \nAttachment: --none--\n\nSubject: Hi\nBody:\nBody' });
      expect(values.ownerid).toBeTruthy();
      expect((fields.get('activityid')!.value as { v: string }).v).toBe('task1');
    });

    it('is not made for a message with no related record', () => {
      expect(copyOf({ Status: '5' }).created).toEqual([]);
    });

    it('is a Gap for a status or a related record no recording covers', () => {
      expect(() => copyOf({ Status: '9', ToAddress: 'a@x.com', RelatedToId: `001${'0'.repeat(15)}` })).toThrow(NotImplementedError);
      expect(() => copyOf({ Status: '5', ToAddress: 'a@x.com', RelatedToId: `500${'0'.repeat(15)}` })).toThrow(NotImplementedError);
    });

    it('has a plan of its own for the Task it creates, pinned by its plan probe', () => {
      expect(createdPlanFor(ctx, 'EmailMessage', 'Task', 'insert').plan.probeCase).toBe('order/005-plan-probe-enhanced-email-on.apex');
    });
  });

  it('only the recorded verbs have a plan', () => {
    expect(() => planFor(ctx, 'EmailMessage', 'update')).toThrow(NotImplementedError);
    expect(() => planFor(ctx, 'EmailTemplate', 'update')).toThrow(NotImplementedError);
    expect(planFor(ctx, 'EmailTemplate', 'delete').differences).toEqual([]);
  });
});
