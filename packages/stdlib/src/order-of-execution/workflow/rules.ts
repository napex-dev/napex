// Workflow rules, running them over saved rows: which rules fire for a row, the field updates they make, and the re-evaluation that a changed field asks for (cases workflow/001-008).

import { NotImplementedError, findField, string, type NativeContext, type SObjectDescribe, type Value, type WorkflowFieldUpdate, type WorkflowRule, type WorkflowTask } from '@napex/plugin-api';
import { record, sobject } from '../rows.ts';
import type { StoredFields } from '../stored-row.ts';
import { liveRows, type Attempt, type AttemptRow } from '../types.ts';
import { meets } from './criteria.ts';
import { fieldOf, updateValue } from './field-updates.ts';
import { makeTasks } from './tasks.ts';

/** The most times the rules are evaluated for one save: the first, and the re-evaluations that changed fields ask for. */
const MAX_EVALUATIONS = 5;

/** A row the rules are evaluated for: its save (a new record, or an edit) and the fields it had before, for the rules that fire on a change. */
interface State {
  row: AttemptRow;
  isNew: boolean;
  prior?: StoredFields;
}

/** What one evaluation changes in a row: the fields, and whether a changed field asks for the rules to be evaluated again. */
interface Change {
  state: State;
  before: StoredFields;
  values: Map<string, { name: string; value: Value }>;
  reevaluate: boolean;
  /** The tasks the rules that fired make for the row. */
  tasks: WorkflowTask[];
}

const unrecorded = (ctx: NativeContext, what: string): never => {
  throw new NotImplementedError(`workflow rules: ${what}`, ctx.loc);
};

const copy = (fields: StoredFields): StoredFields => new Map([...fields].map(([k, slot]) => [k, { ...slot }]));

/** Whether two values are the same text (exactly, whatever case) or the same value. */
const same = (ctx: NativeContext, a: Value, b: Value): boolean => {
  if (a === null || b === null) return a === b;
  return a.t === 'String' && b.t === 'String' ? a.v === b.v : ctx.equals(a, b);
};

/** Whether a rule fires for a row now: its criteria hold, and it is evaluated for this save (cases workflow/001, 002). */
function fires(ctx: NativeContext, d: SObjectDescribe, rule: WorkflowRule, current: StoredFields, state: State): boolean {
  if (!state.isNew && rule.trigger === 'onCreateOnly') return false;
  if (!['onCreateOnly', 'onCreateOrTriggeringUpdate', 'onAllChanges'].includes(rule.trigger)) return unrecorded(ctx, `${rule.name}, evaluated ${rule.trigger}`);
  if (!meets(ctx, d, rule, { fields: current, isNew: state.isNew, prior: state.prior })) return false;
  if (state.isNew || rule.trigger === 'onAllChanges') return true;
  // Edited to subsequently meet the criteria: it did not meet them before.
  return !meets(ctx, d, rule, { fields: state.prior!, isNew: false, prior: state.prior });
}

/** What a rule that fired does: field updates, tasks, and email alerts, which change nothing a run sees (case workflow/013). Other actions, and time-dependent ones, are not built. */
function actionsOf(ctx: NativeContext, d: SObjectDescribe, rule: WorkflowRule): { updates: WorkflowFieldUpdate[]; tasks: WorkflowTask[] } {
  if (rule.timed) unrecorded(ctx, `${rule.name}, which has time-dependent actions`);
  const out = { updates: [] as WorkflowFieldUpdate[], tasks: [] as WorkflowTask[] };
  for (const a of rule.actions ?? []) {
    const missing = () => unrecorded(ctx, `${rule.name}, whose ${a.type} ${a.name} the source does not hold`);
    if (a.type === 'FieldUpdate') out.updates.push(d.workflowFieldUpdates?.find((u) => u.name === a.name) ?? missing());
    else if (a.type === 'Task') out.tasks.push(d.workflowTasks?.find((t) => t.name === a.name) ?? missing());
    else if (a.type === 'Alert') checkAlert(ctx, d, rule, a.name);
    else unrecorded(ctx, `${rule.name}, an action of the kind ${a.type}`);
  }
  return out;
}

