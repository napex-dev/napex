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

import { NotImplementedError, findField, string, type Value } from '@napex/plugin-api';
import type { CreatedFields } from '../order-of-execution/created.ts';
import { addedError } from '../order-of-execution/fire.ts';
import { failRow } from '../order-of-execution/custom-validation.ts';
import { sobject } from '../order-of-execution/rows.ts';
import { STANDARD, type PlatformFamily } from '../order-of-execution/save-plan.ts';
import { taskPlan } from './activities.ts';
import { liveRows, type Attempt, type AttemptRow, type Phase } from '../order-of-execution/types.ts';
import { runningUserId } from '../userinfo.ts';

/** The text a row's own field holds, or null when it is unset or not text. */
function textOf(row: AttemptRow, name: string): string | null {
  const v = sobject(row.incoming!).fields.get(name.toLowerCase())?.value;
  return v?.t === 'String' ? v.v : null;
}

/** Writes a value into the row's record as its before triggers left it: the record the checks and the write go on. */
function put(row: AttemptRow, name: string, value: Value): void {
  const s = sobject(row.incoming!);
  s.fields.set(name.toLowerCase(), { name: findField(s.describe, name)!.name, value });
}

const isSet = (row: AttemptRow, name: string): boolean => sobject(row.incoming!).fields.has(name.toLowerCase());

/** The UiType a new EmailTemplate has, with defaults or saved (cases messaging/120, sobjects/114). */
const UI_TYPE = string('Aloha');

/** An EmailMessage without a Status starts as 5, Draft, though its describe flags no default (cases dml/100, 141). A Status the row sets is kept. */
const fillMessage: Phase = (at) => {
  for (const row of liveRows(at)) if (row.incoming && !isSet(row, 'Status')) put(row, 'Status', string('5'));
};

/** The error the org refuses an html template with: it needs a letterhead (case messaging/120). */
const LETTERHEAD = { code: 'FIELD_INTEGRITY_EXCEPTION', message: 'The task you attempted requires a Letterhead.: Letterhead ID', fields: ['BrandTemplateId'] };

/**
 * A template of type text or custom (case messaging/124) starts with TemplateStyle none and UiType Aloha; an explicit none reads back none (case
 * messaging/120). An html template without a letterhead is refused. Other types and styles are not recorded.
 */
const fillTemplate: Phase = (at: Attempt) => {
  for (const row of liveRows(at)) {
    if (!row.incoming || addedError(row.incoming)) continue;
    const type = textOf(row, 'TemplateType');
    if (type === 'html' && textOf(row, 'BrandTemplateId') === null) {
      failRow(at, row, [LETTERHEAD]);
      continue;
    }
    const style = textOf(row, 'TemplateStyle');
    if (type !== 'text' && type !== 'custom') throw new NotImplementedError(`the TemplateStyle of an EmailTemplate of type ${type ?? 'null'}`, at.ctx.loc);
    if (style !== null && style !== 'none') throw new NotImplementedError(`an EmailTemplate with TemplateStyle ${style}`, at.ctx.loc);
    put(row, 'TemplateStyle', string('none'));
    if (textOf(row, 'UiType') === null) put(row, 'UiType', UI_TYPE);
  }
};

/** The plan probe of the Task copy: Enhanced Email on (005); with it off the org has no EmailMessage type (006). */
const PROBE = 'order/005-plan-probe-enhanced-email-on.apex';

/** The plan probe of an EmailTemplate insert. */
const TEMPLATE_PROBE = 'order/010-plan-probe-email-template.apex';

/** The Task Status of the copy of a message Status (cases order/005, dml/269): New (0) and Draft (5) are In Progress, every other one is Completed. */
const COPY_STATUS: Record<string, string> = { '0': 'In Progress', '1': 'Completed', '2': 'Completed', '3': 'Completed', '4': 'Completed', '5': 'In Progress' };

