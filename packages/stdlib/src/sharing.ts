// Record visibility for a user who is not an administrator: which records a query returns and a save may change, from the object's default access, the owner, the role hierarchy, share rows, groups and View All / Modify All (docs/explanation/design/access.md, cases tests/Tst_Sharing, Tst_SharingWith).

import type { NativeContext, SObjectDescribe } from '@napex/plugin-api';
import { recordGrants } from './access.ts';
import { flag, type Held } from './held-sets.ts';
import { orgStore, rowsNamed, type StoredRecord } from './org-store.ts';
import { stringField as text } from './order-of-execution/stored-row.ts';
import { SHARING_DEFAULTS } from './sharing-defaults.ts';

/** How much of a record a user has: nothing, read, read and edit, or all (which adds delete and share). */
type Level = 0 | 1 | 2 | 3;
const READ: Level = 1;
const EDIT: Level = 2;
const ALL: Level = 3;

/** What one user may do with stored records. `undelete`: the user deleted the record, or has Modify All on it. */
export interface RecordAccess {
  may(d: SObjectDescribe, rec: StoredRecord, verb: 'read' | 'edit' | 'delete' | 'undelete'): boolean;
}

const NEEDED = { read: READ, edit: EDIT, delete: ALL };

/** The roles, users and groups the run has, read once per check. */
interface Org {
  roleOf: Map<string, string | null>;
  parentOf: Map<string, string | null>;
  usersOfRole: Map<string, string[]>;
  childrenOf: Map<string, string[]>;
  groups: Map<string, { type: string; related: string | null; developerName: string | null; bosses: boolean }>;
  members: Map<string, string[]>;
  roleIds: Map<string, string>;
  everyone: string[];
}

function orgOf(ctx: NativeContext): Org {
  const roleOf = new Map<string, string | null>();
  const usersOfRole = new Map<string, string[]>();
  for (const u of rowsNamed(ctx, 'User')) {
    const role = text(u, 'UserRoleId');
    roleOf.set(u.id, role);
    if (role) usersOfRole.set(role, [...(usersOfRole.get(role) ?? []), u.id]);
  }
  const parentOf = new Map<string, string | null>();
  const childrenOf = new Map<string, string[]>();
  for (const r of rowsNamed(ctx, 'UserRole')) {
    const parent = text(r, 'ParentRoleId');
    parentOf.set(r.id, parent);
    if (parent) childrenOf.set(parent, [...(childrenOf.get(parent) ?? []), r.id]);
  }
  const groups: Org['groups'] = new Map();
  for (const g of rowsNamed(ctx, 'Group')) groups.set(g.id, { type: text(g, 'Type') ?? 'Regular', related: text(g, 'RelatedId'), developerName: text(g, 'DeveloperName'), bosses: g.fields.get('doesincludebosses')?.value?.v !== false });
  const roleIds = new Map<string, string>();
  for (const r of rowsNamed(ctx, 'UserRole')) roleIds.set((text(r, 'DeveloperName') ?? '').toLowerCase(), r.id);
  const members = new Map<string, string[]>();
  for (const m of rowsNamed(ctx, 'GroupMember')) {
    const group = text(m, 'GroupId');
    const member = text(m, 'UserOrGroupId');
    if (group && member) members.set(group, [...(members.get(group) ?? []), member]);
  }
  return { roleOf, parentOf, usersOfRole, childrenOf, groups, members, roleIds, everyone: [...roleOf.keys()] };
}

/** Whether `above` is a role strictly above `role` in the hierarchy. */
function isAbove(org: Org, above: string | null | undefined, role: string | null | undefined): boolean {
  if (!above || !role) return false;
  for (let r = org.parentOf.get(role) ?? null, hops = 0; r && hops < 100; r = org.parentOf.get(r) ?? null, hops++) if (r === above) return true;
  return false;
}

