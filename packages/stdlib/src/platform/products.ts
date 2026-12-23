// Platform layer, family Products: a line item fills its TotalPrice, makes its product's default schedules when product schedules are on, and moves its Opportunity's Amount (docs/explanation/design/saves.md).
//
// | Behaviour                                                                                          | Phase               | Org setting      | Case                        | Documentation                                   |
// | -------------------------------------------------------------------------------------------------- | ------------------- | ---------------- | --------------------------- | ----------------------------------------------- |
// | TotalPrice is Quantity times UnitPrice, filled as the line item is stored (before triggers see none) | before write       | none             | products/001, products/002  | object_reference: OpportunityLineItem           |
// | A product's default schedules are made for a new line item: quantity rows before revenue rows       | after write         | productSchedules | products/001                | object_reference: OpportunityLineItemSchedule   |
// | Divide gives each installment the whole part, the last the rest; Repeat repeats and raises the total | after write        | productSchedules | products/001                | object_reference: OpportunityLineItemSchedule   |
// | Schedules start on the line item's ServiceDate, else the Opportunity's CloseDate, monthly            | after write         | productSchedules | products/001                | object_reference: OpportunityLineItemSchedule   |
// | A created schedule runs no validation rule and no trigger, is not a DML statement, has audit fields | created plans       | productSchedules | products/001                | none                                            |
// | A line item moves Opportunity.Amount (sum of TotalPrice, 0 with none) through the parent save       | parent save         | none             | products/001, products/002  | object_reference: Opportunity                   |
// | A parent save another child causes leaves Amount as stored: set by hand, null, or left after lines  | parent save         | none             | rollups/001, rollups/002    | none                                            |
// | The Opportunity's refusal of the new Amount fails the line item and its schedules                    | parent save         | none             | products/001                | none                                            |
//
// Not built (a Gap): a period but Monthly, a Divide of a quantity or total with decimals, an update or delete of a line item with schedules, an undelete.
// Documentation is under developer.salesforce.com/docs/atlas.en-us.object_reference.meta/object_reference/ (sforce_api_objects_opportunitylineitem.htm): where to look, never the evidence.

import { Decimal, NotImplementedError, civil, dateValue, dayNumber, decimal, findField, string, temporalOf, type SObjectDescribe, type Value } from '@napex/plugin-api';
import { stringField as textOf, type StoredFields } from '../order-of-execution/stored-row.ts';
import type { CreatedFields } from '../order-of-execution/created.ts';
import { failRow } from '../order-of-execution/custom-validation.ts';
import { ownFields, record, sobject } from '../order-of-execution/rows.ts';
import { STANDARD, type PlatformFamily } from '../order-of-execution/save-plan.ts';
import { liveRows, type Attempt, type Phase } from '../order-of-execution/types.ts';
import { setScale } from '../decimal-rounding.ts';

/** The plan probe that pinned the plans of the line item, its schedules and the Amount. */
const PROBE = 'products/001-plan-probe-opportunity-line-item.apex';

const BY = 'OpportunityLineItem';

const decimalOf = (v: Value | undefined): Decimal | null => {
  if (v?.t === 'Decimal') return v.v;
  if (v?.t === 'Integer' || v?.t === 'Long') return Decimal.fromInt(v.v);
  if (v?.t === 'Double') return Decimal.fromDouble(v.v);
  return null;
};
const whole = (d: Decimal): bigint | null => (d.unscaled % 10n ** BigInt(d.scale) === 0n ? d.unscaled / 10n ** BigInt(d.scale) : null);

/** A number as the field holds it: at the field's scale. */
function numberFor(describe: SObjectDescribe, name: string, d: Decimal): Value {
  const scale = findField(describe, name)?.scale;
  return decimal(scale === undefined ? d : setScale(d, scale, 'HALF_UP'));
}

/** TotalPrice is Quantity times UnitPrice, as the line item is stored: its before triggers saw none (case products/001). An update that gives no TotalPrice of its own recomputes it (case products/002). */
const fillTotalPrice: Phase = (at) => {
  for (const row of liveRows(at)) {
    if (!row.incoming) continue;
    const { fields, describe } = sobject(row.incoming);
    // A TotalPrice the row sets itself stands; one it only carries from a query (the stored value) is recomputed.
    const given = fields.get('totalprice')?.value;
    if (ownFields(row.record).has('totalprice') && (row.kind === 'insert' || !row.prior || decimalOf(given)?.toString() !== decimalOf(row.prior.fields.get('totalprice')?.value)?.toString())) continue;
    const quantity = decimalOf(fields.get('quantity')?.value);
    const unit = decimalOf(fields.get('unitprice')?.value);
    if (!quantity || !unit) continue;
    fields.set('totalprice', { name: 'TotalPrice', value: numberFor(describe, 'TotalPrice', new Decimal(quantity.unscaled * unit.unscaled, quantity.scale + unit.scale)) });
  }
};

