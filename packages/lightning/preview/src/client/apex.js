// `@salesforce/apex` in the browser: imperative calls, the wire adapter with its client cache, refreshApex, and the mocked answers of Apex and adapters.

import { unwrap } from '/engine/lwc.js';
import { gap, post, showCallProblem, showGap } from './runtime.js';
import { withGaps } from './unrecorded.js';
import { configOf } from './wire-config.js';

const connected = new Set();
const cache = new Map();
const asking = new Map();
const provided = new WeakMap();

const errorBody = (message) => ({ status: 500, statusText: 'Server Error', ok: false, headers: {}, body: { message } });
const never = () => new Promise(() => {});
const later = (ms) => new Promise((done) => setTimeout(done, ms));

async function call(request, waiting) {
  const response = await post('/api/call', { ...request, args: request.args ?? {}, page: { component: window.__boot.name, search: location.search } });
  const report = await response.json();
  const outcome = report.outcome ?? { kind: 'problem', message: report.error ?? 'the preview did not answer' };
  if (outcome.kind === 'unmocked') return { unmocked: true };
  if (report.delay || outcome.kind === 'never') waiting?.();
  if (outcome.kind === 'never') return never();
  if (report.delay) await later(report.delay);
  if (outcome.kind === 'result') return { value: withGaps(outcome.value) };
  if (outcome.kind === 'error') return { error: handed(outcome.error, request) };
  if (outcome.kind === 'gap') showGap(outcome.message);
  else if (outcome.kind === 'problem') showCallProblem(outcome);
  return { error: errorBody(outcome.kind === 'gap' ? `Napex gap: ${outcome.message}` : outcome.message) };
}

function handed(error, { adapter }) {
  const [first] = Array.isArray(error.body) ? error.body : [error.body];
  const body = adapter ? { ...first, id: crypto.randomUUID(), statusCode: error.status } : error.body;
  return { ...error, body, errorType: 'fetchResponse' };
}

function freeze(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.values(value).forEach(freeze);
    Object.freeze(value);
  }
  return value;
}

const keyOf = (name, config) => `${name}${JSON.stringify(config, (_, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort()) : v))}`;

const unsupported = (name) => `${name} is not supported in preview`;

function ask(key, request, waiting) {
  let answer = asking.get(key);
  if (!answer) {
    answer = call(request, waiting).then((given) => {
      if (given.unmocked) gap(unsupported(request.adapter));
      const error = given.unmocked ? errorBody(`Napex gap: ${unsupported(request.adapter)}`) : given.error;
      const result = error ? { error: freeze(error) } : { data: freeze(given.value) };
      if (asking.get(key) === answer) {
        asking.delete(key);
        if (!error) cache.set(key, result);
      }
      return result;
    });
    asking.set(key, answer);
  }
  return answer;
}

function forget(key) {
  cache.delete(key);
  asking.delete(key);
}

class Wire {
  constructor(name, target, emit) {
    this.name = name;
    this.target = target;
    this.callback = emit;
    this.turn = 0;
  }

  connect() {
    connected.add(this);
    if (this.last === undefined) this.emit({});
    this.run();
  }

  disconnect() {
    connected.delete(this);
    this.key = undefined;
  }

  update(config) {
    this.config = { ...config };
    this.run();
  }

  async run(again = false) {
    await null;
    const config = connected.has(this) && this.config && configOf(this.name, this.config);
    if (!config) return;
    const key = keyOf(this.name, config);
    if (!again && key === this.key) return;
    this.key = key;
    const turn = ++this.turn;
    const waiting = () => turn === this.turn && this.emit({});
    const result = cache.get(key) ?? (await ask(key, { ...this.target, args: config, wire: true }, waiting));
    if (turn === this.turn && this.key === key) this.emit(result, key);
  }

  emit({ data, error }, key = '') {
    const text = `${key} ${data === undefined ? '' : JSON.stringify(data)} ${JSON.stringify(error) ?? ''}`;
    if (text === this.last) return;
    this.last = text;
    const value = { data, error };
    provided.set(value, this);
    this.callback(value);
  }
}

export function apexMethod(className, method) {
  const name = `${className}.${method}`;
  return function apex(argument) {
    if (new.target) return new Wire(name, { className, method }, argument);
    return call({ className, method, args: argument, wire: false }).then((answer) => (answer.error ? Promise.reject(answer.error) : answer.value));
  };
}

export function mockable(name) {
  return function adapter(argument) {
    if (new.target) return new Wire(name, { adapter: name }, argument);
    return call({ adapter: name, args: argument, wire: false }).then((answer) => {
      if (!answer.unmocked) return answer.error ? Promise.reject(answer.error) : answer.value;
      gap(unsupported(name));
      return Promise.reject(errorBody(`Napex gap: ${unsupported(name)}`));
    });
  };
}

export function refreshApex(value) {
  const wire = provided.get(unwrap(value));
  if (!wire?.key) return Promise.resolve();
  const { key } = wire;
  forget(key);
  return Promise.all([...connected].filter((other) => other.key === key).map((other) => other.run(true))).then(() => {});
}

const names = (value, ids) =>
  typeof value === 'string' ? ids.has(value.slice(0, 15)) : !!value && typeof value === 'object' && Object.values(value).some((part) => names(part, ids));

export function refreshRecords(recordIds) {
  const ids = new Set(recordIds.flatMap((id) => (typeof id === 'string' ? id.slice(0, 15) : [])));
  const ofUi = (key) => key.startsWith('lightning/ui');
  const stale = new Set();
  for (const [key, held] of cache) if (ofUi(key) && names(held.data, ids)) stale.add(key);
  for (const wire of connected) if (ofUi(wire.name) && wire.key && names(wire.config, ids)) stale.add(wire.key);
  for (const key of asking.keys()) if (ofUi(key)) stale.add(key);
  stale.forEach(forget);
  return Promise.all([...connected].filter((wire) => stale.has(wire.key)).map((wire) => wire.run(true))).then(() => {});
}

export function getSObjectValue(record, field) {
  const path = typeof field === 'string' ? field.split('.').slice(1) : String(field.fieldApiName).split('.');
  return path.reduce((value, name) => value?.[name], record);
}

export function refetchWires() {
  cache.clear();
  asking.clear();
  for (const wire of connected) wire.run(true);
}