/** An email alert a rule names must be in the source with its template. A test run sends nothing, counts no email and fires no trigger for it (case workflow/013). */
function checkAlert(ctx: NativeContext, d: SObjectDescribe, rule: WorkflowRule, name: string): void {
  const alert = d.emailAlerts?.find((a) => a.name.toLowerCase() === name.toLowerCase());
  if (!alert) unrecorded(ctx, `${rule.name}, whose email alert ${name} the source does not hold`);
  else if (!alert.templateInSource) unrecorded(ctx, `${rule.name}, whose email alert ${name} has a template the source does not hold`);
}

/** What the rules that fire for a row change in it. Two rules that set one field to different values are not built: the order the org applies them in is not recorded (case workflow/007). */
function changeFor(at: Attempt, state: State): Change | undefined {
  const { ctx, describe: d } = at;
  const current = at.store.records.get(state.row.savedAs!)!.fields;
  const intended = new Map<string, { name: string; value: Value; reevaluate: boolean }>();
  const tasks: WorkflowTask[] = [];
  for (const rule of d.workflowRules ?? []) {
    if (!fires(ctx, d, rule, current, state)) continue;
    const actions = actionsOf(ctx, d, rule);
    tasks.push(...actions.tasks);
    for (const update of actions.updates) {
      const field = fieldOf(ctx, d, update);
      const value = updateValue(ctx, d, update, current, state.isNew);
      const held = intended.get(field.name.toLowerCase());
      if (held && !same(ctx, held.value, value)) unrecorded(ctx, `two rules that set ${d.name}.${field.name} to different values`);
      intended.set(field.name.toLowerCase(), { name: field.name, value, reevaluate: !!update.reevaluate || !!held?.reevaluate });
    }
  }
  // A field the update leaves as it is changes nothing, and fires no trigger again (case workflow/006).
  const changed = [...intended].filter(([k, u]) => !same(ctx, current.get(k)?.value ?? null, u.value));
  if (!changed.length && !tasks.length) return undefined;
  // What order the org makes a task and saves a field update in is not recorded.
  if (changed.length && tasks.length) unrecorded(ctx, `a record that gets both a field update and a task from its rules`);
  return { state, before: copy(current), values: new Map(changed.map(([k, u]) => [k, { name: u.name, value: u.value }])), reevaluate: changed.some(([, u]) => u.reevaluate), tasks };
}

/** Writes the changes and re-fires the update triggers once for all rows; a refusal fails the row, and so the attempt. */
function save(at: Attempt, changes: Change[], priors: Map<string, StoredFields>): void {
  const d = at.describe;
  const id = findField(d, 'Id')!;
  const records = changes.map((c) => record(d, new Map([['id', { name: id.name, value: string(c.state.row.savedAs!) }], ...c.values])));
  const results = at.saveRefire(records, priors);
  for (const [i, c] of changes.entries()) if (results[i]!.errors.length) at.errors.set(c.state.row.index, results[i]!.errors);
}

/** Whether the rules run on an undelete is not recorded: a record that meets none of their criteria has nothing to run, any other stops with a Gap. */
function refuseUndelete(at: Attempt, rows: AttemptRow[]): void {
  const { ctx, describe: d } = at;
  for (const row of rows) {
    const fields = at.store.records.get(row.savedAs!)!.fields;
    const rule = (d.workflowRules ?? []).find((r) => meets(ctx, d, r, { fields, isNew: false, prior: fields }));
    if (rule) unrecorded(ctx, `${rule.name}, which an undeleted ${d.name} meets`);
  }
}

/** Evaluates the object's rules for the rows just saved, and again for the rows whose changed field asks for it. */
export function runWorkflowRules(at: Attempt): void {
  const rows = liveRows(at).filter((r) => r.savedAs && r.kind !== 'delete');
  if (!rows.length) return;
  const undeleted = rows.filter((r) => r.kind === 'undelete');
  if (undeleted.length) return refuseUndelete(at, undeleted);
  const fieldsBefore = (r: AttemptRow) => (r.kind === 'insert' ? at.store.records.get(r.savedAs!)!.fields : sobject(r.outgoing!).fields);
  const priors = new Map(rows.map((r) => [r.savedAs!, copy(fieldsBefore(r))]));
  let states: State[] = rows.map((row) => ({ row, isNew: row.kind === 'insert', prior: row.kind === 'update' ? copy(sobject(row.outgoing!).fields) : undefined }));
  for (let evaluation = 1; states.length; evaluation++) {
    if (evaluation > MAX_EVALUATIONS) unrecorded(at.ctx, `more than ${MAX_EVALUATIONS} evaluations of the rules for one save`);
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
