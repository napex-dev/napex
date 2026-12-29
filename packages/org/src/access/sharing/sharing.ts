// Record visibility for a user who is not an administrator: which records a query returns and a save may change, from the object's default access, the owner, the role hierarchy, share rows, groups and View All / Modify All (docs/explanation/design/access.md, cases tests/Tst_Sharing, Tst_SharingWith).

import { NotImplementedError, type SObjectDescribe, type SourceLoc } from '@napex/apex-model';
import { recordGrants, type ObjectOp } from '../permissions/object-and-field-access.ts';
import { flag, type Held } from '../permissions/held-sets.ts';
import { type OrgRun, hasShareTable, rowsNamed, type StoredRecord, stringField as text } from '../../records/index.ts';
import { SHARING_DEFAULTS } from './sharing-defaults.ts';
import { Files, isFile, isFileLink } from './files.ts';
import { ALL, EDIT, type Level, READ } from './levels.ts';

export type RecordVerb = 'read' | 'edit' | 'delete' | 'transfer' | 'all' | 'undelete';

export interface RecordGrants {
  read: boolean;
  edit: boolean;
  delete: boolean;
  transfer: boolean;
  all: boolean;
}

const NEEDED = { read: READ, edit: EDIT, delete: ALL, transfer: ALL, all: ALL };

const TRANSFER_PERMISSIONS = ['PermissionsTransferAnyEntity', 'PermissionsTransferAnyLead', 'PermissionsTransferAnyCase'];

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

function orgOf(run: OrgRun): Org {
  const roleOf = new Map<string, string | null>();
  const usersOfRole = new Map<string, string[]>();
  for (const u of rowsNamed(run, 'User')) {
    const role = text(u, 'UserRoleId');
    roleOf.set(u.id, role);
    if (role) usersOfRole.set(role, [...(usersOfRole.get(role) ?? []), u.id]);
  }
  const parentOf = new Map<string, string | null>();
  const childrenOf = new Map<string, string[]>();
  for (const r of rowsNamed(run, 'UserRole')) {
    const parent = text(r, 'ParentRoleId');
    parentOf.set(r.id, parent);
    if (parent) childrenOf.set(parent, [...(childrenOf.get(parent) ?? []), r.id]);
  }
  const groups: Org['groups'] = new Map();
  for (const g of rowsNamed(run, 'Group')) groups.set(g.id, { type: text(g, 'Type') ?? 'Regular', related: text(g, 'RelatedId'), developerName: text(g, 'DeveloperName'), bosses: g.fields.get('doesincludebosses')?.value?.v !== false });
  const roleIds = new Map<string, string>();
  for (const r of rowsNamed(run, 'UserRole')) roleIds.set((text(r, 'DeveloperName') ?? '').toLowerCase(), r.id);
  const members = new Map<string, string[]>();
  for (const m of rowsNamed(run, 'GroupMember')) {
    const group = text(m, 'GroupId');
    const member = text(m, 'UserOrGroupId');
    if (group && member) members.set(group, [...(members.get(group) ?? []), member]);
  }
  return { roleOf, parentOf, usersOfRole, childrenOf, groups, members, roleIds, everyone: [...roleOf.keys()] };
}

function isAbove(org: Org, above: string | null | undefined, role: string | null | undefined): boolean {
  if (!above || !role) return false;
  for (let r = org.parentOf.get(role) ?? null, hops = 0; r && hops < 100; r = org.parentOf.get(r) ?? null, hops++) if (r === above) return true;
  return false;
}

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
      if (org.groups.has(m)) for (const u of inner.bosses) out.bosses.add(u);
    }
    if (g.bosses) for (const u of out.users) out.bosses.add(u);
  }
  return out;
}

const SHARE_LEVEL: Record<string, Level> = { read: READ, edit: EDIT, all: ALL };

function sharesOf(run: OrgRun, d: SObjectDescribe): Map<string, { principal: string; level: Level }[]> {
  const custom = /__c$/i.test(d.name);
  const stem = custom ? d.name.slice(0, -3) : d.name;
  const out = new Map<string, { principal: string; level: Level }[]>();
  if (custom && !d.sharingModel && !hasShareTable(d)) return out;
  const share = run.host.sobject(custom ? `${stem}__Share` : `${stem}Share`);
  if (!share) return out;
  const parentField = custom ? 'ParentId' : `${stem}Id`;
  const levelField = custom ? 'AccessLevel' : `${stem}AccessLevel`;
  for (const r of run.store.records.rowsOf(share)) {
    const parent = text(r, parentField);
    const principal = text(r, 'UserOrGroupId');
    if (!parent || !principal) continue;
    out.set(parent, [...(out.get(parent) ?? []), { principal, level: SHARE_LEVEL[(text(r, levelField) ?? 'Read').toLowerCase()] ?? READ }]);
  }
  return out;
}

