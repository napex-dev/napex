// Order of execution, the phases that stop with a Gap for a row that source's automation would start for: assignment, auto-response and escalation rules, Process Builder processes and entitlement processes (cases order/053-055, workflow/016-018).

import { findField, stringIn, type EntryRule, type RuleCriteria } from '@napex/apex-model';
import { rowsNamed, type StoredFields } from '../../records/index.ts';
import { record, sobject } from '../order-of-execution/rows.ts';
import { liveRows, type Attempt, type AttemptRow, type Phase } from '../order-of-execution/types.ts';
import { stopAtFlow, stopIf } from '../order-of-execution/unbuilt-automation.ts';
import { meets } from './workflow/criteria.ts';

const savedRows = (at: Attempt): AttemptRow[] => liveRows(at).filter((r) => r.savedAs && r.kind !== 'delete');

const fieldsNow = (at: Attempt, row: AttemptRow): StoredFields => at.store.records.get(row.savedAs!)!.fields;

function entryMet(at: Attempt, row: AttemptRow, rule: EntryRule, criteria: RuleCriteria): boolean {
  if (criteria.formula === undefined && !criteria.items?.length) return true;
  const prior = row.kind === 'update' ? sobject(row.outgoing!).fields : undefined;
  return meets(at.host, at.describe, { ...criteria, name: rule.name }, { fields: fieldsNow(at, row), isNew: row.kind === 'insert', prior });
}

function stopAtEntries(at: Attempt, kind: 'assignmentRules' | 'autoResponseRules' | 'escalationRules', rows: readonly AttemptRow[]): void {
  if (!rows.length) return;
  for (const rule of at.describe[kind] ?? []) stopIf(at.host, kind, rule.name, at.describe.name, () => rows.some((row) => rule.entries.some((entry) => entryMet(at, row, rule, entry))));
}

function nameOf(at: Attempt, object: 'AssignmentRule' | 'SlaProcess', id: string): string {
  const row = rowsNamed(at.host.run, object).find((r) => r.id.slice(0, 15) === id.slice(0, 15));
  return stringIn(row?.fields.get('name')?.value) ?? id;
}

const askedOf = (at: Attempt, row: AttemptRow) => at.options?.asksRules ?? sobject(row.record).asksRules;

export const assignmentRules: Phase = (at) => {
  const asking: AttemptRow[] = [];
  for (const row of savedRows(at)) {
    const asked = askedOf(at, row)?.assignment;
    if (!asked) continue;
    if (asked === 'default') asking.push(row);
    else stopIf(at.host, 'assignmentRules', nameOf(at, 'AssignmentRule', asked.id), at.describe.name, () => true);
  }
  stopAtEntries(at, 'assignmentRules', asking);
};

export const autoResponseRules: Phase = (at) => stopAtEntries(at, 'autoResponseRules', savedRows(at).filter((row) => askedOf(at, row)?.autoResponse));

export const escalationRules: Phase = (at) => stopAtEntries(at, 'escalationRules', savedRows(at));

export const processes: Phase = (at) => {
  const { describe: object, host } = at;
  for (const { name, createOnly } of object.processes ?? []) {
    const rows = savedRows(at).filter((row) => !(createOnly && row.kind === 'update'));
    stopAtFlow(host, 'processes', name, object, rows.map((row) => ({ record: record(object, fieldsNow(at, row), true), ...(row.kind === 'update' && { prior: row.outgoing! }) })));
  }
};

export const entitlements: Phase = (at) => {
  if (!findField(at.describe, 'EntitlementId')) return;
  for (const row of savedRows(at)) {
    const entitlement = at.store.records.get(stringIn(fieldsNow(at, row).get('entitlementid')?.value) ?? '');
    const process = stringIn(entitlement?.fields.get('slaprocessid')?.value);
    if (!process) continue;
    stopIf(at.host, 'entitlementProcesses', nameOf(at, 'SlaProcess', process), at.describe.name, () => true);
  }
};
