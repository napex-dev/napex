// Platform layer, family Email: what the org fills on EmailMessage and EmailTemplate before the required check, the letterhead refusal of an html template, and the Task copy of an EmailMessage under Enhanced Email (docs/explanation/design/saves.md).
//
// | Behaviour                                                    | Phase                   | Org setting       | Case                       | Documentation                                                |
// | ------------------------------------------------------------ | ----------------------- | ----------------- | -------------------------- | ------------------------------------------------------------ |
// | EmailMessage.Status is 5 (Draft) when not set                | before customValidation | none              | dml/100, dml/141           | EmailMessage object reference, Status                        |
// | EmailTemplate of type text or custom: TemplateStyle none, UiType Aloha | before customValidation | none | messaging/120, messaging/124, order/010 | EmailTemplate object reference                               |
// | EmailTemplate of type html without a letterhead refused      | before customValidation | none              | messaging/120, order/010   | EmailTemplate object reference                               |
// | EmailMessage related to an Account or to a custom object with activities: a Task copy (Subject, Status from the message's, Description, TaskSubtype Email), ActivityId points at it | after write | enhancedEmail on | order/005, dml/268, dml/269 | EmailMessage object reference, Enhanced Email considerations |
// | EmailMessage with Enhanced Email off: the org has no EmailMessage type, so the save is a Gap | after write | enhancedEmail off | order/006          | Enhanced Email considerations                                |
//
// Only the insert is recorded. A delete of a template shows nothing special (messaging/120); every other verb is a Gap.

import { NotImplementedError, findField, string, type Value } from '@napex/apex-model';
import type { CreatedFields } from '../order-of-execution/types.ts';
import { addedErrors } from '../order-of-execution/fire.ts';
import { failRow } from '../order-of-execution/refusal.ts';
import { sobject } from '../order-of-execution/rows.ts';
import { STANDARD, type PlatformFamily } from '../order-of-execution/save-plan.ts';
import { taskPlan } from './activities.ts';
import { liveRows, type Attempt, type AttemptRow, type Phase } from '../order-of-execution/types.ts';
import { runningUserId } from '../../records/index.ts';

function textOf(row: AttemptRow, name: string): string | null {
  const v = sobject(row.incoming!).fields.get(name.toLowerCase())?.value;
  return v?.t === 'String' ? v.v : null;
}

function put(row: AttemptRow, name: string, value: Value): void {
  const s = sobject(row.incoming!);
  s.fields.set(name.toLowerCase(), { name: findField(s.describe, name)!.name, value });
}

const isSet = (row: AttemptRow, name: string): boolean => sobject(row.incoming!).fields.has(name.toLowerCase());

const UI_TYPE = string('Aloha');

const fillMessage: Phase = (at) => {
  for (const row of liveRows(at)) if (row.incoming && !isSet(row, 'Status')) put(row, 'Status', string('5'));
};

const LETTERHEAD = { code: 'FIELD_INTEGRITY_EXCEPTION', message: 'The task you attempted requires a Letterhead.: Letterhead ID', fields: ['BrandTemplateId'] };

const fillTemplate: Phase = (at: Attempt) => {
  for (const row of liveRows(at)) {
    if (!row.incoming || addedErrors(row.incoming, row.kind)) continue;
    const type = textOf(row, 'TemplateType');
    if (type === 'html' && textOf(row, 'BrandTemplateId') === null) {
      failRow(at, row, [LETTERHEAD]);
      continue;
    }
    const style = textOf(row, 'TemplateStyle');
    if (type !== 'text' && type !== 'custom') throw new NotImplementedError(`the TemplateStyle of an EmailTemplate of type ${type ?? 'null'}`, at.host.loc);
    if (style !== null && style !== 'none') throw new NotImplementedError(`an EmailTemplate with TemplateStyle ${style}`, at.host.loc);
    put(row, 'TemplateStyle', string('none'));
    if (textOf(row, 'UiType') === null) put(row, 'UiType', UI_TYPE);
  }
};

const PROBE = 'order/005-plan-probe-enhanced-email-on.apex';

const TEMPLATE_PROBE = 'order/010-plan-probe-email-template.apex';

const COPY_STATUS: Record<string, string> = { '0': 'In Progress', '1': 'Completed', '2': 'Completed', '3': 'Completed', '4': 'Completed', '5': 'In Progress' };

