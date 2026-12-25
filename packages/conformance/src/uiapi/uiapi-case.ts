// The UI API kind of conformance case (`cases/<area>/NNN-name.uiapi.json`): its format, its request asked of the preview's UI API, and that answer compared with the org's.

import { existsSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { ID18, isId18 } from '@napex/apex-model';
import { openProject, type OpenedProject } from '@napex/project';
import { openLiveOrg, type CallOutcome, type Json, type UiCall, type UserChoice } from '@napex/project/live';
import { UNRECORDED } from '@napex/lightning-data';
import { cacheCaseParses } from '../local/parse-cache.ts';
import { ORG_SOURCE_DIR, RUNNING_USER_SETS } from '../local/schema.ts';
import { DEFAULT_VARIANT } from '../scratch-orgs/variants.ts';

export const UI_CASE_SUFFIX = '.uiapi.json';

export const UI_USER = { timeZone: 'America/Los_Angeles', locale: 'en_US', language: 'en_US' };

interface UiCaseRecord {
  apiName: string;
  fields: { [name: string]: Json };
}

export interface UiCase {
  about?: string;
  variant?: string;
  records?: { [ref: string]: UiCaseRecord };
  user?: UserChoice;
  request: UiCall;
}

export interface UiAnswer {
  status: number;
  body: Json;
}

export type RecordIds = { [ref: string]: string };

export interface UiUsers {
  running: string;
  case?: string;
}

export interface UiRecording extends UiAnswer {
  apiVersion: string;
  records: RecordIds;
  users?: UiUsers;
}

export const readUiCase = (path: string): UiCase => JSON.parse(readFileSync(path, 'utf8')) as UiCase;

const RECORD_TYPE = '@recordType:';

const refsIn = (value: Json): string[] => {
  if (Array.isArray(value)) return value.flatMap(refsIn);
  if (value && typeof value === 'object') return Object.values(value).flatMap(refsIn);
  return typeof value === 'string' && value.startsWith('@') ? [value] : [];
};

const namedIn = (spec: UiCase): Set<string> => new Set(refsIn([Object.values(spec.records ?? {}).map((r) => r.fields), spec.request.args]));

export function recordTypeRefs(spec: UiCase): { ref: string; object: string; name: string }[] {
  return [...namedIn(spec)].flatMap((value) => {
    if (!value.startsWith(RECORD_TYPE)) return [];
    const [object, ...name] = value.slice(RECORD_TYPE.length).split('.');
    return [{ ref: value.slice(1), object: object!, name: name.join('.') }];
  });
}

export const userRefs = (spec: UiCase): ('runningUser' | 'caseUser')[] => (['runningUser', 'caseUser'] as const).filter((ref) => namedIn(spec).has(`@${ref}`));

export function withRefs(value: Json, ids: RecordIds): Json {
  if (Array.isArray(value)) return value.map((v) => withRefs(v, ids));
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, withRefs(v, ids)]));
  if (typeof value !== 'string' || !value.startsWith('@')) return value;
  const id = ids[value.slice(1)];
  if (!id) throw new Error(`the case names ${value}, which is not one of its records made before it`);
  return id;
}

const SUCCESS: { [name: string]: number } = { 'lightning/uiRecordApi.createRecord': 201, 'lightning/uiRecordApi.deleteRecord': 204 };

const projects = new Map<string, OpenedProject>();

function projectOf(variant: string): OpenedProject {
  let project = projects.get(variant);
  if (!project) {
    const source = `../org/variant-source/${variant}`;
    const own = variant !== DEFAULT_VARIANT && existsSync(join(ORG_SOURCE_DIR, '..', source));
    project = openProject(join(ORG_SOURCE_DIR, '..'), {
      ...(variant !== DEFAULT_VARIANT && { variant }),
      ...(own && { sources: [{ path: relative(join(ORG_SOURCE_DIR, '..'), join(ORG_SOURCE_DIR, '..', source)) }] }),
      assignPerms: RUNNING_USER_SETS,
      locale: UI_USER.locale,
      timeZone: UI_USER.timeZone,
    });
    cacheCaseParses();
    projects.set(variant, project);
  }
  return project;
}

