// What a query needs of whoever asks it: who the access view answers for, and what formulas ask the program.

import type { ApexObject, Query, SObjectDescribe, SourceLoc } from '@napex/apex-model';
import { accessView, type AccessView, type Caller } from '../access/index.ts';
import { formulaHost, type FormulaHost } from '../formulas/index.ts';
import type { OrgRun } from '../records/index.ts';

export type Querier = Caller & FormulaHost['program'];

export interface Asking {
  readonly run: OrgRun;
  readonly formulas: FormulaHost;
  readonly access: AccessView;
  readonly loc: SourceLoc;
  sobject(name: string): SObjectDescribe | undefined;
}

export const asking = (run: OrgRun, querier: Querier): Asking => ({
  run,
  formulas: formulaHost(run, querier),
  access: accessView(run, querier),
  loc: querier.loc,
  sobject: (name) => run.host.sobject(name),
});

export interface Answer {
  type: string;
  rows: ApexObject[];
  count?: number;
  queryRows: number;
}

export type Order = Query['orderBy'][number];
