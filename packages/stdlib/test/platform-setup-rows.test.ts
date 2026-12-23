import { findField, newSObject, sobjectOf, string, unreadSettings, type ApexObject, type SObjectDescribe } from '@napex/plugin-api';
import { describe, expect, it } from 'vitest';
import { nativeContext } from '../../plugin-api/test/org-kit.ts';
import { planFor, resolve, standardPlan } from '../src/order-of-execution/index.ts';
import type { Attempt, AttemptRow } from '../src/order-of-execution/types.ts';
import { PLATFORM } from '../src/platform/index.ts';

// The setup rows family: the fills before the required check, the refusals, and the plans of the records a role and a user create. Phases are run directly on a bare attempt.

const field = (name: string, type: string) => ({ name, type, createable: true, nillable: true }) as unknown as SObjectDescribe['fields'][number];
const describeOf = (name: string, fields: string[]) => ({ name, fields: fields.map((n) => field(n, n === 'Id' ? 'id' : 'string')) }) as SObjectDescribe;
const role = describeOf('UserRole', ['Id', 'Name', 'DeveloperName', 'OpportunityAccessForAccountOwner']);
const group = describeOf('Group', ['Id', 'Type', 'DoesIncludeBosses']);
const user = describeOf('User', ['Id', 'Username', 'CommunityNickname', 'IsActive', 'UserType', 'ProfileId']);
const ctx = nativeContext();

function attemptOf(d: SObjectDescribe, values: Record<string, string>, kind = 'insert') {
  const incoming: ApexObject = newSObject(d);
  for (const [k, v] of Object.entries(values)) sobjectOf(incoming)!.fields.set(k.toLowerCase(), { name: findField(d, k)!.name, value: string(v) });
  const row = { index: 0, kind, incoming, record: newSObject(d) } as unknown as AttemptRow;
  const at = { ctx, describe: d, rows: [row], errors: new Map(), refused: new Set(), stop: false } as unknown as Attempt;
  return { at, row };
}

const phaseAt = (object: string, kind: 'insert' | 'update', position: number) => {
  const plan = planFor(ctx, object, kind);
  return resolve(ctx, plan, unreadSettings())[position]!;
};
const read = (row: AttemptRow, name: string) => (sobjectOf(row.incoming!)!.fields.get(name.toLowerCase())?.value as { v: string } | undefined)?.v;

describe('the setup rows platform family', () => {
  it('a role gets a DeveloperName from its Name and Edit access, before the required check', () => {
    const a = attemptOf(role, { Name: 'Sb Role-One' });
    phaseAt('UserRole', 'insert', standardPlan.indexOf('customValidation'))(a.at);
    expect([read(a.row, 'DeveloperName'), read(a.row, 'OpportunityAccessForAccountOwner')]).toEqual(['Sb_Role_One', 'Edit']);
    const own = attemptOf(role, { Name: 'x', DeveloperName: 'Mine', OpportunityAccessForAccountOwner: 'None' });
    phaseAt('UserRole', 'insert', standardPlan.indexOf('customValidation'))(own.at);
    expect([read(own.row, 'DeveloperName'), read(own.row, 'OpportunityAccessForAccountOwner')]).toEqual(['Mine', 'None']);
  });

  it('a user gets a CommunityNickname of User and 20 digits, the same for the same username', () => {
    const a = attemptOf(user, { Username: 'a@example.com' });
    phaseAt('User', 'insert', standardPlan.indexOf('customValidation'))(a.at);
    expect(read(a.row, 'CommunityNickname')).toMatch(/^User\d{20}$/);
    const b = attemptOf(user, { Username: 'a@example.com' });
    phaseAt('User', 'insert', standardPlan.indexOf('customValidation'))(b.at);
    expect(read(b.row, 'CommunityNickname')).toBe(read(a.row, 'CommunityNickname'));
  });

  it('a user saved without IsActive is active, and one saved with it keeps it (case tests/Tst_UserDefaults)', () => {
    const plain = attemptOf(user, { Username: 'a@example.com' });
    phaseAt('User', 'insert', standardPlan.indexOf('customValidation'))(plain.at);
    expect(sobjectOf(plain.row.incoming!)!.fields.get('isactive')?.value).toEqual({ t: 'Boolean', v: true });
    const off = attemptOf(user, { Username: 'b@example.com' });
    sobjectOf(off.row.record)!.fields.set('isactive', { name: 'IsActive', value: { t: 'Boolean', v: false } });
    sobjectOf(off.row.incoming!)!.fields.set('isactive', { name: 'IsActive', value: { t: 'Boolean', v: false } });
    phaseAt('User', 'insert', standardPlan.indexOf('customValidation'))(off.at);
    expect(sobjectOf(off.row.incoming!)!.fields.get('isactive')?.value).toEqual({ t: 'Boolean', v: false });
  });

  it('a Group of a role Type is refused on insert and update with the org status code and message', () => {
    for (const kind of ['insert', 'update'] as const) {
      const a = attemptOf(group, { Type: 'Role' }, kind);
      phaseAt('Group', kind, standardPlan.indexOf('customValidation') + (kind === 'insert' ? 2 : 1))(a.at);
      expect(a.at.errors.get(0)).toEqual([{ code: 'INSUFFICIENT_ACCESS_ON_CROSS_REFERENCE_ENTITY', message: 'insufficient access rights on cross-reference id', fields: [] }]);
    }
    const regular = attemptOf(group, { Type: 'Regular' });
    phaseAt('Group', 'insert', standardPlan.indexOf('customValidation') + 2)(regular.at);
    expect(regular.at.errors.size).toBe(0);
  });

  it('the records a role and a user create have a plan, pinned by the probe', () => {
    const created = PLATFORM.flatMap((f) => f.created ?? []).filter((c) => ['UserRole', 'User'].includes(c.by));
    expect(created.map((c) => `${c.by}:${c.object}`)).toEqual(['UserRole:Group', 'User:PermissionSetAssignment']);
    for (const c of created) expect(c.plans.insert?.probeCase).toBe('order/007-plan-probe-setup-rows.apex');
  });
});
