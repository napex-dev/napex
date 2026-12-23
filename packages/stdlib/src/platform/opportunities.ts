// Platform layer, family Opportunities: IsClosed, IsWon, Probability and the forecast category of an Opportunity follow its StageName, by the OpportunityStage rows (docs/explanation/design/saves.md).
//
// | Behaviour                                                                                                     | Phase                        | Org setting | Case                      | Documentation                       |
// | ------------------------------------------------------------------------------------------------------------- | ---------------------------- | ----------- | ------------------------- | ----------------------------------- |
// | An insert, and an update that changes the stage (not only its case), take the five values from the stage      | before beforeSaveFlows       | none        | dml/378, dml/380, dml/381 | object_reference: OpportunityStage  |
// | A stage the list does not hold gives not closed, not won, Probability 0 and Omitted; no default percent is 0  | before beforeSaveFlows       | none        | dml/378, dml/381          | none                                |
// | A Probability or ForecastCategoryName the record holds, a queried one too, stands beside a stage change        | before beforeSaveFlows       | none        | dml/378, dml/379          | none                                |
// | A null Probability or ForecastCategoryName is the stage's on an insert or stage change, else the stored one   | before beforeSaveFlows       | none        | dml/379, dml/382          | none                                |
// | ForecastCategory is the category of the ForecastCategoryName                                                  | both fills                   | none        | dml/379, dml/380          | object_reference: OpportunityStage  |
// | A stage the before triggers leave changed gives its values again, but those a before trigger assigned         | after beforeTriggers         | none        | dml/380, dml/381, dml/382 | none                                |
// | A before-save flow's change of the stage reaches the values only after the before triggers                    | after beforeTriggers         | none        | dml/381, dml/382          | none                                |
// | A before trigger that empties Probability or ForecastCategoryName leaves the value it was given               | after beforeTriggers         | none        | dml/382                   | none                                |
// | With line items, Amount is their total whatever an update gives, before any trigger                          | before beforeSaveFlows       | none        | dml/477                   | object_reference: Opportunity       |
// | An update that wins it with a CloseDate ahead, which the update leaves as it was, moves the date to today      | before write                 | none        | dml/521                   | none                                |
// | The record in memory gets none of it                                                                        | the trigger copies           | none        | dml/378, dml/380          | none                                |
// | Delete and undelete change nothing                                                                            | standard plan                | none        | dml/382                   | none                                |
//
// Not built (a Gap): a run with no OpportunityStage rows; a before-save flow that moves the stage and assigns Probability or ForecastCategoryName;
// a ForecastCategoryName the org's picklist holds beyond Pipeline, Best Case, Commit, Omitted and Closed.
// Not recorded: what a validation rule sees of a stage a before trigger changed (it sees the new values here).
// Documentation is under developer.salesforce.com/docs/atlas.en-us.object_reference.meta/object_reference/ (sforce_api_objects_opportunitystage.htm): where to look, never the evidence.

import { Decimal, MS_PER_DAY, NotImplementedError, boolean, dateValue, decimal, findField, string, temporalOf, type SObjectDescribe, type Value } from '@napex/plugin-api';
import { offsetAt } from '../date-zones.ts';
import { fillInsertDefaults } from '../order-of-execution/default-fields.ts';
import { ownFields, sobject } from '../order-of-execution/rows.ts';
import { STANDARD, type PlatformFamily } from '../order-of-execution/save-plan.ts';
import { stringField as textOf, type StoredFields } from '../order-of-execution/stored-row.ts';
import { makeCopies } from '../order-of-execution/trigger-copies.ts';
import { liveRows, type Attempt, type AttemptRow, type Phase } from '../order-of-execution/types.ts';
import { setScale } from '../decimal-rounding.ts';
import { platformRollupFields } from '../parent-save.ts';
import { keepContactId, makePrimaryRole } from './opportunity-contact.ts';

/** The plan probe that pinned where the values are filled: what each trigger event sees. */
const PROBE = 'dml/380-opportunity-stage-fields-in-triggers.apex';
/** The case that deletes and undeletes an Opportunity. */
const UNTOUCHED = 'dml/382-opportunity-emptied-values-flow-move-and-undelete.apex';

/** The category of each ForecastCategoryName, by the name in lower case (cases dml/378, 379). */
const CATEGORIES: Record<string, string> = { pipeline: 'Pipeline', 'best case': 'BestCase', commit: 'Forecast', omitted: 'Omitted', closed: 'Closed' };

/** The fields a record may set itself, against its stage. */
const OWN = ['Probability', 'ForecastCategoryName'] as const;
type OwnField = (typeof OWN)[number];

