// What the org's own Standard User and Minimum Access profiles grant when source does not define them (case tests/Tst_ProfileObjectAccess, issue #310): their object grants, and that they grant no custom object or custom setting.

interface ObjectGrant {
  read: boolean;
  create: boolean;
  edit: boolean;
  delete: boolean;
}

export interface BuiltInProfile {
  name: string;
  objects: ReadonlyMap<string, ObjectGrant>;
  standardFields: boolean;
  gapUnlisted: boolean;
}

const grant = (ops: string): ObjectGrant => ({ read: ops.includes('r'), create: ops.includes('c'), edit: ops.includes('u'), delete: ops.includes('d') });

const SETUP_OBJECTS = ['apexclass', 'apextrigger', 'apexpage', 'flowdefinitionview', 'asyncapexjob', 'profile', 'document'];

const UNREADABLE_LOOKUP_TARGETS = ['assetwarranty', 'dandbcompany', 'externaldatasource', 'individual', 'location', 'operatinghours', 'seller'];

const MINIMUM_ACCESS: BuiltInProfile = {
  name: 'Minimum Access',
  objects: new Map<string, ObjectGrant>([
    ...SETUP_OBJECTS.map((o): [string, ObjectGrant] => [o, grant('')]),
    ['task', grant('r')],
    ['event', grant('r')],
    ['accountbrand', grant('')],
    ...UNREADABLE_LOOKUP_TARGETS.map((o): [string, ObjectGrant] => [o, grant('')]),
  ]),
  standardFields: false,
  gapUnlisted: false,
};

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
    ['accountbrand', grant('')],
  ]),
  standardFields: true,
  gapUnlisted: true,
};

const STANDARD_USER = standardLike('Standard User');

const CONTRACT_MANAGER = standardLike('Contract Manager');
const MARKETING_USER = standardLike('Marketing User');
const SOLUTION_MANAGER = standardLike('Solution Manager', [['solution', grant('rcud')]]);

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

export const OPENED_BY: ReadonlyMap<string, string> = new Map([
  ['task', 'PermissionsEditTask'],
  ['event', 'PermissionsEditEvent'],
]);

export const BUILT_IN_OBJECTS: ReadonlySet<string> = new Set([...MINIMUM_ACCESS.objects.keys(), ...STANDARD_USER.objects.keys(), ...CHATTER_EXTERNAL.objects.keys()]);

const NO_GRANTS: ReadonlySet<string> = new Set(['Force.com - Free User', 'Identity User', 'Work.com Only User']);

const PROFILES: ReadonlyMap<string, BuiltInProfile> = new Map([STANDARD_USER, CONTRACT_MANAGER, MARKETING_USER, SOLUTION_MANAGER, CHATTER_EXTERNAL].map((p) => [p.name, p]));

export function builtInProfile(name: string): BuiltInProfile | null {
  if (/^Minimum Access/i.test(name) || NO_GRANTS.has(name)) return MINIMUM_ACCESS;
  return PROFILES.get(name) ?? null;
}
