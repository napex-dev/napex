// Savepoints: setting, releasing and rolling back to one, what each counts as, and what a callout may then not do.

import { ApexException, type SourceLoc } from '@napex/apex-model';
import { markSavepoint } from './callouts.ts';
import { countDml } from './limits.ts';
import type { OrgRun } from './run-state.ts';
import { undoPoint, type UndoPoint } from './org-run.ts';

export function setSavepoint(run: OrgRun, loc: SourceLoc): UndoPoint {
  countDml(run, 0, loc, true);
  markSavepoint(run);
  const point = undoPoint(run);
  run.savepoints.push(point);
  return point;
}

function positionOf(run: OrgRun, point: UndoPoint, loc: SourceLoc): number {
  const at = run.savepoints.indexOf(point);
  if (at < 0) throw new ApexException('System.TypeException', 'Savepoint does not exist in this context');
  countDml(run, 0, loc, true);
  return at;
}

export function releaseSavepoint(run: OrgRun, point: UndoPoint, loc: SourceLoc): void {
  run.savepoints.length = positionOf(run, point, loc);
}

export function rollback(run: OrgRun, point: UndoPoint, loc: SourceLoc): void {
  const at = positionOf(run, point, loc);
  point.rollBack();
  run.savepoints.length = at + 1;
}
