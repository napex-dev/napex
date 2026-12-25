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
// | ExpectedRevenue is Amount times Probability in double arithmetic, and Fiscal follows CloseDate              | before write                 | none        | dml/563                   | none                                |
// | Delete and undelete change none of these; a delete drops the roles' primary mark and ContactId               | before write on delete       | none        | dml/382                   | none                                |
//
// Not built (a Gap): a run with no OpportunityStage rows; a before-save flow that moves the stage and assigns Probability or ForecastCategoryName;
// a ForecastCategoryName the org's picklist holds beyond Pipeline, Best Case, Commit, Omitted and Closed.
// Not recorded: what a validation rule sees of a stage a before trigger changed (it sees the new values here).
// Documentation is under developer.salesforce.com/docs/atlas.en-us.object_reference.meta/object_reference/ (sforce_api_objects_opportunitystage.htm): where to look, never the evidence.

import { fiscalYearStartsInJanuary, stringField as textOf, type StoredFields } from '../../records/index.ts';
import { Decimal, MS_PER_DAY, NotImplementedError, boolean, dateValue, decimal, findField, integer, string, temporalOf, type SObjectDescribe, type Value } from '@napex/apex-model';
import { offsetAt, setScale } from '@napex/apex-values';
import { ownFields, sobject } from '../order-of-execution/rows.ts';
import { STANDARD, type PlatformFamily } from '../order-of-execution/save-plan.ts';
import { liveRows, type Attempt, type AttemptRow, type Phase } from '../order-of-execution/types.ts';
import { platformRollupFields } from '../parents/parent-rollups.ts';
import { dropRolesOf, keepContactId, makePrimaryRole } from './opportunity-contact.ts';

const PROBE = 'dml/380-opportunity-stage-fields-in-triggers.apex';
const UNTOUCHED = 'dml/382-opportunity-emptied-values-flow-move-and-undelete.apex';

const CATEGORIES: Record<string, string> = { pipeline: 'Pipeline', 'best case': 'BestCase', commit: 'Forecast', omitted: 'Omitted', closed: 'Closed' };

const OWN = ['Probability', 'ForecastCategoryName'] as const;
type OwnField = (typeof OWN)[number];

type Slot = { name: string; value: Value } | undefined;

interface Filled {
  stage: string;
  slots: Map<OwnField, Slot>;
  flowAssigned?: boolean;
}

const filled = new WeakMap<AttemptRow, Filled>();

const stageOf = (fields: StoredFields): string | null => textOf(fields, 'StageName')?.toLowerCase() ?? null;

function put(describe: SObjectDescribe, fields: StoredFields, name: string, value: Value): void {
  const field = findField(describe, name);
  if (field) fields.set(field.name.toLowerCase(), { name: field.name, value });
}

