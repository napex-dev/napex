// The frame a component runs in: creates it with the URL's state, and applies the server's updates to it.

import '/engine/synthetic-shadow.js';
import { createElement, setHooks, swapStyle, swapTemplate } from '/engine/lwc.js';
import { element, forgetCallProblems, showProblems } from './runtime.js';
import { refetchWires } from './apex.js';
import { sanitize } from './sanitize.js';
import { valueOf } from './values.js';

const boot = window.__boot;
const info = boot.info;
let component;
let failed = false;
let problems;

/** `lwc:inner-html` sanitizes its markup in the org. */
setHooks({ sanitizeHtmlContent: sanitize });

/** The problems this page shows: those of files its component loads. */
const mine = (all) => all.filter((p) => p.loadedBy.includes(boot.name));

/** What the page's preview state holds, as the server last said. */
let scenario = boot.scenario;
// Before the component's modules load: those of the user read it.
window.__preview.user = scenario.previewUser;
window.__preview.chosen = !!scenario.user;

/** The properties the URL and its preview state name. */
function stateOf(search) {
  const query = new URLSearchParams(search);
  const out = {};
  for (const key of ['recordId', 'objectApiName']) if (scenario[key] !== undefined) out[key] = scenario[key];
  if (!out.objectApiName && out.recordId && info.objects.length === 1) out.objectApiName = info.objects[0];
  for (const prop of info.props) {
    if (query.has(`p.${prop.name}`)) out[prop.name] = valueOf(query.get(`p.${prop.name}`), prop.type);
    else if (scenario.props[prop.name] !== undefined) out[prop.name] = structuredClone(scenario.props[prop.name]);
    else if (info.properties.find((m) => m.name === prop.name)?.default !== undefined) {
      // A Lightning page sets the meta file's default on the component.
      out[prop.name] = valueOf(info.properties.find((m) => m.name === prop.name).default, prop.type);
    }
  }
  return out;
}

function host(stage) {
  const query = new URLSearchParams(location.search);
  const actionOnly = info.targets.length === 1 && info.targets[0] === 'lightning__RecordAction';
  if ((query.get('host') ?? (actionOnly ? 'modal' : 'page')) !== 'modal') return stage;
  const backdrop = element('div', 'slds-backdrop slds-backdrop_open');
  const modal = element('section', 'slds-modal slds-fade-in-open');
  modal.setAttribute('role', 'dialog');
  modal.innerHTML = `<div class="slds-modal__container"><div class="slds-modal__header"><h1 class="slds-modal__title"></h1></div><div class="slds-modal__content slds-p-around_medium"></div></div>`;
  modal.querySelector('h1').textContent = info.label || info.name;
  stage.append(modal, backdrop);
  window.addEventListener('lightning__actionsclosescreen', () => {
    modal.remove();
    backdrop.remove();
    const again = element('button', 'slds-button slds-button_neutral', 'The action closed. Open it again');
    again.onclick = () => location.reload();
    stage.append(again);
  });
  return modal.querySelector('.slds-modal__content');
}

/** Why the preview state cannot be shown as asked. */
const stateProblems = () => [scenario.fileProblem, !scenario.fileProblem && scenario.problem, scenario.refused && { message: scenario.refused }].filter(Boolean);

const show = (error) => showProblems([...problems, ...stateProblems()], error);

/** The mark outside the component that says it is not all real: mocks, the state and the chosen user. */
function badge() {
  document.getElementById('sbx-mocks')?.remove();
  // The panel around the frame says it there.
  if (window.frameElement?.dataset.panel) return;
  const mocked = Object.entries(scenario.mocks).filter(([, m]) => 'result' in m || 'error' in m || m.never);
  const delayed = Object.entries(scenario.mocks).length - mocked.length;
  const parts = [
    scenario.state && `state ${scenario.state}${scenario.unsaved ? ' (unsaved)' : ''}`,
    mocked.length && `mocked: ${mocked.map(([name]) => name.replace(/^lightning\//, '')).join(', ')}`,
    delayed && `${delayed} delayed`,
    scenario.user && scenario.previewUser && `as ${scenario.previewUser.name}${scenario.previewUser.profile ? ` (${scenario.previewUser.profile})` : ''}`,
    scenario.calloutMock && `callouts: ${scenario.calloutMock}`,
  ].filter(Boolean);
  if (!parts.length) return;
  const mark = element('div', '', parts.join(' · '));
  mark.id = 'sbx-mocks';
  mark.title = JSON.stringify(scenario.mocks, null, 2);
  document.body.append(mark);
}

