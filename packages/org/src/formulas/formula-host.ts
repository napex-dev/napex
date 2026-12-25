// What a formula is evaluated in: the org run, where the program stands, and what only the program knows.

import type { SourceLoc } from '@napex/apex-model';
import type { OrgRun } from '../records/index.ts';

export interface ProgramNames {
  customLabel(name: string): string | undefined;
  orgDomain(): string | undefined;
}

export interface FormulaHost {
  readonly run: OrgRun;
  readonly loc: SourceLoc;
  readonly program: ProgramNames;
}

export const formulaHost = (run: OrgRun, program: ProgramNames & { readonly loc: SourceLoc }): FormulaHost => ({ run, loc: program.loc, program });