function valuesOf(at: Attempt, stage: string): { closed: boolean; won: boolean; values: Record<OwnField, Value> } {
  const stages = at.host.sobject('OpportunityStage');
  const rows = stages ? [...at.store.records.rowsOf(stages)] : [];
  if (!rows.length) throw new NotImplementedError('the StageName of an Opportunity in a run with no OpportunityStage rows', at.host.loc);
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

function followName(at: Attempt, fields: StoredFields): void {
  const name = textOf(fields, 'ForecastCategoryName');
  if (name === null) return;
  const category = CATEGORIES[name.toLowerCase()];
  if (category) put(at.describe, fields, 'ForecastCategory', string(category));
  else if (findField(at.describe, 'ForecastCategoryName')?.picklist?.some((p) => p.value.toLowerCase() === name.toLowerCase()))
    throw new NotImplementedError(`the ForecastCategory of the ForecastCategoryName ${name}`, at.host.loc);
}

const slotsOf = (fields: StoredFields): Map<OwnField, Slot> => new Map(OWN.map((name) => [name, fields.get(name.toLowerCase())]));

function stagedRows(at: Attempt): AttemptRow[] {
  const rows = liveRows(at);
  return rows.filter((r) => r.incoming && stageOf(sobject(r.incoming).fields) !== null);
}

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

const noteForTriggers: Phase = (at) => {
  for (const row of liveRows(at)) {
    const held = filled.get(row);
    if (!held) continue;
    const slots = slotsOf(sobject(row.incoming!).fields);
    held.flowAssigned = OWN.some((name) => slots.get(name) !== held.slots.get(name));
    held.slots = slots;
  }
};

const followTriggers: Phase = (at) => {
  for (const row of liveRows(at)) {
    const held = filled.get(row);
    if (!held) continue;
    const { fields } = sobject(row.incoming!);
    const stage = stageOf(fields);
    if (stage !== null && stage !== held.stage) {
      if (held.flowAssigned) throw new NotImplementedError('a before-save flow that changes an Opportunity stage and assigns Probability or ForecastCategoryName', at.host.loc);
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

const holdLineTotal: Phase = (at) => {
  const lines = at.host.sobject('OpportunityLineItem');
  if (!lines) return;
  const parents = new Set([...at.store.records.rowsOf(lines)].map((r) => textOf(r.fields, 'OpportunityId')));
  for (const row of liveRows(at)) {
    if (!row.incoming || row.kind !== 'update' || !parents.has(row.id!)) continue;
    const { fields } = sobject(row.incoming);
    for (const [key, slot] of platformRollupFields(at.host, at.describe, row.id!, lines)) fields.set(key, slot);
  }
};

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
    const today = Math.floor((now + offsetAt(at.host.run.host.user().timeZone, now)) / MS_PER_DAY);
    if (given !== undefined && given === closeDate(row.prior.fields) && given > today) put(at.describe, fields, 'CloseDate', dateValue(today));
  }
};

const revenueAndFiscal: Phase = (at) => {
  const january = fiscalYearStartsInJanuary(at.host.run);
  for (const row of liveRows(at)) {
    if (!row.incoming) continue;
    const { fields } = sobject(row.incoming);
    const number = (name: string): number | undefined => {
      const v = fields.get(name)?.value;
      return v?.t === 'Decimal' ? Number(v.v.toString()) : v?.t === 'Integer' ? v.v : undefined;
    };
    const amount = number('amount');
    const probability = number('probability');
    const revenue = amount === undefined || probability === undefined ? null : amount * (probability / 100);
    put(at.describe, fields, 'ExpectedRevenue', revenue === null ? null : decimal(revenue === 0 ? setScale(Decimal.fromInt(0), 2, 'HALF_UP') : Decimal.parse(String(revenue))));
    const closes = fields.get('closedate')?.value;
    if (!closes) continue;
    if (!january) throw new NotImplementedError('the fiscal fields of an Opportunity with a fiscal year that does not start in January', at.host.loc);
    const closed = new Date(temporalOf(closes)!.key * MS_PER_DAY);
    const year = closed.getUTCFullYear();
    const quarter = Math.floor(closed.getUTCMonth() / 3) + 1;
    put(at.describe, fields, 'FiscalYear', integer(year));
    put(at.describe, fields, 'FiscalQuarter', integer(quarter));
    put(at.describe, fields, 'Fiscal', string(`${year} ${quarter}`));
  }
};

const touches = ['StageName', 'IsClosed', 'IsWon', 'Probability', 'ForecastCategory', 'ForecastCategoryName'];

const savePlan = STANDARD.before('beforeSaveFlows', fillFromStage, { touches })
  .before('beforeSaveFlows', holdLineTotal, { touches: ['Amount'] })
  .before('beforeTriggers', noteForTriggers, { touches })
  .after('beforeTriggers', followTriggers, { touches })
  .before('write', revenueAndFiscal, { touches: ['ExpectedRevenue', 'FiscalYear', 'FiscalQuarter', 'Fiscal'] })
  .pinnedBy(PROBE);

const insertPlan = savePlan.after('write', makePrimaryRole, { touches: ['ContactId'] });
const deletePlan = STANDARD.before('write', dropRolesOf('OpportunityId'), { touches: ['ContactId'] }).pinnedBy('tests/Tst_S88Deletes.cls');
const updatePlan = savePlan.before('write', keepContactId, { touches: ['ContactId'] }).before('write', closeOnWin, { touches: ['CloseDate'] });

export const opportunities: PlatformFamily = {
  family: 'opportunities',
  objects: [
    {
      object: 'Opportunity',
      plans: { insert: insertPlan, update: updatePlan, delete: deletePlan, undelete: { plain: UNTOUCHED } },
    },
  ],
};
