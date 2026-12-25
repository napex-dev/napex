// The UI API resource of the org that a case's request stands for: the method, path and body a lightning/ui*Api adapter's configuration asks with.

import type { Json, UiCall } from '@napex/project/live';

export interface UiRoute {
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  path: string;
  body?: Json;
}

type Args = UiCall['args'];

const nameOf = (v: Json | undefined): string => {
  if (v && typeof v === 'object' && !Array.isArray(v) && typeof v.objectApiName === 'string') return typeof v.fieldApiName === 'string' ? `${v.objectApiName}.${v.fieldApiName}` : v.objectApiName;
  if (typeof v === 'string' || typeof v === 'number') return String(v);
  throw new Error(`the recorder cannot put ${JSON.stringify(v)} in a UI API path`);
};

const listOf = (v: Json | undefined): string => (Array.isArray(v) ? v : [v]).map(nameOf).join(',');

const query = (args: Args, names: string[]): string => {
  const pairs = names.filter((n) => args[n] !== undefined && args[n] !== null).map((n) => `${n}=${encodeURIComponent(listOf(args[n])).replaceAll('%2C', ',')}`);
  return pairs.length ? `?${pairs.join('&')}` : '';
};

const get = (path: string): UiRoute => ({ method: 'GET', path });
const inPath = (v: Json | undefined): string => encodeURIComponent(listOf(v)).replaceAll('%2C', ',');

const FIELDS = ['fields', 'optionalFields', 'layoutTypes', 'modes'];

const inputOf = (args: Args): { apiName?: Json; fields: Args; allowSaveOnDuplicate?: Json } => args.recordInput as { fields: Args };

interface Resource {
  takes: string[];
  route(args: Args): UiRoute;
}

const RESOURCES: { [adapter: string]: Resource } = {
  'lightning/uiRecordApi.getRecord': { takes: ['recordId', ...FIELDS], route: (a) => get(`/ui-api/records/${inPath(a.recordId)}${query(a, FIELDS)}`) },
  'lightning/uiRecordApi.getRecords': {
    takes: ['records'],
    route(a) {
      const [one, ...more] = a.records as Args[];
      if (!one || more.length) throw new Error('the recorder asks getRecords of one entry of records at a time');
      return get(`/ui-api/records/batch/${inPath(one.recordIds)}${query(one, FIELDS)}`);
    },
  },
  'lightning/uiRecordApi.getRecordUi': { takes: ['recordIds', 'layoutTypes', 'modes', 'optionalFields'], route: (a) => get(`/ui-api/record-ui/${inPath(a.recordIds)}${query(a, ['layoutTypes', 'modes', 'optionalFields'])}`) },
  'lightning/uiRecordApi.getRecordCreateDefaults': {
    takes: ['objectApiName', 'formFactor', 'recordTypeId', 'optionalFields'],
    route: (a) => get(`/ui-api/record-defaults/create/${inPath(a.objectApiName)}${query(a, ['formFactor', 'recordTypeId', 'optionalFields'])}`),
  },
  'lightning/uiRecordApi.createRecord': { takes: ['recordInput'], route: (a) => ({ method: 'POST', path: '/ui-api/records', body: inputOf(a) as unknown as Json }) },
  'lightning/uiRecordApi.updateRecord': {
    takes: ['recordInput'],
    route(a) {
      const { fields, ...rest } = inputOf(a);
      const { Id, ...others } = fields;
      return { method: 'PATCH', path: `/ui-api/records/${inPath(Id)}`, body: { ...rest, fields: others } as Json };
    },
  },
  'lightning/uiRecordApi.deleteRecord': { takes: ['recordId'], route: (a) => ({ method: 'DELETE', path: `/ui-api/records/${inPath(a.recordId)}` }) },
  'lightning/uiObjectInfoApi.getObjectInfo': { takes: ['objectApiName'], route: (a) => get(`/ui-api/object-info/${inPath(a.objectApiName)}`) },
  'lightning/uiObjectInfoApi.getObjectInfos': { takes: ['objectApiNames'], route: (a) => get(`/ui-api/object-info/batch/${inPath(a.objectApiNames)}`) },
  'lightning/uiObjectInfoApi.getPicklistValues': {
    takes: ['recordTypeId', 'fieldApiName'],
    route(a) {
      const [object, ...field] = nameOf(a.fieldApiName).split('.');
      return get(`/ui-api/object-info/${object}/picklist-values/${inPath(a.recordTypeId)}/${field.join('.')}`);
    },
  },
  'lightning/uiObjectInfoApi.getPicklistValuesByRecordType': { takes: ['objectApiName', 'recordTypeId'], route: (a) => get(`/ui-api/object-info/${inPath(a.objectApiName)}/picklist-values/${inPath(a.recordTypeId)}`) },
};

export function uiRouteOf({ adapter, args }: UiCall): UiRoute {
  const resource = RESOURCES[adapter];
  if (!resource) throw new Error(`the recorder has no UI API resource for ${adapter}`);
  const unsent = Object.keys(args).filter((n) => !resource.takes.includes(n));
  if (unsent.length) throw new Error(`${adapter}: the recorder does not send ${unsent.join(', ')}`);
  return resource.route(args);
}