function defaultLevel(model: string): Level | 'parent' {
  if (model === 'ReadWrite' || model === 'ReadWriteTransfer') return EDIT;
  if (model === 'FullAccess' || model === 'ControlledByCampaign') return ALL;
  if (model === 'Read' || model === 'ReadSelect') return READ;
  if (model === 'ControlledByParent') return 'parent';
  return 0;
}

export function modelOf(d: SObjectDescribe): string | undefined {
  if (d.sharingModel) return d.sharingModel;
  if (/__c$/i.test(d.name)) return d.customSetting ? undefined : 'ReadWrite';
  return SHARING_DEFAULTS[d.name];
}

const masterField = (d: SObjectDescribe) => d.fields.find((f) => f.cascadeDelete && f.type === 'reference');

export class Visibility {
  private read?: Org;
  private readonly shares = new Map<string, ReturnType<typeof sharesOf>>();
  private readonly audience = new Map<string, Audience>();
  private readonly run: OrgRun;
  private readonly loc: SourceLoc;
  private readonly held: Held;
  private readonly viewAllData: boolean;
  private readonly modifyAllData: boolean;
  private readonly files: Files;

  constructor(run: OrgRun, loc: SourceLoc, held: Held, readsObject: (d: SObjectDescribe) => boolean) {
    this.run = run;
    this.loc = loc;
    this.held = held;
    this.modifyAllData = held.rows.some((s) => flag(s, 'PermissionsModifyAllData'));
    this.viewAllData = this.modifyAllData || held.rows.some((s) => flag(s, 'PermissionsViewAllData'));
    this.files = new Files({ run, loc, userId: held.userId, sees: (rec) => this.sees(rec, readsObject) });
  }

  seesEntity(id: string): boolean {
    return this.files.seesEntity(id);
  }

  fileLevel(document: StoredRecord): Level {
    const level = this.files.level(document.describe, document);
    if (level < EDIT && this.viewAllData) throw new NotImplementedError('a change to a file by a user with View All Data who does not own it', this.loc);
    return level;
  }

  private sees(rec: StoredRecord, readsObject: (d: SObjectDescribe) => boolean): boolean {
    if (this.level(rec.describe, rec) < READ) return false;
    if (readsObject(rec.describe)) return true;
    throw new NotImplementedError(`access to a file linked to a ${rec.describe.name} the user may see and not read`, this.loc);
  }

  private get org(): Org {
    return (this.read ??= orgOf(this.run));
  }

  may(d: SObjectDescribe, rec: StoredRecord, verb: RecordVerb): boolean {
    if (verb !== 'undelete') {
      const level = this.level(d, rec);
      if (level >= NEEDED[verb]) return true;
      if (level < EDIT || modelOf(d) !== 'ReadWriteTransfer') return false;
      return verb === 'transfer' || (verb === 'delete' && d.name === 'Lead');
    }
    return rec.deletedBy === this.held.userId || this.modifyAllData || recordGrants(this.run, d, this.held).modifyAll;
  }

  grants(recordId: string, permits: (d: SObjectDescribe, op: ObjectOp) => boolean): RecordGrants {
    const held = this.run.store.records.get(recordId);
    if (!held) throw new NotImplementedError('UserRecordAccess of a record the run does not hold, for a user who is not an administrator', this.loc);
    if (isFile(held.describe) || isFileLink(held.describe)) throw new NotImplementedError(`UserRecordAccess of a ${held.describe.name}, for a user who is not an administrator`, this.loc);
    const has = (verb: RecordVerb, permission: ObjectOp) => !held.deleted && permits(held.describe, permission) && this.may(held.describe, held, verb);
    return { read: has('read', 'read'), edit: has('edit', 'edit'), delete: has('delete', 'delete'), transfer: has('transfer', 'edit'), all: has('all', 'edit') };
  }

  refusesTransfer(d: SObjectDescribe, rec: StoredRecord): boolean {
    if (this.may(d, rec, 'transfer')) return false;
    const gap = (what: string) => new NotImplementedError(`a change of owner of ${d.name} ${what}`, this.loc);
    if (d.name === 'Task' || d.name === 'Event') throw gap('by a user who does not own it');
    if (this.org.groups.get(text(rec, 'OwnerId') ?? '')?.type === 'Queue') throw gap('that a queue owns');
    if (this.held.rows.some((s) => TRANSFER_PERMISSIONS.some((p) => flag(s, p)))) throw gap('by a user with a transfer permission');
    if (modelOf(d) !== 'ReadWrite') throw gap(`with the default access ${modelOf(d)}, by a user with edit access only`);
    return true;
  }

  readable(d: SObjectDescribe, rows: StoredRecord[]): StoredRecord[] {
    if (this.viewAllData) return rows;
    if (isFileLink(d)) return rows.filter((r) => this.files.seesLink(r));
    if (!modelOf(d) && !isFile(d)) return rows;
    return rows.filter((r) => this.level(d, r) >= READ);
  }