type Slot = { name: string; value: Value } | undefined;

/** What a row held once it was filled: its stage, and the slot of each field a record may set itself (an assignment makes a new slot). */
interface Filled {
  stage: string;
  slots: Map<OwnField, Slot>;
  /** Set when a before-save flow assigned one of them. */
  flowAssigned?: boolean;
}

const filled = new WeakMap<AttemptRow, Filled>();

/** A stage as the values compare it: its case does not change them (case dml/379). */
const stageOf = (fields: StoredFields): string | null => textOf(fields, 'StageName')?.toLowerCase() ?? null;

/** Puts a value in a field the object has. */
function put(describe: SObjectDescribe, fields: StoredFields, name: string, value: Value): void {
  const field = findField(describe, name);
  if (field) fields.set(field.name.toLowerCase(), { name: field.name, value });
}

/** The values of a stage: its OpportunityStage row's, or for a stage the list does not hold those of an omitted one (cases dml/378, 381). */
function valuesOf(at: Attempt, stage: string): { closed: boolean; won: boolean; values: Record<OwnField, Value> } {
  const stages = at.ctx.sobject('OpportunityStage');
  const rows = stages ? [...at.store.records.rowsOf(stages)] : [];
  if (!rows.length) throw new NotImplementedError('the StageName of an Opportunity in a run with no OpportunityStage rows', at.ctx.loc);
  const row = rows.find((r) => textOf(r.fields, 'ApiName')?.toLowerCase() === stage)?.fields;
  const flag = (name: string): boolean => {
    const v = row?.get(name)?.value;
    return v?.t === 'Boolean' && v.v;
  };
  const percent = row?.get('defaultprobability')?.value ?? decimal(Decimal.fromInt(0));
  const scale = findField(at.describe, 'Probability')?.scale;
  return {
    closed: flag('isclosed'),
    won: flag('iswon'),
    values: {
      Probability: percent?.t === 'Decimal' && scale !== undefined ? decimal(setScale(percent.v, scale, 'HALF_UP')) : percent,
      ForecastCategoryName: string((row && textOf(row, 'ForecastCategoryName')) || 'Omitted'),
    },
  };
}

/** ForecastCategory is the category of the name. A name the picklist does not list is refused later by the picklist. */
function followName(at: Attempt, fields: StoredFields): void {
  const name = textOf(fields, 'ForecastCategoryName');
  if (name === null) return;
  const category = CATEGORIES[name.toLowerCase()];
  if (category) put(at.describe, fields, 'ForecastCategory', string(category));
  else if (findField(at.describe, 'ForecastCategoryName')?.picklist?.some((p) => p.value.toLowerCase() === name.toLowerCase()))
    throw new NotImplementedError(`the ForecastCategory of the ForecastCategoryName ${name}`, at.ctx.loc);
}

const slotsOf = (fields: StoredFields): Map<OwnField, Slot> => new Map(OWN.map((name) => [name, fields.get(name.toLowerCase())]));

/** The rows that save a stage: their trigger copies, made here so that before-save flows and before triggers see the values. */
function stagedRows(at: Attempt): AttemptRow[] {
  const rows = liveRows(at);
  makeCopies(at, rows);
  // A record type may give a new record its stage.
  fillInsertDefaults(at, rows);
  return rows.filter((r) => r.incoming && stageOf(sobject(r.incoming).fields) !== null);
}

/**
 * Before any automation: an insert, and an update that changes the stage, take the stage's values, but a Probability or ForecastCategoryName
 * the caller's record holds. Without a stage change an emptied one is the stored one (cases dml/379, 382).
 */
const fillFromStage: Phase = (at) => {
  for (const row of stagedRows(at)) {
    const { fields } = sobject(row.incoming!);
    const stage = stageOf(fields)!;
    const changed = !row.prior || stageOf(row.prior.fields) !== stage;
    const own = ownFields(row.record);
    const given = (name: OwnField) => own.has(name.toLowerCase()) && (fields.get(name.toLowerCase())?.value ?? null) !== null;
    if (changed) {
      const { closed, won, values } = valuesOf(at, stage);
      put(at.describe, fields, 'IsClosed', boolean(closed));
      put(at.describe, fields, 'IsWon', boolean(won));
      for (const name of OWN) if (!given(name)) put(at.describe, fields, name, values[name]);
    } else {
      for (const name of OWN) if (!given(name)) put(at.describe, fields, name, row.prior!.fields.get(name.toLowerCase())?.value ?? null);
    }
    followName(at, fields);
    filled.set(row, { stage, slots: slotsOf(fields) });
  }
};

