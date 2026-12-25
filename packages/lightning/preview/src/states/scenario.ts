// What one page shows: the URL's preview state, its unsaved changes and the URL's own record, props and user, merged into what answers its calls.

import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Json, UserChoice } from '@napex/project/live';
import { readStates, type Mock, type StateDef, type StateProblem } from './states.ts';

export interface Scenario {
  state?: string;
  states: string[];
  mocks: { [name: string]: Mock };
  props: { [name: string]: Json };
  recordId?: string;
  objectApiName?: string;
  user?: UserChoice;
  calloutMock?: string;
  unsaved: boolean;
  problem?: StateProblem | { message: string };
  draftGone?: boolean;
}

export type Changes = { [name: string]: Mock | null };

const list = (text: string | null) => (text ? text.split(',').map((s) => s.trim()).filter(Boolean) : []);

function userOf(query: URLSearchParams): UserChoice | undefined {
  const username = query.get('user');
  if (username) return { username };
  const profile = query.get('profile');
  if (!profile) return undefined;
  const permissionSets = list(query.get('permsets'));
  const permissionSetGroups = list(query.get('psgs'));
  const role = query.get('role');
  return { profile, ...(permissionSets.length && { permissionSets }), ...(permissionSetGroups.length && { permissionSetGroups }), ...(role && { role }) };
}

const draftsDir = (cacheDir: string) => join(cacheDir, 'drafts');

export function writeDraft(cacheDir: string, changes: Changes): string {
  const text = JSON.stringify(changes);
  const id = createHash('sha1').update(text).digest('hex').slice(0, 12);
  mkdirSync(draftsDir(cacheDir), { recursive: true });
  writeFileSync(join(draftsDir(cacheDir), `${id}.json`), text);
  return id;
}

export function readDraft(cacheDir: string, id: string): Changes | undefined {
  if (!/^[0-9a-f]{12}$/.test(id)) return undefined;
  try {
    return JSON.parse(readFileSync(join(draftsDir(cacheDir), `${id}.json`), 'utf8')) as Changes;
  } catch {
    return undefined;
  }
}

export function changed(mocks: { [name: string]: Mock }, changes: Changes): { [name: string]: Mock } {
  const out = { ...mocks };
  for (const [name, mock] of Object.entries(changes)) {
    for (const held of Object.keys(out)) if (held.toLowerCase() === name.toLowerCase()) delete out[held];
    if (mock) out[name] = mock;
  }
  return out;
}

export interface ScenarioSource {
  base: string;
  cacheDir: string;
}

export function scenarioOf({ base, cacheDir }: ScenarioSource, component: string, query: URLSearchParams): Scenario {
  const file = readStates(base, component);
  const states = Object.keys(file.states);
  const named = query.get('state') ?? undefined;
  const held: StateDef | undefined = named !== undefined && Object.hasOwn(file.states, named) ? file.states[named] : undefined;
  let problem: Scenario['problem'] = file.problem;
  if (!problem && named !== undefined && !held) problem = { message: `${component} has no preview state '${named}'; ${states.length ? `it has ${states.join(', ')}` : 'it has none'}` };
  const id = query.get('draft');
  const draft = id ? readDraft(cacheDir, id) : undefined;
  const draftGone = !!id && !draft;
  if (draftGone) problem = { message: 'the unsaved mocks of this URL are gone, so no call runs; press Revert to drop them and go on' };
  const chosen = userOf(query);
  const own = ['recordId', 'objectApiName', 'user', 'profile', 'callout'].some((k) => query.has(k)) || [...query.keys()].some((k) => k.startsWith('p.'));
  return {
    state: held && named,
    states,
    mocks: changed(held?.mocks ?? {}, draft ?? {}),
    props: held?.props ?? {},
    recordId: query.get('recordId') ?? held?.recordId,
    objectApiName: query.get('objectApiName') ?? (query.has('recordId') ? undefined : held?.objectApiName),
    user: chosen ?? (query.has('user') ? undefined : held?.user),
    calloutMock: query.has('callout') ? query.get('callout') || undefined : held?.calloutMock,
    unsaved: !!draft || draftGone || (!!held && own),
    problem,
    ...(draftGone && { draftGone }),
  };
}

export function mockFor(mocks: { [name: string]: Mock }, name: string): Mock | undefined {
  const wanted = name.toLowerCase();
  return Object.entries(mocks).find(([held]) => held.toLowerCase() === wanted)?.[1];
}
