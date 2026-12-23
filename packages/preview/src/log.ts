// The preview's log: what it holds, and the terminal and the open pages that are told of each entry as it happens.

import type { CallReport, Json } from '@napex/project';
import type { Answer } from './answers.ts';

export type LogEntry =
  | ({ type: 'call'; method: string; args: { [name: string]: Json }; wire: boolean } & Answer)
  | ({ type: 'job'; name: string } & CallReport)
  | { type: 'console'; level: 'error' | 'warn' | 'log'; message: string }
  | { type: 'toast'; variant: string; title: string; message: string }
  | { type: 'gap'; message: string }
  | { type: 'navigate'; message: string; pageReference?: Json }
  | { type: 'message'; channel: string; payload: Json }
  | { type: 'compile'; file: string; line?: number; column?: number; message: string; code?: string }
  | { type: 'reload'; message: string }
  /** A component's page was loaded. */
  | { type: 'load'; message: string }
  /** Apex that is taking long; `run` is what stops it. */
  | { type: 'running'; run: number; message: string };

export type Logged = LogEntry & { id: number; at: number };

const KEPT = 500;

export interface PreviewLog {
  add(entry: LogEntry): Logged;
  readonly entries: readonly Logged[];
}

export function previewLog(tell: (entry: Logged) => void): PreviewLog {
  const entries: Logged[] = [];
  let next = 1;
  return {
    entries,
    add(entry) {
      const logged: Logged = { ...entry, id: next++, at: Date.now() };
      entries.push(logged);
      if (entries.length > KEPT) entries.shift();
      tell(logged);
      return logged;
    },
  };
}
