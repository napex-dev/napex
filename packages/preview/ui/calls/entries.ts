// The log's entries as the Calls tab reads them: which are calls, which went wrong, and the line that says each.
import type { Call, Entry, Event } from '@/lib/types';

export const isCall = (e: Entry): e is Call => e.type === 'call' || e.type === 'job';

export const failed = (e: Entry): boolean =>
  isCall(e) ? ['error', 'gap', 'problem', 'stopped'].includes(e.outcome.kind) : e.type === 'compile' || e.type === 'gap' || (e.type === 'console' && e.level === 'error');

/** A call's method, and the class or adapter module it is of. */
export function named(call: Call): [name: string, owner: string] {
  if (call.type === 'job') return [call.name ?? '', 'job'];
  const written = (call.method ?? '').replace(/^lightning\//, '');
  const at = written.lastIndexOf('.');
  return [written.slice(at + 1), written.slice(0, Math.max(at, 0))];
}

const LINES: Record<Event['type'], (e: Event) => string> = {
  console: (e) => `${e.level}: ${e.message}`,
  toast: (e) => `toast: ${[e.title, e.message].filter(Boolean).join(': ')}`,
  gap: (e) => `gap: ${e.message}`,
  navigate: (e) => `nav: ${e.message}`,
  message: (e) => `msg: ${e.channel} ${JSON.stringify(e.payload)}`,
  compile: (e) => `${e.file?.split(/[\\/]/).pop()}${e.line ? `:${e.line}` : ''} ${e.message}`,
  reload: (e) => `hmr: ${e.message}`,
  load: (e) => `load: ${e.message}`,
  running: (e) => `running: ${e.message}`,
};

export const lineOf = (e: Event): string => LINES[e.type]?.(e) ?? `${e.type}: ${JSON.stringify(e)}`;

export const FILTERS = [
  { key: 'all', label: 'All', test: () => true },
  { key: 'errors', label: 'Errors', test: failed },
  { key: 'mocked', label: 'Mocked', test: (e: Entry) => isCall(e) && !!e.mocked },
] as const;