/** The text of an HtmlBody as the copy's description holds it (case order/005): the tags are gone. Entities and line breaks are not recorded. */
function htmlText(html: string, at: Attempt): string {
  if (/[&\n]/.test(html)) throw new NotImplementedError('the Task copy of an EmailMessage whose HtmlBody has entities or line breaks', at.ctx.loc);
  return html.replace(/<[^>]*>/g, '');
}

/** An address list as the copy shows it: ';' becomes '; ' (case order/005). */
const addresses = (list: string | null): string => (list ?? '').split(';').map((a) => a.trim()).filter(Boolean).join('; ');

/**
 * With Enhanced Email on, a message related to a record gets a Task copy of itself, made once the message is stored and before its after
 * triggers (case order/005): subject `Email: <subject>`, status from the message's, a description of its addresses and body, owned by the
 * running user. The message's ActivityId points at the copy as the after triggers see it; the caller's record keeps null. A message with no
 * related record has no copy. All rows of the attempt are copied in one save, so the Task triggers run over the list.
 */
const copyTask: Phase = (at) => {
  const task = at.ctx.sobject('Task');
  if (!task) throw new NotImplementedError('the Task copy of an EmailMessage: Task is not in the schema', at.ctx.loc);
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
    // The Task copy of a message related to an Account (case order/005) or to a custom object with activities (case dml/268): the save of RelatedToId accepts only those.
    const target = at.store.records.get(related)?.describe;
    if (!related.startsWith('001') && !target?.custom) throw new NotImplementedError(`the Task copy of an EmailMessage related to a record of key prefix ${related.slice(0, 3)} (only an Account and a custom object are recorded)`, at.ctx.loc);
    const status = COPY_STATUS[text('Status') ?? ''];
    if (!status) throw new NotImplementedError(`the Task copy of an EmailMessage with Status ${text('Status')}`, at.ctx.loc);
    const subject = text('Subject');
    if (text('ToAddress') === null) throw new NotImplementedError('the Task copy of an EmailMessage without a ToAddress', at.ctx.loc);
    const body = text('TextBody') ?? (text('HtmlBody') === null ? '' : htmlText(text('HtmlBody')!, at));
    const description = `To: ${addresses(text('ToAddress'))}\nCC: ${addresses(text('CcAddress'))}\nBCC: ${addresses(text('BccAddress'))}\nAttachment: --none--\n\nSubject: ${subject ?? '[No subject]'}\nBody:\n${body}`;
    copied.push({
      row,
      fields: new Map([
        slot('Subject', string(`Email: ${subject ?? ''}`.trim())),
        slot('Status', string(status)),
        slot('Description', string(description)),
        slot('WhatId', string(related)),
        // The Task triggers see the owner already (case order/005).
        slot('OwnerId', string(runningUserId(at.ctx))),
      ]),
    });
  }
  if (!copied.length) return;
  const results = at.saveCreated('EmailMessage', 'Task', 'insert', copied.map((c) => c.fields));
  copied.forEach(({ row }, i) => {
    const made = results[i]!;
    if (made.errors.length) return failRow(at, row, made.errors);
    // The message points at its copy for the after triggers; the caller's own record does not (case order/005).
    at.store.records.update(row.savedAs!, (held) => held.set('activityid', { name: 'ActivityId', value: string(made.id!) }), { asIs: true });
  });
};

/** The Task copy is a Task like any other (its Status and Priority, IsClosed), and its TaskSubtype is Email once stored: the before triggers saw none (case order/005). */
const markEmail: Phase = (at) => {
  for (const row of liveRows(at)) sobject(row.incoming!).fields.set('tasksubtype', { name: 'TaskSubtype', value: string('Email') });
};

export const email: PlatformFamily = {
  family: 'email',
  objects: [
    {
      object: 'EmailMessage',
      plans: {
        // Enhanced Email off has no EmailMessage type in the conformance org (case order/006): only the on side is a recording.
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
