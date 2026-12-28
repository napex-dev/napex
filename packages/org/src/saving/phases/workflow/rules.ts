// Workflow rules, running them over saved rows: which rules fire for a row, the field updates they make, and the re-evaluation that a changed field asks for (cases workflow/001-008).

import { severalAdded } from '../../order-of-execution/fire.ts';
import { sameSaved } from '../../order-of-execution/field-history.ts';
import type { SaveHost } from '../../save-host.ts';
import { NotImplementedError, findField, string, type SObjectDescribe, type Value, type WorkflowFieldUpdate, type WorkflowRule, type WorkflowTask } from '@napex/apex-model';
import { record, sobject } from '../../order-of-execution/rows.ts';
import type { StoredFields } from '../../../records/index.ts';
import { liveRows, type Attempt, type AttemptRow } from '../../order-of-execution/types.ts';
import { meets } from './criteria.ts';
import { fieldOf, updateValue } from './field-updates.ts';
import { makeTasks } from './tasks.ts';

const MAX_EVALUATIONS = 5;

interface State {
  row: AttemptRow;
  isNew: boolean;
  prior?: StoredFields;
}

interface Change {
  state: State;
  before: StoredFields;
  values: Map<string, { name: string; value: Value }>;
  reevaluate: boolean;
  tasks: WorkflowTask[];
}

const gap = (host: SaveHost, what: string): never => {
  throw new NotImplementedError(`workflow rules: ${what}`, host.loc);
};

const copy = (fields: StoredFields): StoredFields => new Map([...fields].map(([k, slot]) => [k, { ...slot }]));

function fires(host: SaveHost, d: SObjectDescribe, rule: WorkflowRule, current: StoredFields, state: State): boolean {
  if (!state.isNew && rule.trigger === 'onCreateOnly') return false;
  if (!['onCreateOnly', 'onCreateOrTriggeringUpdate', 'onAllChanges'].includes(rule.trigger)) return gap(host, `${rule.name}, evaluated ${rule.trigger}`);
  if (!meets(host, d, rule, { fields: current, isNew: state.isNew, prior: state.prior })) return false;
  if (state.isNew || rule.trigger === 'onAllChanges') return true;
  return !meets(host, d, rule, { fields: state.prior!, isNew: false, prior: state.prior });
}

function actionsOf(host: SaveHost, d: SObjectDescribe, rule: WorkflowRule): { updates: WorkflowFieldUpdate[]; tasks: WorkflowTask[] } {
  if (rule.timed) gap(host, `${rule.name}, which has time-dependent actions`);
  const out = { updates: [] as WorkflowFieldUpdate[], tasks: [] as WorkflowTask[] };
  for (const a of rule.actions ?? []) {
    const missing = () => gap(host, `${rule.name}, whose ${a.type} ${a.name} the source does not hold`);
    if (a.type === 'FieldUpdate') out.updates.push(d.workflowFieldUpdates?.find((u) => u.name === a.name) ?? missing());
    else if (a.type === 'Task') out.tasks.push(d.workflowTasks?.find((t) => t.name === a.name) ?? missing());
    else if (a.type === 'Alert') checkAlert(host, d, rule, a.name);
    else gap(host, `${rule.name}, an action of the kind ${a.type}`);
  }
  return out;
}

function checkAlert(host: SaveHost, d: SObjectDescribe, rule: WorkflowRule, name: string): void {
  const alert = d.emailAlerts?.find((a) => a.name.toLowerCase() === name.toLowerCase());
  if (!alert) gap(host, `${rule.name}, whose email alert ${name} the source does not hold`);
  else if (!alert.templateInSource) gap(host, `${rule.name}, whose email alert ${name} has a template the source does not hold`);
}

