// A component's preview states: named sets of mocks, props, record and user, in `napex-preview/<component>.json` of the project. Read, checked with line numbers, and written only when asked.

import { parseExpression } from '@babel/parser';
import { mkdirSync, readdirSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Json, UserChoice } from '@napex/project';

/** The folder of the state files, at the project's root: outside the package directories, so nothing deploys it. */
export const STATES_FOLDER = 'napex-preview';

/** What answers instead of the org. With `delay` alone the real Apex answers, that much later. */
export interface Mock {
  result?: Json;
  /** The message, or the whole error body. */
  error?: Json;
  never?: true;
  /** Milliseconds. */
  delay?: number;
}

export interface StateDef {
  /** By `Class.method`, or `lightning/module.export` for an adapter. */
  mocks?: { [name: string]: Mock };
  props?: { [name: string]: Json };
  recordId?: string;
  objectApiName?: string;
  user?: UserChoice;
  calloutMock?: string;
}

export interface StateProblem {
  file: string;
  line: number;
  message: string;
}

export interface States {
  file: string;
  states: { [name: string]: StateDef };
  /** Why the file cannot be used; it then has no states. */
  problem?: StateProblem;
  /** The line a state, or something in it, is written on. */
  line(...path: string[]): number;
}

export const statesFile = (base: string, component: string): string => join(base, STATES_FOLDER, `${component}.json`);

const STATE_KEYS = ['mocks', 'props', 'recordId', 'objectApiName', 'user', 'calloutMock'];
const MOCK_KEYS = ['result', 'error', 'never', 'delay'];
const USER_KEYS = ['username', 'profile', 'permissionSets', 'permissionSetGroups', 'role'];

const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const isText = (v: unknown) => typeof v === 'string' && !!v;
const isTexts = (v: unknown) => Array.isArray(v) && v.every(isText);

/** What is wrong with one mock, or undefined. `key` is the property the fault is at. */
export function mockProblem(mock: unknown): { key?: string; message: string } | undefined {
  if (!isObject(mock)) return { message: 'a mock is an object: {"result": ...}, {"error": ...}, {"never": true} or {"delay": ms}' };
  const unknown = Object.keys(mock).find((k) => !MOCK_KEYS.includes(k));
  if (unknown !== undefined) return { key: unknown, message: `unknown "${unknown}" in a mock; it takes ${MOCK_KEYS.join(', ')}` };
  const answers = ['result', 'error', 'never'].filter((k) => k in mock);
  if (answers.length > 1) return { key: answers[1], message: `a mock answers one way, not both ${answers.join(' and ')}` };
  if ('never' in mock && mock.never !== true) return { key: 'never', message: '"never" is true when it is there' };
  if ('error' in mock && !isText(mock.error) && !isObject(mock.error)) return { key: 'error', message: '"error" is the message, or the error body as an object' };
  if ('delay' in mock && !(typeof mock.delay === 'number' && mock.delay >= 0 && mock.delay <= 600_000)) return { key: 'delay', message: '"delay" is milliseconds, 0 to 600000' };
  if (!answers.length && !('delay' in mock)) return { message: 'a mock needs "result", "error", "never" or "delay"' };
  return undefined;
}

type Fault = { path: string[]; message: string };

function userFault(user: unknown): string | undefined {
  if (!isObject(user)) return '"user" is {"username": ...} or {"profile": ..., "permissionSets": [...], "permissionSetGroups": [...], "role": ...}';
  const unknown = Object.keys(user).find((k) => !USER_KEYS.includes(k));
  if (unknown !== undefined) return `unknown "${unknown}" in "user"; it takes ${USER_KEYS.join(', ')}`;
  if ('username' in user) return Object.keys(user).length === 1 && isText(user.username) ? undefined : 'a "user" named by "username" has nothing else';
  if (!isText(user.profile)) return 'a "user" has a "username" or a "profile"';
  for (const list of ['permissionSets', 'permissionSetGroups']) if (list in user && !isTexts(user[list])) return `"${list}" is a list of names`;
  if ('role' in user && !isText(user.role)) return '"role" is a name';
  return undefined;
}

