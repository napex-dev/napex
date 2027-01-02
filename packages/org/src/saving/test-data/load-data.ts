import { ApexException, Decimal, NotImplementedError, decimal, findField, getField, isCustomMetadata, isPlatformEvent, newSObject, setField, sobjectOf, temporalOf, type ApexObject, type SObjectDescribe, type Value } from '@napex/apex-model';
import type { Querier } from '../../querying/index.ts';
import { padToScale, runningJob, staticResourceNamed, undoPoint } from '../../records/index.ts';
import type { RowError } from '../order-of-execution/types.ts';
import { save } from '../order-of-execution/save.ts';
import type { SaveHost } from '../save-host.ts';
import { csvRecords, type CsvRecord } from './csv-records.ts';
import { loadCustomMetadata } from './load-custom-metadata.ts';
import { checkLoadable, readLoaded } from './loaded-rows.ts';
import { loadError, loadRefusal, testEnded } from './refusals.ts';

const CONTENT_TYPES = new Set(['text/csv', 'text/plain', 'application/vnd.ms-excel', 'application/octet-stream']);
const SET_AFTER_THE_SAVE = new Set(['CreatedDate', 'LastModifiedDate']);
const NOT_SET = new Set([...SET_AFTER_THE_SAVE, 'SystemModstamp']);

const textOf = (value: Value | undefined): string | null => (value?.t === 'String' ? value.v : null);

function csvOf({ run, loc }: SaveHost, resource: string): string {
  const { contentType: type, body } = staticResourceNamed(run, resource, 'Test.loadData', loc);
  if (type === 'application/json') throw loadError('System.TypeException', `Content type not allowed for Test.loadData(): ${type}`);
  if (!CONTENT_TYPES.has(type)) throw new NotImplementedError(`Test.loadData of a static resource of the content type ${type}`, loc);
  const bytes = body();
  if (!bytes.length) throw new NotImplementedError(`Test.loadData of ${resource}, an empty static resource`, loc);
  const text = Buffer.from(bytes).toString('utf8');
  if (text.includes('\ufffd')) throw new NotImplementedError(`Test.loadData of ${resource}, which is not UTF-8`, loc);
  return text;
}

function recordOf(d: SObjectDescribe, { values }: CsvRecord): ApexObject {
  const record = newSObject(d);
  for (const [field, value] of values) if (!NOT_SET.has(field.name)) setField(sobjectOf(record)!, field, value);
  return record;
}

function insert(host: SaveHost, rows: ApexObject[]): string[] {
  const before = undoPoint(host.run);
  try {
    return save(host, { verb: 'insert', rows, allOrNone: true, entry: 'testData' }).map((r) => r.id!);
  } catch (err) {
    if (!(err instanceof ApexException) || err.type !== 'System.DmlException' || !Array.isArray(err.data)) throw err;
    before.refuse();
    throw loadRefusal((err.data as RowError[])[0]!, host.loc);
  }
}

function setSystemDates({ run, loc }: SaveHost, id: string, { values }: CsvRecord): void {
  const given = [...values].filter(([field]) => SET_AFTER_THE_SAVE.has(field.name));
  if (!given.length) return;
  run.store.records.update(id, (fields) => {
    for (const [{ name }, value] of given) fields.set(name.toLowerCase(), { name, value });
    const at = (key: string) => temporalOf(fields.get(key)?.value ?? null)?.key ?? 0;
    if (at('lastmodifieddate') < at('createddate')) throw new NotImplementedError('Test.loadData of a LastModifiedDate before the CreatedDate', loc);
  }, { asIs: true });
}

const NUMBERS = new Set(['double', 'currency', 'percent']);

function showGivenNumbers(d: SObjectDescribe, row: ApexObject, { values }: CsvRecord): void {
  const state = sobjectOf(row)!;
  for (const [field, given] of values) {
    if (!NUMBERS.has(field.type) || given?.t !== 'Decimal' || (d.name === 'Opportunity' && field.name === 'Probability')) continue;
    const stored = getField(state, field);
    if (stored?.t !== 'Decimal') continue;
    const [a, b] = Decimal.align(stored.v, given.v);
    if (a === b) state.fields.set(field.name.toLowerCase(), { name: field.name, value: decimal(given.v) });
  }
  padToScale(d, state.fields);
}

function loadRecords(host: SaveHost, querier: Querier, d: SObjectDescribe, records: readonly CsvRecord[]): ApexObject[] {
  const ids = insert(host, records.map((record) => recordOf(d, record)));
  records.forEach((record, i) => setSystemDates(host, ids[i]!, record));
  const loaded = readLoaded(host.run, querier, d, ids);
  loaded.forEach((row, i) => showGivenNumbers(d, row, records[i]!));
  return loaded;
}

export function loadData(host: SaveHost, querier: Querier, object: string | null, resource: string | null): ApexObject[] {
  if (!host.runningTest()) throw loadError('System.TypeException', 'Test.loadData() can only be called from test methods');
  if (object === null) throw loadError('System.NullPointerException', 'sObject type token cannot be null');
  if (resource === null) throw loadError('System.NullPointerException', 'staticResourceName cannot be null');
  const { run, loc } = host;
  const text = csvOf(host, resource);
  const d = host.sobject(object);
  if (!d) throw new NotImplementedError(`Test.loadData of ${object}, which the schema does not have`, loc, 'project-data');
  if (isPlatformEvent(d)) throw new NotImplementedError(`Test.loadData of the platform event ${d.name}`, loc);
  checkLoadable(d, loc);
  const { records, refusedNumber } = csvRecords({ text, resource, describe: d, loadedIds: run.loadedIds, inJob: runningJob(run) !== null, loc });
  if (refusedNumber) throw testEnded();
  const loaded = isCustomMetadata(d) ? loadCustomMetadata(host, querier, d, records) : loadRecords(host, querier, d, records);
  const id = findField(d, 'Id')!;
  records.forEach((record, i) => {
    if (record.id !== null) run.loadedIds.set(record.id, textOf(getField(sobjectOf(loaded[i]!)!, id))!);
  });
  return loaded;
}
