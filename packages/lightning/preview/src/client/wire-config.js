// When a wire has what it needs to fire, and what of its config is sent: Apex needs every parameter it names, a UI API adapter only its required ones.

const UI = {
  'lightning/uiRecordApi.getRecord': { required: ['recordId'], any: ['fields', 'layoutTypes', 'optionalFields'] },
  'lightning/uiRecordApi.getRecords': { required: ['records'] },
  'lightning/uiRecordApi.getRecordUi': { required: ['recordIds', 'layoutTypes', 'modes'] },
  'lightning/uiRecordApi.getRecordCreateDefaults': { required: ['objectApiName'] },
  'lightning/uiObjectInfoApi.getObjectInfo': { required: ['objectApiName'] },
  'lightning/uiObjectInfoApi.getObjectInfos': { required: ['objectApiNames'] },
  'lightning/uiObjectInfoApi.getPicklistValues': { required: ['recordTypeId', 'fieldApiName'] },
  'lightning/uiObjectInfoApi.getPicklistValuesByRecordType': { required: ['objectApiName', 'recordTypeId'] },
};

const given = (value) => value !== undefined && value !== null;

export function configOf(name, config) {
  const adapter = UI[name];
  if (!adapter) return Object.values(config).includes(undefined) ? undefined : config;
  if (!adapter.required.every((key) => given(config[key]))) return undefined;
  const named = adapter.any?.filter((key) => key in config) ?? [];
  if (named.length && !named.some((key) => given(config[key]))) return undefined;
  return Object.fromEntries(Object.entries(config).filter(([, value]) => value !== undefined));
}