  private audienceOf(principal: string): Audience {
    let audience = this.audience.get(principal);
    if (!audience) this.audience.set(principal, (audience = audienceOf(this.org, principal)));
    return audience;
  }

  private reaches(audience: Audience): boolean {
    if (audience.users.has(this.held.userId)) return true;
    const mine = this.org.roleOf.get(this.held.userId) ?? null;
    for (const u of audience.bosses) if (isAbove(this.org, mine, this.org.roleOf.get(u))) return true;
    return false;
  }

  private principalOf(who: { kind: string; name: string }): string | undefined {
    const groups = [...this.org.groups];
    if (who.kind === 'group') return groups.find(([, g]) => (g.type === 'Regular' || g.type === 'Queue') && g.developerName?.toLowerCase() === who.name.toLowerCase())?.[0];
    if (who.kind === 'allInternalUsers') return groups.find(([, g]) => g.type === 'Organization')?.[0];
    const role = this.org.roleIds.get(who.name.toLowerCase());
    const type = who.kind === 'role' ? 'Role' : who.kind === 'roleAndSubordinatesInternal' ? 'RoleAndSubordinatesInternal' : 'RoleAndSubordinates';
    return role ? groups.find(([, g]) => g.type === type && g.related === role)?.[0] : undefined;
  }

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

  private level(d: SObjectDescribe, rec: StoredRecord, depth = 0): Level {
    if (this.modifyAllData) return ALL;
    if (isFile(d)) return Math.max(this.viewAllData ? READ : 0, this.files.level(d, rec)) as Level;
    const grants = recordGrants(this.run, d, this.held);
    if (grants.modifyAll) return ALL;
    let best: Level = this.viewAllData || grants.viewAll ? READ : 0;
    const model = modelOf(d);
    if (model === undefined || /__(share|history)$/i.test(d.name) || /(Share|History|Feed)$/.test(d.name)) return ALL;
    let open: Level | 'parent' = defaultLevel(model);
    if (d.name === 'Contact' && !text(rec, 'AccountId')) open = 0;
    if (d.name === 'Task' || d.name === 'Event') open = this.followed(rec, depth);
    const given: Level = open === 'parent' ? this.parentLevel(d, rec, depth) : open;
    if (given > best) best = given;
    const implied = this.accountGrant(d, rec);
    if (implied > best) best = implied;
    if (best >= ALL) return best;
    const owner = text(rec, 'OwnerId');
    if (owner) {
      if (owner === this.held.userId) return ALL;
      const audience = this.audienceOf(owner);
      if (audience.users.has(this.held.userId)) return this.org.groups.get(owner)?.type === 'Queue' ? EDIT : ALL;
      if (this.reaches(audience)) return ALL;
    }
    let shares = this.shares.get(d.name);
    if (!shares) this.shares.set(d.name, (shares = sharesOf(this.run, d)));
    const shared = [...(shares.get(rec.id) ?? []), ...(owner && d.sharingRules ? this.ruled(d, owner) : [])];
    for (const s of shared) if (s.level > best && this.reaches(this.audienceOf(s.principal))) best = s.level;
    return best;
  }

  private accountGrant(d: SObjectDescribe, rec: StoredRecord): Level {
    if (!['Opportunity', 'Case', 'Contact'].includes(d.name) || d.custom) return 0;
    const account = text(rec, 'AccountId');
    const accountType = this.run.host.sobject('Account');
    if (!account || !accountType || modelOf(accountType) !== 'Private') return 0;
    let best: Level = 0;
    for (const r of rowsNamed(this.run, 'AccountShare')) {
      if (text(r, 'AccountId') !== account) continue;
      const level = SHARE_LEVEL[(text(r, `${d.name}AccessLevel`) ?? 'None').toLowerCase()] ?? 0;
      const principal = text(r, 'UserOrGroupId');
      if (level > best && principal && this.reaches(this.audienceOf(principal))) best = level;
    }
    return best;
  }

  private parentLevel(d: SObjectDescribe, rec: StoredRecord, depth: number): Level {
    const field = masterField(d);
    const parent = field && depth < 8 ? this.run.store.records.get(text(rec, field.name) ?? '') : undefined;
    if (!parent) return 0;
    const level = this.level(parent.describe, parent, depth + 1);
    return level === EDIT && modelOf(parent.describe)?.startsWith('ReadWrite') ? ALL : level;
  }

  private followed(rec: StoredRecord, depth: number): Level {
    const about = text(rec, 'WhatId') ?? text(rec, 'WhoId');
    const parent = about && depth < 8 ? this.run.store.records.get(about) : undefined;
    if (!parent) return 0;
    return this.level(parent.describe, parent, depth + 1) >= READ ? EDIT : 0;
  }
}
