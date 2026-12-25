// The trace of a save: one line a step, indented by how deep among saves it is (`--trace`, docs/explanation/design/saves.md).

import type { SaveHost } from '../save-host.ts';
import { addedError } from './fire.ts';
import type { Attempt, AttemptRow, RowError } from './types.ts';

const why = (e: RowError): string => `${e.code}: ${e.message}${e.fields.length ? ` [${e.fields.join(', ')}]` : ''}`;

export function traceSave(host: SaveHost, object: string, kind: string, step: string): void {
  host.trace?.(`${'  '.repeat(Math.max(host.run.saves.depth - 1, 0))}${object} ${kind} ${step}`);
}

export function traceRefused(host: SaveHost, object: string, kind: string, step: string, index: number, errors: readonly RowError[]): void {
  traceSave(host, object, kind, `${step}: row ${index} refused: ${errors.map(why).join('; ')}`);
}

const added = (row: AttemptRow): RowError | null => addedError(row.incoming ?? row.outgoing);

export function tracedPhase(at: Attempt, name: string, run: () => void): void {
  const { host, describe } = at;
  const kind = at.rows[0]!.kind;
  const rows = at.rows.filter((r) => !at.errors.has(r.index)).map((r) => r.index);
  if (!rows.length) return run();
  const before = new Set(at.errors.keys());
  const marked = new Set(at.rows.filter(added).map((r) => r.index));
  traceSave(host, describe.name, kind, `${name}: ${rows.length === 1 ? 'row' : 'rows'} ${rows.join(', ')}`);
  run();
  for (const r of at.rows) {
    if (before.has(r.index) || marked.has(r.index)) continue;
    const late = added(r);
    const errors = at.errors.get(r.index) ?? (late && [late]);
    if (errors) traceRefused(host, describe.name, kind, name, r.index, errors);
  }
}