type Previewed = { records: RecordIds; users?: UiUsers } & ({ answer: UiAnswer } | { gap: string } | { problem: string });

export function askPreview(spec: UiCase): Previewed {
  const project = projectOf(spec.variant ?? DEFAULT_VARIANT);
  const live = openLiveOrg(() => project, { seed: () => [] });
  const records: RecordIds = {};
  const failed = (outcome: Exclude<CallOutcome, { kind: 'result' }>, doing: string): Previewed => {
    if (outcome.kind === 'gap') return { records, gap: outcome.message };
    return { records, problem: `${doing}: ${outcome.kind === 'error' ? `${outcome.error.status} ${JSON.stringify(outcome.error.body)}` : outcome.message}` };
  };
  for (const { ref, object, name } of recordTypeRefs(spec)) {
    const { outcome } = live.uiCall({ adapter: 'lightning/uiObjectInfoApi.getObjectInfo', args: { objectApiName: object } });
    if (outcome.kind !== 'result') return failed(outcome, `looking up @${ref}`);
    const types = (outcome.value as { recordTypeInfos: { [id: string]: { name: string; recordTypeId: string } } }).recordTypeInfos;
    const found = Object.values(types).find((t) => t.name === name);
    if (!found) return { records, problem: `the source holds no record type ${name} of ${object}` };
    records[ref] = found.recordTypeId;
  }
  const users: UiUsers = { running: live.currentUser().name };
  const ids = { runningUser: live.currentUser().id };
  if (spec.user) {
    const set = live.setUser(spec.user);
    if ('refused' in set) return { records, problem: `the user of the case: ${set.refused}` };
    users.case = set.user.name;
    Object.assign(ids, { caseUser: set.user.id });
    live.setUser(undefined);
  }
  for (const ref of userRefs(spec)) records[ref] = (ids as { [ref: string]: string })[ref]!;
  for (const [ref, record] of Object.entries(spec.records ?? {})) {
    if (spec.user && Object.values(record.fields).includes('@caseUser')) live.setUser(spec.user);
    const { outcome } = live.uiCall({ adapter: 'napex/uiCase.insert', args: { recordInput: { apiName: record.apiName, fields: withRefs(record.fields, records) } } });
    live.setUser(undefined);
    if (outcome.kind !== 'result') return failed(outcome, `setting up @${ref}`);
    records[ref] = (outcome.value as { id: string }).id;
  }
  if (spec.user) live.setUser(spec.user);
  const { outcome } = live.uiCall({ adapter: spec.request.adapter, args: withRefs(spec.request.args, records) as UiCall['args'] });
  if (outcome.kind === 'result') return { records, users, answer: { status: SUCCESS[spec.request.adapter] ?? 200, body: outcome.value } };
  if (outcome.kind === 'error') return { records, users, answer: { status: outcome.error.status, body: outcome.error.body } };
  return failed(outcome, 'asking');
}

const VOLATILE = ['eTag', 'weakEtag'];
const SYSTEM_TIMES = ['lastModifiedDate', 'systemModstamp'];
const SYSTEM_TIME_FIELDS = ['CreatedDate', 'LastModifiedDate', 'SystemModstamp'];

const shapeOfTime = (v: Json): Json => (typeof v === 'string' ? v.replace(/\d+/g, '9').replace(/\b[AP]M\b/, 'XM') : v);

const isMap = (v: Json | undefined): v is { [key: string]: Json } => !!v && typeof v === 'object' && !Array.isArray(v);

const KEYED_BY_ID = ['recordTypeInfos', 'records'];

const MASTER_RECORD_TYPE = '012000000000000AAA';

const nameIn = (v: Json | undefined): string => (isMap(v) && typeof v.name === 'string' ? v.name : '');