function htmlText(html: string, at: Attempt): string {
  if (/[&\n]/.test(html)) throw new NotImplementedError('the Task copy of an EmailMessage whose HtmlBody has entities or line breaks', at.host.loc);
  return html.replace(/<[^>]*>/g, '');
}

const addresses = (list: string | null): string => (list ?? '').split(';').map((a) => a.trim()).filter(Boolean).join('; ');

const copyTask: Phase = (at) => {
  const task = at.host.sobject('Task');
  if (!task) throw new NotImplementedError('the Task copy of an EmailMessage: Task is not in the schema', at.host.loc, 'project-data');
  const slot = (name: string, value: Value): [string, { name: string; value: Value }] => [name.toLowerCase(), { name: findField(task, name)!.name, value }];
  const copied: { row: AttemptRow; fields: CreatedFields }[] = [];
  for (const row of liveRows(at)) {
    if (!row.savedAs) continue;
    const stored = at.store.records.get(row.savedAs)!.fields;
    const text = (name: string): string | null => {
      const v = stored.get(name.toLowerCase())?.value;
      return v?.t === 'String' ? v.v : null;
    };
    const related = text('RelatedToId');
    if (!related) continue;
    const target = at.store.records.get(related)?.describe;
    if (!related.startsWith('001') && !target?.custom) throw new NotImplementedError(`the Task copy of an EmailMessage related to a record of key prefix ${related.slice(0, 3)} (only an Account and a custom object are recorded)`, at.host.loc);
    const status = COPY_STATUS[text('Status') ?? ''];
    if (!status) throw new NotImplementedError(`the Task copy of an EmailMessage with Status ${text('Status')}`, at.host.loc);
    const subject = text('Subject');
    if (text('ToAddress') === null) throw new NotImplementedError('the Task copy of an EmailMessage without a ToAddress', at.host.loc);
    const body = text('TextBody') ?? (text('HtmlBody') === null ? '' : htmlText(text('HtmlBody')!, at));
    const description = `To: ${addresses(text('ToAddress'))}\nCC: ${addresses(text('CcAddress'))}\nBCC: ${addresses(text('BccAddress'))}\nAttachment: --none--\n\nSubject: ${subject ?? '[No subject]'}\nBody:\n${body}`;
    copied.push({
      row,
      fields: new Map([
        slot('Subject', string(`Email: ${subject ?? ''}`.trim())),
        slot('Status', string(status)),
        slot('Description', string(description)),
        slot('WhatId', string(related)),
        slot('OwnerId', string(runningUserId(at.host.run))),
      ]),
    });
  }
  if (!copied.length) return;
  const results = at.saveCreated('EmailMessage', 'Task', 'insert', copied.map((c) => c.fields));
  copied.forEach(({ row }, i) => {
    const made = results[i]!;
    if (made.errors.length) return failRow(at, row, made.errors);
    at.store.records.update(row.savedAs!, (held) => held.set('activityid', { name: 'ActivityId', value: string(made.id!) }), { asIs: true });
  });
};

const markEmail: Phase = (at) => {
  for (const row of liveRows(at)) sobject(row.incoming!).fields.set('tasksubtype', { name: 'TaskSubtype', value: string('Email') });
};

export const email: PlatformFamily = {
  family: 'email',
  objects: [
    {
      object: 'EmailMessage',
      plans: {
        insert: STANDARD.before('customValidation', fillMessage, { touches: ['Status'] }).after('write', copyTask, {
          when: 'enhancedEmail',
          recorded: [true],
          touches: ['Status', 'RelatedToId', 'Subject', 'TextBody', 'HtmlBody', 'ToAddress', 'CcAddress', 'BccAddress', 'ActivityId'],
        }).pinnedBy(PROBE),
      },
    },
    {
      object: 'EmailTemplate',
      newDefaults: { UiType: UI_TYPE },
      plans: {
        insert: STANDARD.before('customValidation', fillTemplate, { touches: ['TemplateType', 'TemplateStyle', 'UiType', 'BrandTemplateId'] }).pinnedBy(TEMPLATE_PROBE),
        delete: { plain: 'messaging/120' },
      },
    },
  ],
  created: [
    { object: 'Task', by: 'EmailMessage', plans: { insert: taskPlan.before('write', markEmail, { touches: ['TaskSubtype'] }).pinnedBy(PROBE) } },
  ],
};