/** Who a share row's principal stands for: the users, and those of them whose superiors in the hierarchy have the access too (a user's do; a public group's only when it includes bosses). */
interface Audience {
  users: Set<string>;
  bosses: Set<string>;
}

function audienceOf(org: Org, principal: string, seen = new Set<string>()): Audience {
  const out: Audience = { users: new Set(), bosses: new Set() };
  if (seen.has(principal)) return out;
  seen.add(principal);
  const g = org.groups.get(principal);
  const own = (users: Iterable<string>) => {
    for (const u of users) {
      out.users.add(u);
      out.bosses.add(u);
    }
  };
  if (!g) own(org.roleOf.has(principal) ? [principal] : []);
  else if (g.type === 'Organization') own(org.everyone);
  else if (g.type === 'Role') own(org.usersOfRole.get(g.related ?? '') ?? []);
  else if (g.type === 'RoleAndSubordinates' || g.type === 'RoleAndSubordinatesInternal') {
    const walk = (role: string, hops: number) => {
      own(org.usersOfRole.get(role) ?? []);
      if (hops < 100) for (const c of org.childrenOf.get(role) ?? []) walk(c, hops + 1);
    };
    if (g.related) walk(g.related, 0);
  } else {
    for (const m of org.members.get(principal) ?? []) {
      const inner = audienceOf(org, m, seen);
      for (const u of inner.users) out.users.add(u);
      // A user in a group has their bosses only when the group includes them; a group in a group brings its own.
      if (org.groups.has(m)) for (const u of inner.bosses) out.bosses.add(u);
    }
    if (g.bosses) for (const u of out.users) out.bosses.add(u);
  }
  return out;
}

const SHARE_LEVEL: Record<string, Level> = { read: READ, edit: EDIT, all: ALL };

/** The share rows of an object by the record they are on, or none for an object with no `__Share` table. */
function sharesOf(ctx: NativeContext, d: SObjectDescribe): Map<string, { principal: string; level: Level }[]> {
  const custom = /__c$/i.test(d.name);
  const stem = custom ? d.name.slice(0, -3) : d.name;
  const share = ctx.sobject(custom ? `${stem}__Share` : `${stem}Share`);
  const out = new Map<string, { principal: string; level: Level }[]>();
  if (!share) return out;
  const parentField = custom ? 'ParentId' : `${stem}Id`;
  const levelField = custom ? 'AccessLevel' : `${stem}AccessLevel`;
  for (const r of orgStore(ctx).records.rowsOf(share)) {
    const parent = text(r, parentField);
    const principal = text(r, 'UserOrGroupId');
    if (!parent || !principal) continue;
    out.set(parent, [...(out.get(parent) ?? []), { principal, level: SHARE_LEVEL[(text(r, levelField) ?? 'Read').toLowerCase()] ?? READ }]);
  }
  return out;
}

/**
 * The access the object's default gives everyone: a public model, or none for a private one. Public read/write does not give delete,
 * with the Delete permission or without it (case tests/Tst_ApiVersionAccess; `ReadWriteTransfer` is taken to be the same).
 */
function defaultLevel(model: string): Level | 'parent' {
  if (model === 'ReadWrite' || model === 'ReadWriteTransfer') return EDIT;
  if (model === 'FullAccess' || model === 'ControlledByCampaign') return ALL;
  if (model === 'Read' || model === 'ReadSelect') return READ;
  if (model === 'ControlledByParent') return 'parent';
  return 0;
}

/** The object's default access: its source's model, else the one the org records for a standard object; an object with neither is open to all (setup objects, the `__Share` tables). */
export function modelOf(d: SObjectDescribe): string | undefined {
  if (d.sharingModel) return d.sharingModel;
  if (/__c$/i.test(d.name)) return d.customSetting ? undefined : 'ReadWrite';
  return SHARING_DEFAULTS[d.name];
}

/** The master-detail field of an object whose access its parent decides. */
const masterField = (d: SObjectDescribe) => d.fields.find((f) => f.cascadeDelete && f.type === 'reference');