function faultOf(file: unknown): Fault | undefined {
  if (!isObject(file)) return { path: [], message: 'the file is an object: {"states": {"<name>": {...}}}' };
  const extra = Object.keys(file).find((k) => k !== '$schema' && k !== 'states');
  if (extra !== undefined) return { path: [extra], message: `unknown "${extra}"; the states go under "states"` };
  if (!isObject(file.states)) return { path: ['states'], message: '"states" is an object with one entry for each state' };
  for (const [name, state] of Object.entries(file.states)) {
    const at = ['states', name];
    if (!isObject(state)) return { path: at, message: `the state ${name} is an object` };
    const unknown = Object.keys(state).find((k) => !STATE_KEYS.includes(k));
    if (unknown !== undefined) return { path: [...at, unknown], message: `unknown "${unknown}" in the state ${name}; it takes ${STATE_KEYS.join(', ')}` };
    for (const key of ['recordId', 'objectApiName', 'calloutMock']) if (key in state && !isText(state[key])) return { path: [...at, key], message: `"${key}" is a text` };
    for (const key of ['mocks', 'props']) if (key in state && !isObject(state[key])) return { path: [...at, key], message: `"${key}" is an object` };
    for (const [method, mock] of Object.entries((state.mocks ?? {}) as object)) {
      const wrong = mockProblem(mock);
      if (wrong) return { path: [...at, 'mocks', method, ...(wrong.key ? [wrong.key] : [])], message: `${method}: ${wrong.message}` };
    }
    const user = 'user' in state ? userFault(state.user) : undefined;
    if (user) return { path: [...at, 'user'], message: user };
  }
  return undefined;
}

/** Finds lines by the syntax tree, which JSON.parse does not give. */
function lineFinder(text: string): (...path: string[]) => number {
  return (...path) => {
    let node: any;
    try {
      node = parseExpression(text);
    } catch {
      return 1;
    }
    let line = node.loc.start.line;
    for (const key of path) {
      const found = node?.properties?.find((p: any) => (p.key.value ?? p.key.name) === key);
      if (!found) break;
      line = found.loc.start.line;
      node = found.value;
    }
    return line;
  };
}

/** JSON.parse says no position for every fault, so it is the first line the text is already wrong by. */
function syntaxLine(text: string): number {
  const lines = text.split('\n');
  for (let count = 1; count <= lines.length; count++) {
    const prefix = lines.slice(0, count).join('\n').trimEnd();
    try {
      JSON.parse(prefix);
    } catch (err) {
      const { message } = err as Error;
      const at = /at position (\d+)/.exec(message)?.[1];
      // An error at the end only says that the text is not done yet.
      if (/^Unexpected token/.test(message) || (at !== undefined && Number(at) < prefix.length)) return count;
    }
  }
  return lines.length;
}

/** The states of a component. A file that is not there has none; one that cannot be read or used says why. */
export function readStates(base: string, component: string): States {
  const file = statesFile(base, component);
  const none = (problem?: { line: number; message: string }): States => ({ file, states: {}, line: () => 1, ...(problem && { problem: { file, ...problem } }) });
  let text;
  try {
    text = readFileSync(file, 'utf8');
  } catch (err) {
    const { code, message } = err as NodeJS.ErrnoException;
    return code === 'ENOENT' ? none() : none({ line: 1, message });
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch (err) {
    const { message } = err as Error;
    return none({ line: syntaxLine(text), message: `not JSON: ${message.split('\n')[0]!.replace(/ in JSON at position.*$/, '')}` });
  }
  const line = lineFinder(text);
  const fault = faultOf(parsed);
  if (fault) return none({ line: line(...fault.path), message: fault.message });
  return { file, states: (parsed as { states: States['states'] }).states, line };
}

/**
 * Reports the components whose state file was made, saved or removed. The folder is looked at, not watched: it need
 * not exist yet, and an editor replaces files.
 */
export function watchStates(base: string, changed: (components: string[]) => void, every = 150): () => void {
  const folder = join(base, STATES_FOLDER);
  const look = (): Map<string, string> => {
    const found = new Map<string, string>();
    try {
      for (const name of readdirSync(folder)) {
        if (!name.endsWith('.json')) continue;
        const { mtimeMs, size } = statSync(join(folder, name));
        found.set(name.slice(0, -'.json'.length), `${mtimeMs} ${size}`);
      }
    } catch {
      // No folder, or a file removed while it was listed: the next look sees it.
    }
    return found;
  };
  let held = look();
  const timer = setInterval(() => {
    const now = look();
    const names = [...new Set([...held.keys(), ...now.keys()])].filter((name) => held.get(name) !== now.get(name));
    held = now;
    if (names.length) changed(names);
  }, every);
  timer.unref();
  return () => clearInterval(timer);
}

/** Writes one state into the component's file, the others as they are. A file that cannot be used is left alone. */
export function writeState(base: string, component: string, name: string, state: StateDef): string {
  const held = readStates(base, component);
  if (held.problem) throw new Error(`${held.problem.file}:${held.problem.line} ${held.problem.message}; mend it before saving`);
  let file: { states?: object } = {};
  try {
    file = JSON.parse(readFileSync(held.file, 'utf8'));
  } catch {
    // Not there yet.
  }
  mkdirSync(join(base, STATES_FOLDER), { recursive: true });
  const temporary = `${held.file}.tmp`;
  writeFileSync(temporary, `${JSON.stringify({ ...file, states: { ...file.states, [name]: state } }, null, 2)}\n`);
  renameSync(temporary, held.file);
  return held.file;
}
