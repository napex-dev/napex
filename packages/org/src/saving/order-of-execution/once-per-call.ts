// Order of execution, what happens once per call: the DML statement and its rows counted, the callout mark, the null and duplicate checks, the mixed DML check, and the trigger depth across nested saves.

import type { SaveHost } from '../save-host.ts';
import { ApexException } from '@napex/apex-model';
import { markDml, countDml, countPublishImmediate, runningJob } from '../../records/index.ts';
import { mixedDmlError } from '../checks/mixed-dml.ts';
import { refusedObject } from '../checks/refused-objects.ts';
import { dmlException } from './exception.ts';
import { idOf, sobject } from './rows.ts';
import type { RowResult, SaveRequest } from './types.ts';

export function checkCall(host: SaveHost, request: SaveRequest): RowResult[] | null {
  const { verb, rows, allOrNone, uncounted } = request;
  if (!uncounted) countCall(host, rows);
  if (rows.length && !publishedAtOnce(rows)) markDml(host.run);
  const refused = refusedObject(request, host.loc);
  if (refused) return refused;
  if ((verb === 'insert' || verb === 'upsert') && rows.some((r, i) => rows.indexOf(r) !== i)) {
    throw new ApexException('System.ListException', 'Before Insert or Upsert list must not have two identically equal elements');
  }
  if (verb === 'delete') {
    rows.forEach((r, i) => {
      if (idOf(r) === null) throw new ApexException('System.ListException', `Invalid id at index ${i}: null`);
    });
  }
  const mixed = mixedDmlError({ runAs: host.run.user.runAs, job: runningJob(host.run), firstDml: host.run.saves.firstDml }, rows);
  if (!mixed) return null;
  if (!allOrNone) return rows.map(() => ({ id: null, errors: [mixed] }));
  throw dmlException(host.loc, verb, rows.map((r, index) => ({ ...mixed, index, id: idOf(r) })), rows);
}

const publishedAtOnce = (rows: SaveRequest['rows']): boolean => rows.length > 0 && rows.every((r) => !!sobject(r).describe.publishImmediately);

function countCall(host: SaveHost, rows: SaveRequest['rows']): void {
  if (publishedAtOnce(rows)) countPublishImmediate(host.run, rows.length, host.loc);
  else countDml(host.run, rows.length, host.loc);
}

export function nested<T>(host: SaveHost, run: () => T): T {
  const { saves } = host.run;
  saves.depth++;
  try {
    return run();
  } finally {
    saves.depth--;
  }
}