/** Computes the user's access to records; the lookups it needs are made once. */
export class Visibility implements RecordAccess {
  private read?: Org;
  private readonly shares = new Map<string, ReturnType<typeof sharesOf>>();
  private readonly audience = new Map<string, Audience>();
  private readonly ctx: NativeContext;
  private readonly held: Held;
  private readonly viewAllData: boolean;
  private readonly modifyAllData: boolean;

  constructor(ctx: NativeContext, held: Held) {
    this.ctx = ctx;
    this.held = held;
    this.modifyAllData = held.rows.some((s) => flag(s, 'PermissionsModifyAllData'));
    this.viewAllData = this.modifyAllData || held.rows.some((s) => flag(s, 'PermissionsViewAllData'));
  }

  private get org(): Org {
    return (this.read ??= orgOf(this.ctx));
  }

  may(d: SObjectDescribe, rec: StoredRecord, verb: 'read' | 'edit' | 'delete' | 'undelete'): boolean {
    if (verb !== 'undelete') return this.level(d, rec) >= NEEDED[verb];
    return rec.deletedBy === this.held.userId || this.modifyAllData || recordGrants(this.ctx, d, this.held).modifyAll;
  }

  /** The rows the user may read, in order. */
  readable(d: SObjectDescribe, rows: StoredRecord[]): StoredRecord[] {
    if (this.viewAllData || !modelOf(d)) return rows;
    return rows.filter((r) => this.level(d, r) >= READ);
  }

  private audienceOf(principal: string): Audience {
    let audience = this.audience.get(principal);
    if (!audience) this.audience.set(principal, (audience = audienceOf(this.org, principal)));
    return audience;
  }

  /** Whether the user is one of the users, or above one whose bosses count in the hierarchy. */
  private reaches(audience: Audience): boolean {
    if (audience.users.has(this.held.userId)) return true;
    const mine = this.org.roleOf.get(this.held.userId) ?? null;
    for (const u of audience.bosses) if (isAbove(this.org, mine, this.org.roleOf.get(u))) return true;
    return false;
  }

  /** The Id of the group, role group or all-internal-users group a sharing rule names. */
  private principalOf(who: { kind: string; name: string }): string | undefined {
    const groups = [...this.org.groups];
    if (who.kind === 'group') return groups.find(([, g]) => (g.type === 'Regular' || g.type === 'Queue') && g.developerName?.toLowerCase() === who.name.toLowerCase())?.[0];
    if (who.kind === 'allInternalUsers') return groups.find(([, g]) => g.type === 'Organization')?.[0];
    const role = this.org.roleIds.get(who.name.toLowerCase());
    const type = who.kind === 'role' ? 'Role' : who.kind === 'roleAndSubordinatesInternal' ? 'RoleAndSubordinatesInternal' : 'RoleAndSubordinates';
    return role ? groups.find(([, g]) => g.type === type && g.related === role)?.[0] : undefined;
  }

  /** What an owner-based sharing rule of source gives: records owned by the users it names go to what it is shared to. Criteria-based rules give nothing inside a test (case tests/Tst_SharingRules). */
  private ruled(d: SObjectDescribe, owner: string): { principal: string; level: Level }[] {
    const out: { principal: string; level: Level }[] = [];
    for (const rule of d.sharingRules ?? []) {
      if (rule.type !== 'owner' || !rule.from) continue;
      const from = this.principalOf(rule.from);
      const to = this.principalOf(rule.to);
      if (from && to && audienceOf(this.org, from).users.has(owner)) out.push({ principal: to, level: SHARE_LEVEL[rule.access.toLowerCase()] ?? READ });
    }
    return out;
  }

