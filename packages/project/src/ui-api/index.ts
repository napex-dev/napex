// The lightning/ui*Api adapters and functions a live org answers, and what the preview's own record picker asks, by `module.name` (docs/explanation/design/preview.md).

import type { Json } from '../live-org.ts';
import type { Args, Ui } from './context.ts';
import { getRecordCreateDefaults } from './defaults.ts';
import { getObjectInfo, getObjectInfos } from './object-info.ts';
import { pickedRecord, searchRecords } from './picker.ts';
import { getPicklistValues, getPicklistValuesByRecordType } from './picklists.ts';
import { getRecord, getRecords } from './read.ts';
import { getRecordUi } from './record-ui.ts';
import { createRecord, deleteRecord, updateRecord } from './write.ts';

export interface UiAdapter {
  /** Whether it saves, so that the request is committed and runs the triggers. */
  writes?: true;
  run(ui: Ui, args: Args): Json;
}

export const UI_ADAPTERS: { [name: string]: UiAdapter } = {
  'lightning/uiRecordApi.getRecord': { run: getRecord },
  'lightning/uiRecordApi.getRecords': { run: getRecords },
  'lightning/uiRecordApi.getRecordCreateDefaults': { run: getRecordCreateDefaults },
  'lightning/uiRecordApi.getRecordUi': { run: getRecordUi },
  'lightning/uiRecordApi.createRecord': { writes: true, run: createRecord },
  'lightning/uiRecordApi.updateRecord': { writes: true, run: updateRecord },
  'lightning/uiRecordApi.deleteRecord': { writes: true, run: deleteRecord },
  'lightning/recordPicker.record': { run: pickedRecord },
  'lightning/recordPicker.search': { run: searchRecords },
  'lightning/uiObjectInfoApi.getObjectInfo': { run: getObjectInfo },
  'lightning/uiObjectInfoApi.getObjectInfos': { run: getObjectInfos },
  'lightning/uiObjectInfoApi.getPicklistValues': { run: getPicklistValues },
  'lightning/uiObjectInfoApi.getPicklistValuesByRecordType': { run: getPicklistValuesByRecordType },
};

export const answersAdapter = (name: string): boolean => Object.hasOwn(UI_ADAPTERS, name);