/** Between the before-save flows and the before triggers: what the triggers are given. */
const noteForTriggers: Phase = (at) => {
  for (const row of liveRows(at)) {
    const held = filled.get(row);
    if (!held) continue;
    const slots = slotsOf(sobject(row.incoming!).fields);
    held.flowAssigned = OWN.some((name) => slots.get(name) !== held.slots.get(name));
    held.slots = slots;
  }
};

/**
 * After the before triggers: a stage the automation changed gives its values again, but those a trigger assigned (case dml/382, even the value it
 * was given). An emptied Probability or ForecastCategoryName is the one the triggers were given.
 */
const followTriggers: Phase = (at) => {
  for (const row of liveRows(at)) {
    const held = filled.get(row);
    if (!held) continue;
    const { fields } = sobject(row.incoming!);
    const stage = stageOf(fields);
    if (stage !== null && stage !== held.stage) {
      if (held.flowAssigned) throw new NotImplementedError('a before-save flow that changes an Opportunity stage and assigns Probability or ForecastCategoryName', at.ctx.loc);
      const { closed, won, values } = valuesOf(at, stage);
      put(at.describe, fields, 'IsClosed', boolean(closed));
      put(at.describe, fields, 'IsWon', boolean(won));
      for (const name of OWN) {
        const slot = fields.get(name.toLowerCase());
        if (slot === held.slots.get(name) || (slot?.value ?? null) === null) put(at.describe, fields, name, values[name]);
      }
    } else {
      for (const name of OWN) if ((fields.get(name.toLowerCase())?.value ?? null) === null) put(at.describe, fields, name, held.slots.get(name)?.value ?? null);
    }
    followName(at, fields);
  }
};

/** An Opportunity with line items takes their total for Amount, whatever the update gave: no trigger sees the given one (case dml/477). */
const holdLineTotal: Phase = (at) => {
  const lines = at.ctx.sobject('OpportunityLineItem');
  if (!lines) return;
  const parents = new Set([...at.store.records.rowsOf(lines)].map((r) => textOf(r.fields, 'OpportunityId')));
  for (const row of liveRows(at)) {
    if (!row.incoming || row.kind !== 'update' || !parents.has(row.id!)) continue;
    const { fields } = sobject(row.incoming);
    for (const [key, slot] of platformRollupFields(at.ctx, at.describe, row.id!, lines)) fields.set(key, slot);
  }
};

/**
 * An update that wins an opportunity (IsWon becomes true) whose CloseDate lies ahead moves it to today, unless the same update changes the
 * date. The before triggers see the date as it was, the after triggers today; the record in memory keeps it (case dml/521).
 */
const closeOnWin: Phase = (at) => {
  for (const row of liveRows(at)) {
    if (!row.incoming || !row.prior) continue;
    const { fields } = sobject(row.incoming);
    const won =(f: StoredFields) => {
      const v = f.get('iswon')?.value;
      return v?.t === 'Boolean' && v.v;
    };
    if (!won(fields) || won(row.prior.fields)) continue;
    const closeDate = (f: StoredFields) => {
      const v = f.get('closedate')?.value;
      return v ? temporalOf(v)?.key : undefined;
    };
    const given = closeDate(fields);
    const now = temporalOf(at.now)!.key;
    const today = Math.floor((now + offsetAt(at.ctx.user().timeZone, now)) / MS_PER_DAY);
    if (given !== undefined && given === closeDate(row.prior.fields) && given > today) put(at.describe, fields, 'CloseDate', dateValue(today));
  }
};

const touches = ['StageName', 'IsClosed', 'IsWon', 'Probability', 'ForecastCategory', 'ForecastCategoryName'];

const savePlan = STANDARD.before('beforeSaveFlows', fillFromStage, { touches })
  .before('beforeSaveFlows', holdLineTotal, { touches: ['Amount'] })
  .before('beforeTriggers', noteForTriggers, { touches })
  .after('beforeTriggers', followTriggers, { touches })
  .pinnedBy(PROBE);

// The contact and its primary role (opportunity-contact).
const insertPlan = savePlan.after('write', makePrimaryRole, { touches: ['ContactId'] });
const updatePlan = savePlan.before('write', keepContactId, { touches: ['ContactId'] }).before('write', closeOnWin, { touches: ['CloseDate'] });

export const opportunities: PlatformFamily = {
  family: 'opportunities',
  objects: [
    {
      object: 'Opportunity',
      plans: { insert: insertPlan, update: updatePlan, delete: { plain: UNTOUCHED }, undelete: { plain: UNTOUCHED } },
    },
  ],
};
