// When a wire has what it needs to fire, and what of its config is sent: Apex needs every parameter it names, a UI API adapter only its required ones.

/** By adapter: the parameters that must be there, and of `any`, at least one. */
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

/** The config to call with; undefined while the wire is not to fire. */
export function configOf(name, config) {
  const adapter = UI[name];
  if (!adapter) return Object.values(config).includes(undefined) ? undefined : config;
  if (!adapter.required.every((key) => given(config[key]))) return undefined;
  // Of those the wire names, one has to be there: `fields` not set yet is not a call without fields.
  const named = adapter.any?.filter((key) => key in config) ?? [];
  if (named.length && !named.some((key) => given(config[key]))) return undefined;
  return Object.fromEntries(Object.entries(config).filter(([, value]) => value !== undefined));
}
