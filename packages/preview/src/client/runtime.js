// What the component's page shows and reports outside the component: the log, gap notices and the error overlay.

const boot = window.__boot;

/** The device the URL says, else what its width says, else what this screen is: a narrow component area on a desktop stays Large. */
function formFactor() {
  const query = new URLSearchParams(location.search);
  const device = { phone: 'Small', tablet: 'Medium', desktop: 'Large' }[query.get('device')];
  if (device) return device;
  const width = Number(query.get('width'));
  if (!width) return window.screen.width <= 480 ? 'Small' : 'Large';
  return width <= 480 ? 'Small' : width === 768 || width === 1024 ? 'Medium' : 'Large';
}

export const preview = (window.__preview = { formFactor: formFactor() });

export function post(path, body) {
  return fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
}

export function log(entry) {
  post('/api/log', entry).catch(() => {});
}

export function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function tray(id) {
  let node = document.getElementById(id);
  if (!node) document.body.append((node = Object.assign(element('div'), { id })));
  return node;
}

const gaps = new Set();

/** A Gap stays on the page until the component starts again, whatever the component does with the error. */
export function showGap(message) {
  if (gaps.has(message)) return;
  gaps.add(message);
  const note = element('div', 'sbx-gap');
  note.append(element('strong', '', 'Gap'), element('span', '', message));
  tray('sbx-gaps').append(note);
}

export function gap(message) {
  if (!gaps.has(message)) log({ type: 'gap', message });
  showGap(message);
}

export function notice(message) {
  const note = element('div', 'sbx-notice', message);
  tray('sbx-gaps').append(note);
  setTimeout(() => note.remove(), 5000);
}

let failure;
let broken = [];
/** What calls of this page ran into in the project's Apex, until the next save. */
const called = new Map();

export function showCallProblem({ file = '', line, message, code }) {
  called.set(`${file}:${line}:${message}`, { file, line, message, code });
  showProblems(broken);
}

export function forgetCallProblems() {
  called.clear();
}

/** The overlay over the component: compile problems of the project, or why the component could not start. */
export function showProblems(problems, error) {
  if (error !== undefined) failure = error;
  broken = problems;
  const all = [...problems, ...called.values()];
  document.getElementById('sbx-overlay')?.remove();
  if (!all.length && !failure) return;
  const overlay = Object.assign(element('div'), { id: 'sbx-overlay' });
  overlay.setAttribute('role', 'alert');
  for (const p of all) {
    const block = element('section');
    const where = p.file ? `${p.file.split(/[\\/]/).slice(-3).join('/')}${p.line ? `:${p.line}` : ''}${p.column ? `:${p.column}` : ''}` : 'Apex';
    block.append(element('h2', '', where), element('p', '', p.message));
    if (p.code) block.append(element('pre', '', p.code));
    overlay.append(block);
  }
  if (!all.length) {
    const block = element('section');
    block.append(element('h2', '', boot.name), element('p', '', failure));
    overlay.append(block);
  }
  const hide = element('button', 'sbx-overlay-close', 'Dismiss');
  hide.onclick = () => overlay.remove();
  overlay.append(hide);
  document.body.append(overlay);
}

const textOf = (value) => {
  if (value instanceof Error) return value.stack?.includes(value.message) ? value.stack : `${value.message}\n${value.stack ?? ''}`;
  if (typeof value === 'string') return value;
  if (value?.body?.message) return value.body.message;
  try {
    return JSON.stringify(value) ?? String(value);
  } catch {
    return String(value);
  }
};

for (const level of ['error', 'warn']) {
  const native = console[level].bind(console);
  console[level] = (...args) => {
    native(...args);
    const message = args.map(textOf).join(' ').replace(/^Error: (?=\[LWC )/, '').slice(0, 4000);
    // The engine's development warnings about the base components' own markup, which the org's production build never says.
    if (/sfdc\.co\/synthetic-aria|Unknown public property .* of element <lightning-/.test(message)) return;
    log({ type: 'console', level, message });
  };
}

function uncaught(reason) {
  const message = textOf(reason).slice(0, 4000);
  log({ type: 'console', level: 'error', message: `Uncaught: ${message}` });
  const note = element('div', 'sbx-gap sbx-error');
  note.append(element('strong', '', 'Error'), element('span', '', message.split('\n')[0]));
  note.onclick = () => note.remove();
  tray('sbx-gaps').append(note);
}

window.addEventListener('error', (e) => {
  // The browser's own note that a resize observer skipped a frame is no error of the component.
  if (!String(e.message).startsWith('ResizeObserver')) uncaught(e.error ?? e.message);
});
window.addEventListener('unhandledrejection', (e) => uncaught(e.reason));
