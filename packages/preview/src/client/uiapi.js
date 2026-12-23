// The imperative functions of lightning/uiRecordApi: each write asks the server, then the wires that hold the record fetch it again.
// Which wires the org's Lightning Data Service refreshes, and when, is not recorded.

import { mockable, refreshRecords } from './apex.js';

const send = (name, args) => mockable(`lightning/uiRecordApi.${name}`)(args);

export function createRecord(recordInput) {
  return send('createRecord', { recordInput }).then((record) => refreshRecords([record?.id]).then(() => record));
}

export function updateRecord(recordInput, clientOptions) {
  const id = recordInput?.fields?.Id;
  return send('updateRecord', { recordInput, ...(clientOptions && { clientOptions }) }).then((record) => refreshRecords([id]).then(() => record));
}

export function deleteRecord(recordId) {
  return send('deleteRecord', { recordId }).then(() => refreshRecords([recordId]));
}

export const notifyRecordUpdateAvailable = (records) => refreshRecords((records ?? []).map((r) => r.recordId));
export const getRecordNotifyChange = notifyRecordUpdateAvailable;
