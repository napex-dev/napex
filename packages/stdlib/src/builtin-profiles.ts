// What the org's own Standard User and Minimum Access profiles grant when source does not define them (case tests/Tst_ProfileObjectAccess, issue #310): their object grants, and that they grant no custom object or custom setting.

export interface ObjectGrant {
  read: boolean;
  create: boolean;
  edit: boolean;
  delete: boolean;
}

export interface BuiltInProfile {
  /** The profile's name, for a Gap's text. */
  name: string;
  /** The grant on each object the profile lists, by lower-case API name. An object it does not list keeps the run's usual check. */
  objects: ReadonlyMap<string, ObjectGrant>;
  /** Whether the profile reads and edits the standard fields of an object it may read and edit, as the org's Standard User does. */
  standardFields: boolean;
  /** Whether a checked standard object the profile does not list raises a Gap: the recording has no grant for it. */
  gapUnlisted: boolean;
}

const grant = (ops: string): ObjectGrant => ({ read: ops.includes('r'), create: ops.includes('c'), edit: ops.includes('u'), delete: ops.includes('d') });

/** Objects the recording shows denied to a Minimum Access user that a profile of source does not decide: setup objects, Document, and Task and Event, which it reads only. */
const SETUP_OBJECTS = ['apexclass', 'apextrigger', 'apexpage', 'flowdefinitionview', 'asyncapexjob', 'profile', 'document'];

const MINIMUM_ACCESS: BuiltInProfile = {
  name: 'Minimum Access',
  objects: new Map<string, ObjectGrant>([
    ...SETUP_OBJECTS.map((o): [string, ObjectGrant] => [o, grant('')]),
    ['task', grant('r')],
    ['event', grant('r')],
    // Not enabled in the recording org; Nebula Logger's tests show that the built-in profiles have no access to it.
    ['accountbrand', grant('')],
  ]),
  standardFields: false,
  gapUnlisted: false,
};

/** The Standard User's grants (recorded in the conformance org, which has no Quote: a standard object missing here raises a Gap for the profile), with the changes a profile makes to them. */
function standardLike(name: string, changes: [string, ObjectGrant][] = []): BuiltInProfile {
  return { ...STANDARD_USER_GRANTS, name, objects: new Map([...STANDARD_USER_GRANTS.objects, ...changes]) };
}

const STANDARD_USER_GRANTS: BuiltInProfile = {
  name: 'Standard User',
  objects: new Map<string, ObjectGrant>([
    ['account', grant('rcud')],
    ['contact', grant('rcud')],
    ['opportunity', grant('rcud')],
    ['lead', grant('rcud')],
    ['case', grant('rcu')],
    ['campaign', grant('r')],
    ['contract', grant('rcud')],
    ['order', grant('rcud')],
    ['asset', grant('rcud')],
    ['product2', grant('r')],
    ['pricebook2', grant('r')],
    ['solution', grant('rc')],
    ['document', grant('rcud')],
    ['task', grant('rcud')],
    ['event', grant('rcud')],
    ['profile', grant('r')],
    ['apexclass', grant('r')],
    ['apextrigger', grant('r')],
    ['apexpage', grant('r')],
    ['flowdefinitionview', grant('r')],
    ['asyncapexjob', grant('r')],
    // Not enabled in the recording org; Nebula Logger's tests show that the Standard User profile has no access to it.
    ['accountbrand', grant('')],
  ]),
  standardFields: true,
  gapUnlisted: true,
};

const STANDARD_USER = standardLike('Standard User');

/** Recorded: Contract Manager and Marketing User grant what the Standard User does on every object the case lists, and Solution Manager the whole of Solution (case tests/Tst_ProfileObjectAccess). */
const CONTRACT_MANAGER = standardLike('Contract Manager');
const MARKETING_USER = standardLike('Marketing User');
const SOLUTION_MANAGER = standardLike('Solution Manager', [['solution', grant('rcud')]]);

/**
 * Read Only is not recorded: the conformance org has no such profile (this org's profile list has none). It reads what the Standard User reads and changes nothing, as
 * Salesforce documents it (docs/explanation/design/principles.md); NPSP's CRLP_RecalculateBTN_TEST runs a user of it.
 */
const READ_ONLY = standardLike(
  'Read Only',
  [...STANDARD_USER_GRANTS.objects].filter(([, g]) => g.read && (g.create || g.edit || g.delete)).map(([object]): [string, ObjectGrant] => [object, grant('r')]),
);

/** Recorded in the conformance org: the Chatter External license reaches almost nothing (case tests/Tst_ProfileObjectAccess chatterExternal; fflib's security tests insert such a user). */
const CHATTER_EXTERNAL: BuiltInProfile = {
  name: 'Chatter External User',
  objects: new Map<string, ObjectGrant>([
    ...['account', 'contact', 'opportunity', 'lead', 'case', 'campaign', 'contract', 'order', 'asset', 'product2', 'pricebook2', 'solution', 'document', 'task', 'event', 'note', 'emailmessage', 'profile'].map((o): [string, ObjectGrant] => [o, grant('')]),
    ...SETUP_OBJECTS.map((o): [string, ObjectGrant] => [o, grant('')]),
    ['contentversion', grant('rcu')],
    ['attachment', grant('rcud')],
    ['user', grant('rcu')],
    ['accountbrand', grant('')],
  ]),
  standardFields: true,
  gapUnlisted: true,
};

/** The user permission of a held set that opens create, edit and delete on an object a built-in profile only reads (case tests/Tst_SharingWith: Sb_Sharing's Edit Tasks). */
export const OPENED_BY: ReadonlyMap<string, string> = new Map([
  ['task', 'PermissionsEditTask'],
  ['event', 'PermissionsEditEvent'],
]);

/** Every object some built-in profile lists, so a check can skip the others without looking up the user. */
export const BUILT_IN_OBJECTS: ReadonlySet<string> = new Set([...MINIMUM_ACCESS.objects.keys(), ...STANDARD_USER.objects.keys(), ...CHATTER_EXTERNAL.objects.keys()]);

const NO_GRANTS: ReadonlySet<string> = new Set(['Force.com - Free User', 'Identity User', 'Work.com Only User']);

const PROFILES: ReadonlyMap<string, BuiltInProfile> = new Map([STANDARD_USER, CONTRACT_MANAGER, MARKETING_USER, SOLUTION_MANAGER, READ_ONLY, CHATTER_EXTERNAL].map((p) => [p.name, p]));

/** The built-in profile of this name, or `null` for a profile the run takes from source or does not restrict. */
export function builtInProfile(name: string): BuiltInProfile | null {
  // The org lists no object permissions for these either (case soql/277).
  if (/^Minimum Access/i.test(name) || NO_GRANTS.has(name)) return MINIMUM_ACCESS;
  return PROFILES.get(name) ?? null;
}