function unread(expected: Json, actual: Json): Json {
  if (isMap(actual) && UNRECORDED in actual) return actual;
  if (Array.isArray(expected) && Array.isArray(actual)) return expected.map((v, i) => (i < actual.length ? unread(v, actual[i]!) : v));
  if (!isMap(expected) || !isMap(actual)) return expected;
  const marked = Object.entries(actual).filter(([k, v]) => !(k in expected) && isMap(v) && UNRECORDED in v);
  const counterpart = (k: string, at: number): Json | undefined => actual[k] ?? (isId18(k) ? actual[Object.keys(actual)[at]!] : undefined);
  const kept = Object.entries(expected).map(([k, v], at) => {
    const held = counterpart(k, at);
    return [k, held === undefined ? v : unread(v, held)];
  });
  return { ...Object.fromEntries(kept), ...Object.fromEntries(marked) };
}

function maskUiBody(body: Json, records: RecordIds, users?: UiUsers): Json {
  const names = new Map(Object.entries(users ?? {}).flatMap(([who, name]): [string, string][] => (name ? [[name, `<name of the ${who} user>`]] : [])));
  const refs = new Map(Object.entries(records).map(([ref, id]) => [id.slice(0, 15), `<@${ref}>`]));
  const seen = new Map<string, string>();
  const idName = (id: string): string => {
    const key = id.slice(0, 15);
    const ref = refs.get(key);
    if (ref) return ref;
    if (!seen.has(key)) seen.set(key, `<Id ${id.startsWith('a') ? 'custom' : id.slice(0, 3)} #${seen.size + 1}>`);
    return seen.get(key)!;
  };
  const ownShortId = isMap(body) && typeof body.id === 'string' ? body.id.slice(0, 15) : undefined;
  const walk = (value: Json, key: string, parent: string): Json => {
    if (typeof value === 'string') {
      if (key === 'keyPrefix' && value.startsWith('a')) return '<custom key prefix>';
      if (value === ownShortId) return '<the 15-character Id of the record>';
      if (SYSTEM_TIMES.includes(key)) return shapeOfTime(value);
      return names.get(value) ?? value.replace(ID18, (id) => (isId18(id) && id !== MASTER_RECORD_TYPE ? idName(id) : id));
    }
    if (Array.isArray(value)) return value.map((v) => walk(v, key, parent));
    if (!isMap(value)) return value;
    if (UNRECORDED in value) return value;
    const systemField = parent === 'fields' && SYSTEM_TIME_FIELDS.includes(key);
    return Object.fromEntries(
      Object.keys(value)
        .filter((k) => !VOLATILE.includes(k))
        .sort(key === 'recordTypeInfos' ? (a, b) => nameIn(value[a]).localeCompare(nameIn(value[b])) : undefined)
        .map((k) => {
          const masked = systemField && (k === 'value' || k === 'displayValue') ? shapeOfTime(value[k]!) : walk(value[k]!, k, key);
          return [KEYED_BY_ID.includes(key) ? (walk(k, '', '') as string) : k, masked];
        }),
    );
  };
  return walk(body, '', '');
}

const shown = (v: Json | undefined): string => {
  if (v === undefined) return 'nothing';
  const text = JSON.stringify(v);
  return text.length > 120 ? `${text.slice(0, 120)}…` : text;
};

function differences(expected: Json | undefined, actual: Json | undefined, path: string): string[] {
  if (Array.isArray(expected) && Array.isArray(actual)) {
    return Array.from({ length: Math.max(expected.length, actual.length) }, (_, i) => differences(expected[i], actual[i], `${path}[${i}]`)).flat();
  }
  if (isMap(expected) && isMap(actual)) {
    return [...new Set([...Object.keys(expected), ...Object.keys(actual)])].sort().flatMap((k) => differences(expected[k], actual[k], `${path}.${k}`));
  }
  return expected === actual ? [] : [`${path}: expected ${shown(expected)}, got ${shown(actual)}`];
}

export function compareUi(recorded: UiRecording, { records, users, answer }: { records: RecordIds; users?: UiUsers; answer: UiAnswer }): string[] {
  const status = recorded.status === answer.status ? [] : [`status: expected ${recorded.status}, got ${answer.status}`];
  return [...status, ...differences(maskUiBody(unread(recorded.body, answer.body), recorded.records, recorded.users), maskUiBody(answer.body, records, users), 'body')];
}
