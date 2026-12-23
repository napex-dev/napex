// The preview's log entries as terminal lines.

import pc from 'picocolors';
import type { Logged } from '@napex/preview';

const short = (value: unknown, length = 160) => {
  const text = typeof value === 'string' ? value : (JSON.stringify(value) ?? '');
  return text.length > length ? `${text.slice(0, length)}…` : text;
};

const indented = (text: string) => text.split('\n').map((line) => `        ${line}`);

/** What is wrong with the code right now, each with the lines it points at. */
export function problemLines(problems: readonly { file: string; line?: number; message: string; code?: string }[]): string[] {
  return problems.flatMap((p) => [pc.red(`problem ${p.file}${p.line ? `:${p.line}` : ''} ${p.message}`), ...(p.code ? indented(p.code) : [])]);
}

export function previewLines(entry: Logged): string[] {
  const line = (tag: string, text: string) => `${pc.dim(new Date(entry.at).toLocaleTimeString('en-GB'))} ${tag.padEnd(5)} ${text}`;
  switch (entry.type) {
    case 'call':
    case 'job': {
      const { outcome } = entry;
      const what = entry.type === 'job' ? entry.name : `${entry.method}(${Object.keys(entry.args).length ? short(entry.args, 80) : ''})${entry.wire ? pc.dim(' wire') : ''}`;
      const took = 'mocked' in entry && entry.mocked ? pc.yellow('mock') : pc.dim(`${Math.round(entry.ms)} ms`);
      const delay = 'delay' in entry && entry.delay ? pc.dim(` +${entry.delay} ms delay`) : '';
      const came =
        outcome.kind === 'never'
          ? pc.yellow('→ never answers')
          : outcome.kind === 'unmocked'
            ? pc.yellow('→ no mock')
            : outcome.kind === 'result'
          ? pc.dim(`→ ${short(outcome.value)}`)
          : outcome.kind === 'error'
            ? pc.red(`→ error ${short(outcome.error.body)}`)
            : outcome.kind === 'gap'
              ? pc.yellow(`→ Gap: ${outcome.message}`)
              : outcome.kind === 'stopped'
                ? pc.yellow(`→ ${outcome.message}`)
                : pc.red(`→ ${outcome.message}${outcome.file ? ` (${outcome.file}:${outcome.line ?? 1})` : ''}`);
      return [
        line(entry.type, `${what} ${took}${delay} ${came}`),
        ...entry.debug.flatMap((d) => indented(pc.cyan(`${d.line}: ${d.message}`))),
        ...entry.warnings.flatMap((w) => indented(pc.yellow(w))),
      ];
    }
    case 'console':
      return [line(entry.level, entry.level === 'error' ? pc.red(entry.message) : pc.yellow(entry.message))];
    case 'toast':
      return [line('toast', `${entry.variant}: ${[entry.title, entry.message].filter(Boolean).join(': ')}`)];
    case 'gap':
      return [line('gap', pc.yellow(entry.message))];
    case 'navigate':
      return [line('nav', entry.message)];
    case 'message':
      return [line('msg', `${entry.channel} ${short(entry.payload)}`)];
    case 'compile':
      return [line('error', pc.red(`${entry.file}${entry.line ? `:${entry.line}` : ''}${entry.column ? `:${entry.column}` : ''} ${entry.message}`)), ...(entry.code ? indented(entry.code) : [])];
    case 'reload':
      return [line('hmr', pc.dim(entry.message))];
    case 'load':
      return [line('load', pc.dim(entry.message))];
    case 'running':
      return [line('wait', pc.yellow(entry.message))];
  }
}
