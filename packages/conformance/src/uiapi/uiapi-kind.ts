// The UI API kind of conformance case, as the recorder and the check take it.

import { writeFileSync } from 'node:fs';
import { expectedBeside, readJson, type CaseKind } from '../case.ts';
import { compactJson } from '../record/compact-json.ts';
import { DEFAULT_VARIANT } from '../scratch-orgs/variants.ts';
import { askPreview, compareUi, readUiCase, UI_CASE_SUFFIX, type UiRecording } from './uiapi-case.ts';
import { recordUiCase } from './uiapi-record.ts';

export const uiapiKind: CaseKind<UiRecording, Omit<UiRecording, 'apiVersion'>> = {
  areas: ['uiapi'],
  claims: (name) => name.endsWith(UI_CASE_SUFFIX),
  read: (path) => ({ expectedPath: expectedBeside(path, UI_CASE_SUFFIX), variant: readUiCase(path).variant ?? DEFAULT_VARIANT, switched: [] }),
  stub(slug, { number }) {
    const spec = {
      about: `${slug.replace(/-/g, ' ')}: say what the case shows`,
      records: { account: { apiName: 'Account', fields: { Name: 'Sb' } } },
      request: { adapter: 'lightning/uiRecordApi.getRecord', args: { recordId: '@account', fields: ['Account.Name'] } },
    };
    return { name: `${number}-${slug}${UI_CASE_SUFFIX}`, text: `${JSON.stringify(spec, null, 2)}\n` };
  },
  run(c) {
    const previewed = askPreview(readUiCase(c.path));
    const shown = 'answer' in previewed ? { answer: previewed.answer } : { debug: [] };
    if ('gap' in previewed) return { shown, gap: previewed.gap };
    if ('problem' in previewed) return { shown, problem: previewed.problem };
    const { records, users, answer } = previewed;
    return { shown, made: { records, users, ...answer } };
  },
  record: recordUiCase,
  recorded: (c) => readJson<UiRecording>(c.expectedPath),
  write: (c, recording) => writeFileSync(c.expectedPath, `${compactJson(recording)}\n`),
  differences: (_c, recorded, { records, users, status, body }) => compareUi(recorded, { records, users, answer: { status, body } }),
  shown: ({ status, body }) => ({ answer: { status, body } }),
  classDirs: () => [],
};
