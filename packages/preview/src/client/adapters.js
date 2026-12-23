// The functions of `lightning/ui*Api` and GraphQL the browser answers or starts itself, by `module.name`. Every other import is a mockable call: the server answers the adapters it knows, and the rest are Gaps unless mocked.

import { createRecordInputFilteredByEditedFields, generateRecordInputForCreate, generateRecordInputForUpdate } from './record-input.js';
import { createRecord, deleteRecord, getRecordNotifyChange, notifyRecordUpdateAvailable, updateRecord } from './uiapi.js';

/** A field of a record as `getRecord` gives it: `Account.Name`, `Contact.Account.Name`, or the imported field token. */
function fieldOf(record, field) {
  const name = typeof field === 'string' ? field : `${field.objectApiName}.${field.fieldApiName}`;
  const path = name.split('.').slice(1);
  let at = { value: record };
  for (const step of path) {
    // Reading on through an empty relationship gives null (getFieldValue of @salesforce/lds-adapters-uiapi).
    if (at?.value === null) return null;
    at = at?.value?.fields?.[step];
  }
  return at;
}

const readOf = (key) => (record, field) => {
  const found = fieldOf(record, field);
  return found === null ? null : found?.[key];
};
const getFieldValue = readOf('value');
const getFieldDisplayValue = readOf('displayValue');
const gql = (strings, ...values) => String.raw({ raw: strings }, ...values);

export const adapters = {
  'lightning/uiRecordApi.getFieldValue': getFieldValue,
  'lightning/uiRecordApi.getFieldDisplayValue': getFieldDisplayValue,
  'lightning/uiGraphQLApi.gql': gql,
  'lightning/graphql.gql': gql,
  'lightning/uiRecordApi.createRecord': createRecord,
  'lightning/uiRecordApi.updateRecord': updateRecord,
  'lightning/uiRecordApi.deleteRecord': deleteRecord,
  'lightning/uiRecordApi.getRecordNotifyChange': getRecordNotifyChange,
  'lightning/uiRecordApi.notifyRecordUpdateAvailable': notifyRecordUpdateAvailable,
  'lightning/uiRecordApi.generateRecordInputForCreate': generateRecordInputForCreate,
  'lightning/uiRecordApi.generateRecordInputForUpdate': generateRecordInputForUpdate,
  'lightning/uiRecordApi.createRecordInputFilteredByEditedFields': createRecordInputFilteredByEditedFields,
};