  /** The user's access to a stored record. */
  private level(d: SObjectDescribe, rec: StoredRecord, depth = 0): Level {
    if (this.modifyAllData) return ALL;
    const grants = recordGrants(this.ctx, d, this.held);
    if (grants.modifyAll) return ALL;
    let best: Level = this.viewAllData || grants.viewAll ? READ : 0;
    const model = modelOf(d);
    if (model === undefined || /__(share|history)$/i.test(d.name) || /(Share|History|Feed)$/.test(d.name)) return ALL;
    let open: Level | 'parent' = defaultLevel(model);
    // A contact with no account is private to its owner; a task or event follows the record it is about (cases tests/Tst_SharingWith).
    if (d.name === 'Contact' && !text(rec, 'AccountId')) open = 0;
    if (d.name === 'Task' || d.name === 'Event') open = this.followed(rec, depth);
    const given: Level = open === 'parent' ? this.parentLevel(d, rec, depth) : open;
    if (given > best) best = given;
    const implied = this.accountGrant(d, rec);
    if (implied > best) best = implied;
    if (best >= ALL) return best;
    const owner = text(rec, 'OwnerId');
    if (owner) {
      // The owner and those above them in the hierarchy have all of it; the members of an owning queue may edit.
      if (owner === this.held.userId) return ALL;
      const audience = this.audienceOf(owner);
      if (audience.users.has(this.held.userId)) return this.org.groups.get(owner)?.type === 'Queue' ? EDIT : ALL;
      if (this.reaches(audience)) return ALL;
    }
    let shares = this.shares.get(d.name);
    if (!shares) this.shares.set(d.name, (shares = sharesOf(this.ctx, d)));
    const shared = [...(shares.get(rec.id) ?? []), ...(owner && d.sharingRules ? this.ruled(d, owner) : [])];
    for (const s of shared) if (s.level > best && this.reaches(this.audienceOf(s.principal))) best = s.level;
    return best;
  }

  /**
   * What the share rows of a Private Account give on its Opportunities, Cases and Contacts: each row has a level for each of them (the owner row: Opportunity None,
   * Case None, Contact Edit; a manual share its own), and a user it reaches has it on the Account's children (case tests/Tst_StdImplicit).
   */
  private accountGrant(d: SObjectDescribe, rec: StoredRecord): Level {
    if (!['Opportunity', 'Case', 'Contact'].includes(d.name) || d.custom) return 0;
    const account = text(rec, 'AccountId');
    const accountType = this.ctx.sobject('Account');
    if (!account || !accountType || modelOf(accountType) !== 'Private') return 0;
    let best: Level = 0;
    for (const r of rowsNamed(this.ctx, 'AccountShare')) {
      if (text(r, 'AccountId') !== account) continue;
      const level = SHARE_LEVEL[(text(r, `${d.name}AccessLevel`) ?? 'None').toLowerCase()] ?? 0;
      const principal = text(r, 'UserOrGroupId');
      if (level > best && principal && this.reaches(this.audienceOf(principal))) best = level;
    }
    return best;
  }

  private parentLevel(d: SObjectDescribe, rec: StoredRecord, depth: number): Level {
    const field = masterField(d);
    const parent = field && depth < 8 ? orgStore(this.ctx).records.get(text(rec, field.name) ?? '') : undefined;
    if (!parent) return 0;
    const level = this.level(parent.describe, parent, depth + 1);
    // A detail of a public read/write master is anyone's to delete: its access is Controlled by Parent, which asks for edit of the master.
    return level === EDIT && modelOf(parent.describe)?.startsWith('ReadWrite') ? ALL : level;
  }

  /** The access a task or event gets from what it is about (WhatId, else WhoId); one about nothing is private. */
  private followed(rec: StoredRecord, depth: number): Level {
    const about = text(rec, 'WhatId') ?? text(rec, 'WhoId');
    const parent = about && depth < 8 ? orgStore(this.ctx).records.get(about) : undefined;
    if (!parent) return 0;
    return this.level(parent.describe, parent, depth + 1) >= READ ? EDIT : 0;
  }
}