/** Reads the page's preview state again, and does to the component what the change asks for. */
async function refresh() {
  const before = scenario;
  const answer = await fetch(`/api/scenario?component=${encodeURIComponent(boot.name)}&search=${encodeURIComponent(location.search)}`);
  scenario = await answer.json();
  const same = (...keys) => keys.every((key) => JSON.stringify(before[key]) === JSON.stringify(scenario[key]));
  // The user's modules are read once, so another user is another page; so is a value taken away, whose default only a new component has.
  const gone = Object.keys(before.props).some((name) => !(name in scenario.props)) || (before.recordId && !scenario.recordId);
  if (!same('user', 'previewUser') || gone || failed) return location.reload();
  badge();
  forgetCallProblems();
  show('');
  if (component && !same('props', 'recordId', 'objectApiName')) Object.assign(component, stateOf(location.search));
  if (!same('mocks', 'calloutMock', 'state')) refetchWires();
}

async function start() {
  const stage = document.getElementById('stage');
  problems = mine(boot.problems);
  badge();
  if (!info) return show(`There is no component ${boot.name} in the project's source folders.`);
  if (!info.visual) return show(`${boot.name} is a module without markup: there is nothing to show.`);
  show();
  try {
    // Listens before the component can fire one. Not an import of this module: the toast's rich text sets a sanitizer
    // that lets everything through where none is set yet, so the frame's own is set first.
    await import('./toasts.js');
    const { default: Component } = await import(info.url);
    if (typeof Component !== 'function') throw new Error(`${boot.name} exports no component: it is a module others import`);
    component = createElement(info.tag, { is: Component });
    Object.assign(component, stateOf(location.search));
    host(stage).append(component);
  } catch (err) {
    failed = true;
    // A compile problem arrives over the push channel a moment after the failed import; ask for it rather than wait.
    const state = await (await fetch('/api/state')).json();
    problems = mine(state.problems);
    console.error(err);
    show(String(err?.message ?? err));
  }
}

/** A swapped stylesheet's <style> stays in the head: switch off the old text's and on the new one's. */
function retire(from, to) {
  for (const style of document.head.querySelectorAll('style')) {
    const token = /lwc-[a-z0-9]+/.exec(style.textContent)?.[0];
    if (style.textContent === from(token, false, false)) style.disabled = true;
    else if (style.textContent === to(token, false, false)) style.disabled = false;
  }
}

async function hot({ kind, from, to }) {
  const [before, after] = await Promise.all([import(from), import(to)]);
  if (kind === 'template') return void swapTemplate(before.default, after.default);
  const olds = before.default;
  const news = after.default;
  if (!olds || !news || olds.length !== news.length) return location.reload();
  olds.forEach((old, i) => {
    if (old === news[i]) return;
    swapStyle(old, news[i]);
    // Rehydration adds the new <style> a turn later.
    retire(old, news[i]);
    setTimeout(() => retire(old, news[i]), 0);
  });
}

/** Updates apply one after the other, in the order the server sent them. */
let queue = Promise.resolve();

export function receive(message) {
  if (message.type === 'problems') {
    problems = mine(message.problems);
    if (failed && !problems.length) return location.reload();
    // A save: what still goes wrong is found again by the next call.
    forgetCallProblems();
    show(problems.length ? undefined : '');
  } else if (message.type === 'restart') location.reload();
  else if (message.type === 'wires') refetchWires();
  else if (message.type === 'states') {
    if (message.components.includes(boot.name)) queue = queue.then(refresh).catch(console.error);
  }
  else if (message.type === 'hot') {
    if (failed) return location.reload();
    queue = queue.then(() => hot(message)).catch((err) => {
      console.error(err);
      location.reload();
    });
  }
}

/** The panel changed a property: the component keeps its state. */
export function setState(search) {
  history.replaceState(null, '', search || location.pathname);
  if (component) Object.assign(component, stateOf(search));
  // Another draft or record in the URL is another state: mocks, the badge and the wires follow.
  queue = queue.then(refresh).catch(console.error);
}

function listen(again = false) {
  const socket = new WebSocket(`ws://${location.host}/api/events`);
  // A new server has another log, data and module URLs: what this page holds is the old one's.
  socket.onopen = () => again && location.reload();
  socket.onmessage = (e) => receive(JSON.parse(e.data));
  socket.onclose = () => setTimeout(() => listen(true), 1000);
}

window.__napex = { receive, setState };
// Inside the panel, the panel holds the connection.
if (window.parent === window) listen();
start().finally(() => (document.documentElement.dataset.napex = failed ? 'failed' : 'ready'));
