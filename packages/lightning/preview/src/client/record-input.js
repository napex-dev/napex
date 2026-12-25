// generateRecordInputFor* and createRecordInputFilteredByEditedFields, as @salesforce/lds-adapters-uiapi: a record as the input of a write.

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

export function createRecordInputFilteredByEditedFields(recordInput, originalRecord) {
  const fields = Object.entries(recordInput.fields).filter(([name, value]) => !originalRecord.fields?.[name] || value !== originalRecord.fields[name].value);
  return { apiName: undefined, fields: { ...(originalRecord.id && { Id: originalRecord.id }), ...Object.fromEntries(fields) } };
}