/** An update or delete of a line item that has schedules is not recorded: the schedules would follow it. */
const refuseScheduled: Phase = (at) => {
  const schedule = at.ctx.sobject('OpportunityLineItemSchedule');
  if (!schedule) return;
  const lines = new Set(liveRows(at).map((r) => r.id));
  for (const r of at.store.records.rowsOf(schedule)) {
    const line = r.fields.get('opportunitylineitemid')?.value;
    if (line?.t === 'String' && lines.has(line.v)) throw new NotImplementedError(`an ${at.rows[0]!.kind} of an OpportunityLineItem that has product schedules`, at.ctx.loc);
  }
};

/** What a product says of one kind of schedule: its installments, how it divides and its period. */
interface Terms {
  installments: number;
  repeat: boolean;
}

/** A product's terms for quantity or revenue, or none when it does not use that schedule. A period but Monthly is not recorded. */
function termsOf(at: Attempt, product: StoredFields, kind: 'Quantity' | 'Revenue'): Terms | null {
  const can = product.get(`canuse${kind.toLowerCase()}schedule`)?.value;
  if (can?.t !== 'Boolean' || !can.v) return null;
  const count = decimalOf(product.get(`numberof${kind.toLowerCase()}installments`)?.value);
  const type = textOf(product, `${kind}ScheduleType`);
  const period = textOf(product, `${kind}InstallmentPeriod`);
  if (!count || whole(count) === null || (type !== 'Divide' && type !== 'Repeat')) throw new NotImplementedError(`a product's ${kind.toLowerCase()} schedule with ${type ?? 'no'} type and ${count ? count.toString() : 'no'} installments`, at.ctx.loc);
  if (period !== 'Monthly') throw new NotImplementedError(`a product's ${kind.toLowerCase()} schedule with the installment period ${period}`, at.ctx.loc);
  return { installments: Number(whole(count)), repeat: type === 'Repeat' };
}

/** The `n`th month after a day, the day clamped to the month's end (2027-01-31 is followed by 2027-02-28). */
function monthsAfter(days: number, n: number): number {
  const { year, month, day } = civil(days);
  const total = year * 12 + (month - 1) + n;
  const y = Math.floor(total / 12);
  const m = total - y * 12 + 1;
  return dayNumber(y, m, Math.min(day, civil(dayNumber(y, m + 1, 1) - 1).day));
}

/** A whole amount divided into installments: each the whole part, the last the rest (cases products/001: 10 over 3 is 3, 3, 4). */
function divided(at: Attempt, amount: Decimal, n: number, what: string): Decimal[] {
  const total = whole(amount);
  if (total === null) throw new NotImplementedError(`a Divide of ${what} ${amount.toString()}, which has decimals`, at.ctx.loc);
  const part = total / BigInt(n);
  return Array.from({ length: n }, (_, i) => Decimal.fromInt(i < n - 1 ? part : total - part * BigInt(n - 1)));
}

const dateOf = (v: Value | undefined): number | null => {
  const t = v ? temporalOf(v) : undefined;
  return t?.kind === 'Date' ? t.key : null;
};

/**
 * Once the line item is stored: its product's default schedules, quantity rows before revenue rows, saved by their own plan, and the quantity,
 * UnitPrice and TotalPrice they leave behind (a repeat raises them), before the after triggers see the line item (case products/001).
 */
