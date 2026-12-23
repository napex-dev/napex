// generateRecordInputForCreate, generateRecordInputForUpdate and createRecordInputFilteredByEditedFields: a record as the input of a write.
// As the published functions of @salesforce/lds-adapters-uiapi behave.

/** The record's own values: a nested record is another record's, and no input. Fields the object info says cannot be written are left out. */
function valuesOf(record, objectInfo, can) {
  return Object.fromEntries(
    Object.entries(record.fields)
      .filter(([name, { value }]) => !(value && typeof value === 'object') && (!objectInfo || objectInfo.fields[name]?.[can]))
      .map(([name, { value }]) => [name, value]),
  );
}

export function generateRecordInputForCreate(record, objectInfo) {
  const { Id: _, ...fields } = valuesOf(record, objectInfo, 'createable');
  return { apiName: record.apiName, fields };
}

export function generateRecordInputForUpdate(record, objectInfo) {
  return { fields: { ...valuesOf(record, objectInfo, 'updateable'), Id: record.id } };
}

/** The edited fields, with the original record's Id; nothing else of the input is kept. */
export function createRecordInputFilteredByEditedFields(recordInput, originalRecord) {
  const fields = Object.entries(recordInput.fields).filter(([name, value]) => !originalRecord.fields?.[name] || value !== originalRecord.fields[name].value);
  return { apiName: undefined, fields: { ...(originalRecord.id && { Id: originalRecord.id }), ...Object.fromEntries(fields) } };
}