function changeFor(at: Attempt, state: State): Change | undefined {
  const { host, describe: d } = at;
  const current = at.store.records.get(state.row.savedAs!)!.fields;
  const intended = new Map<string, { name: string; value: Value; reevaluate: boolean }>();
  const tasks: WorkflowTask[] = [];
  for (const rule of d.workflowRules ?? []) {
    if (!fires(host, d, rule, current, state)) continue;
    const actions = actionsOf(host, d, rule);
    tasks.push(...actions.tasks);
    for (const update of actions.updates) {
      const field = fieldOf(host, d, update);
      const value = updateValue(host, d, update, current, state.isNew);
      const held = intended.get(field.name.toLowerCase());
      if (held && !sameSaved(host, held.value, value)) gap(host, `two rules that set ${d.name}.${field.name} to different values`);
      intended.set(field.name.toLowerCase(), { name: field.name, value, reevaluate: !!update.reevaluate || !!held?.reevaluate });
    }
  }
  const changed = [...intended].filter(([k, u]) => !sameSaved(host, current.get(k)?.value ?? null, u.value));
  if (!changed.length && !tasks.length) return undefined;
  if (changed.length && tasks.length) gap(host, `a record that gets both a field update and a task from its rules`);
  return { state, before: copy(current), values: new Map(changed.map(([k, u]) => [k, { name: u.name, value: u.value }])), reevaluate: changed.some(([, u]) => u.reevaluate), tasks };
}

function save(at: Attempt, changes: Change[], priors: Map<string, StoredFields>): void {
  const d = at.describe;
  const id = findField(d, 'Id')!;
  const records = changes.map((c) => record(d, new Map([['id', { name: id.name, value: string(c.state.row.savedAs!) }], ...c.values])));
  const results = at.saveRefire(records, priors);
  if (results.some((r) => severalAdded(r.errors))) gap(at.host, 'a workflow field update whose triggers add several errors to a record');
  for (const [i, c] of changes.entries()) if (results[i]!.errors.length) at.errors.set(c.state.row.index, results[i]!.errors);
}

function refuseUndelete(at: Attempt, rows: AttemptRow[]): void {
  const { host, describe: d } = at;
  for (const row of rows) {
    const fields = at.store.records.get(row.savedAs!)!.fields;
    const rule = (d.workflowRules ?? []).find((r) => meets(host, d, r, { fields, isNew: false, prior: fields }));
    if (rule) gap(host, `${rule.name}, which an undeleted ${d.name} meets`);
  }
}

export function workflowRules(at: Attempt): void {
  if (!at.describe.workflowRules?.length) return;
  const rows = liveRows(at).filter((r) => r.savedAs && r.kind !== 'delete');
  if (!rows.length) return;
  const undeleted = rows.filter((r) => r.kind === 'undelete');
  if (undeleted.length) return refuseUndelete(at, undeleted);
  const fieldsBefore = (r: AttemptRow) => (r.kind === 'insert' ? at.store.records.get(r.savedAs!)!.fields : sobject(r.outgoing!).fields);
  const priors = new Map(rows.map((r) => [r.savedAs!, copy(fieldsBefore(r))]));
  let states: State[] = rows.map((row) => ({ row, isNew: row.kind === 'insert', prior: row.kind === 'update' ? copy(sobject(row.outgoing!).fields) : undefined }));
  for (let evaluation = 1; states.length; evaluation++) {
    if (evaluation > MAX_EVALUATIONS) gap(at.host, `more than ${MAX_EVALUATIONS} evaluations of the rules for one save`);
    const changes = states.flatMap((s) => changeFor(at, s) ?? []);
    if (!changes.length) return;
    const updated = changes.filter((c) => c.values.size);
    if (updated.length) save(at, updated, priors);
    const requests = changes.filter((c) => c.tasks.length).map((c) => ({ index: c.state.row.index, savedAs: c.state.row.savedAs!, tasks: c.tasks }));
    if (requests.length && !changes.some((c) => at.errors.has(c.state.row.index))) makeTasks(at, requests);
    if (changes.some((c) => at.errors.has(c.state.row.index))) return;
    states = changes.filter((c) => c.reevaluate).map((c) => ({ row: c.state.row, isNew: false, prior: c.before }));
  }
}