const makeSchedules: Phase = (at) => {
  const { store, ctx } = at;
  const schedule = ctx.sobject('OpportunityLineItemSchedule');
  if (!schedule) throw new NotImplementedError('OpportunityLineItemSchedule is not in the schema', ctx.loc);
  for (const row of liveRows(at)) {
    if (!row.savedAs) continue;
    const held = store.records.get(row.savedAs)!;
    const entry = store.records.get(textOf(held.fields, 'PricebookEntryId') ?? '');
    const product = store.records.get(textOf(entry?.fields ?? new Map(), 'Product2Id') ?? '');
    if (!product) continue;
    const quantityTerms = termsOf(at, product.fields, 'Quantity');
    const revenueTerms = termsOf(at, product.fields, 'Revenue');
    if (!quantityTerms && !revenueTerms) continue;
    if (quantityTerms?.repeat && revenueTerms?.repeat) throw new NotImplementedError('a product that repeats both schedules', ctx.loc);
    const opportunity = store.records.get(textOf(held.fields, 'OpportunityId') ?? '');
    const start = dateOf(held.fields.get('servicedate')?.value) ?? dateOf(opportunity?.fields.get('closedate')?.value);
    if (start === null) throw new NotImplementedError('a line item with no ServiceDate on an Opportunity with no CloseDate', ctx.loc);
    let quantity = decimalOf(held.fields.get('quantity')?.value)!;
    let unit = decimalOf(held.fields.get('unitprice')?.value)!;
    let total = decimalOf(held.fields.get('totalprice')?.value)!;
    const type = quantityTerms && revenueTerms ? 'Both' : quantityTerms ? 'Quantity' : 'Revenue';
    const line = (describe: SObjectDescribe, when: number, q: Decimal | null, r: Decimal | null): CreatedFields =>
      new Map<string, { name: string; value: Value }>([
        ['opportunitylineitemid', { name: 'OpportunityLineItemId', value: string(row.savedAs!) }],
        ['type', { name: 'Type', value: string(type) }],
        ['quantity', { name: 'Quantity', value: q ? numberFor(describe, 'Quantity', q) : type === 'Both' ? numberFor(describe, 'Quantity', Decimal.fromInt(0)) : null }],
        ['revenue', { name: 'Revenue', value: r ? numberFor(describe, 'Revenue', r) : type === 'Both' ? numberFor(describe, 'Revenue', Decimal.fromInt(0)) : null }],
        ['scheduledate', { name: 'ScheduleDate', value: dateValue(when) }],
      ]);
    const rows: CreatedFields[] = [];
    if (quantityTerms) {
      const parts = quantityTerms.repeat ? Array.from({ length: quantityTerms.installments }, () => quantity) : divided(at, quantity, quantityTerms.installments, 'the quantity');
      parts.forEach((q, i) => rows.push(line(schedule, monthsAfter(start, i), q, null)));
      if (quantityTerms.repeat) {
        quantity = new Decimal(quantity.unscaled * BigInt(quantityTerms.installments), quantity.scale);
        total = new Decimal(quantity.unscaled * unit.unscaled, quantity.scale + unit.scale);
      }
    }
    if (revenueTerms) {
      const parts = revenueTerms.repeat ? Array.from({ length: revenueTerms.installments }, () => new Decimal(quantity.unscaled * unit.unscaled, quantity.scale + unit.scale)) : divided(at, total, revenueTerms.installments, 'the total');
      parts.forEach((r, i) => rows.push(line(schedule, monthsAfter(start, i), null, r)));
      if (revenueTerms.repeat) {
        total = parts.reduce((sum, p) => new Decimal(sum.unscaled * 10n ** BigInt(p.scale) + p.unscaled * 10n ** BigInt(sum.scale), sum.scale + p.scale), Decimal.fromInt(0));
        unit = new Decimal(total.unscaled * 10n ** 8n / quantity.unscaled, total.scale + 8 - quantity.scale);
      }
    }
    const results = at.saveCreated(BY, 'OpportunityLineItemSchedule', 'insert', rows);
    const refused = results.find((r) => r.errors.length)?.errors;
    if (refused) {
      failRow(at, row, refused);
      continue;
    }
    store.records.update(
      row.savedAs,
      (fields) => {
        const describe = held.describe;
        fields.set('quantity', { name: 'Quantity', value: numberFor(describe, 'Quantity', quantity) });
        fields.set('unitprice', { name: 'UnitPrice', value: numberFor(describe, 'UnitPrice', unit) });
        fields.set('totalprice', { name: 'TotalPrice', value: numberFor(describe, 'TotalPrice', total) });
      },
      { asIs: true },
    );
  }
};

const insertPlan = STANDARD.before('write', fillTotalPrice, { touches: ['Quantity', 'UnitPrice', 'TotalPrice'] })
  .after('write', makeSchedules, { when: 'productSchedules', touches: ['PricebookEntryId', 'OpportunityId', 'ServiceDate', 'Quantity', 'UnitPrice', 'TotalPrice'] })
  .pinnedBy(PROBE);

const changePlan = STANDARD.before('write', fillTotalPrice, { touches: ['Quantity', 'UnitPrice', 'TotalPrice'] })
  .before('write', refuseScheduled, { touches: ['Id'] })
  .pinnedBy(PROBE);

/** A schedule the platform creates is written as it is: no validation rule, no trigger, not a DML statement (case products/001). */
const copyRows: Phase = (at) => {
  for (const row of liveRows(at)) row.incoming = record(at.describe, sobject(row.record).fields);
};

export const products: PlatformFamily = {
  family: 'products',
  objects: [
    {
      object: 'OpportunityLineItem',
      plans: { insert: insertPlan, update: changePlan, delete: changePlan },
    },
  ],
  created: [
    {
      object: 'OpportunityLineItemSchedule',
      by: BY,
      plans: { insert: STANDARD.without(['beforeTriggers', 'customValidation', 'duplicateRules', 'afterTriggers'], { touches: [] }).before('write', copyRows, { touches: [] }).pinnedBy(PROBE) },
    },
  ],
  rollups: [
    { parent: 'Opportunity', field: 'Amount', child: BY, lookup: 'OpportunityId', summarized: 'TotalPrice', op: 'sum', probeCase: PROBE },
  ],
};
