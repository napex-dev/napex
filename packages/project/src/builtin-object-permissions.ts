// The ObjectPermissions rows of the org's own profiles, as their permission sets list them for the standard sales and service objects (case soql/277). Queries read them; access checks do not (stdlib/src/access.ts).

type Row = Record<string, string | boolean>;

/** `Object:ops` per object, ops of r(ead), c(reate), u(pdate), d(elete), v(iew all), m(odify all); Identity, Force.com - Free, Work.com Only and Minimum Access list none. */
const GRANTS: readonly [readonly string[], string][] = [
  [['Analytics Cloud Integration User'], 'Account:rv Asset:rv Campaign:rv Case:rv Contact:rv Contract:rv Lead:rv Opportunity:rv Order:rv Pricebook2:r Product2:r Solution:rv'],
  [['Analytics Cloud Security User'], 'Account:rv Asset:rv Campaign:rv Case:rv Contact:rv Contract:rv Lead:rv Opportunity:rv Order:rv Pricebook2:rv Product2:rv Solution:rv'],
  [['Authenticated Website'], 'Contract:rcud Order:rcud Pricebook2:r Product2:r'],
  [['CPQ Integration User'], 'Account:rv Asset:rcudvm Contact:rv Contract:rcudvm Opportunity:rcudvm Order:rcudvm Pricebook2:rv Product2:rv'],
  [['Company Communities User'], 'Account:rcud Asset:rcud Case:rcud Contact:rcud Product2:r'],
  [['Customer Community Plus Login User', 'Customer Community Plus User', 'Customer Portal Manager Custom'], 'Account:rcu Asset:rcu Case:rcu Contact:rcu Contract:rcud Order:rcud Pricebook2:r Product2:r Solution:r'],
  [['Customer Portal Manager Standard'], 'Account:ru Asset:rcu Case:rcu Contact:r Contract:rcud Order:rcud Pricebook2:r Product2:r Solution:r'],
  [['B2B Reordering Portal Buyer Profile', 'External Apps Login User'], 'Account:r Contact:r'],
  [['External Identity User'], 'Account:ru Asset:rcu Contact:rcu'],
  [['Force.com - App Subscription User', 'Partner App Subscription User'], 'Account:rcudvm Contact:rcudvm'],
  [['Gold Partner User', 'Partner Community Login User', 'Partner Community User'], 'Account:rcu Asset:rcu Campaign:r Case:rcu Contact:rcu Contract:rcud Lead:rcu Opportunity:rcu Order:rcud Pricebook2:r Product2:r Solution:r'],
  [['High Volume Customer Portal'], 'Account:ru Asset:rcu Case:rcu Contact:rcu Pricebook2:r Product2:r'],
  [['Customer Community Login User', 'Customer Community User', 'High Volume Customer Portal User'], 'Account:ru Asset:rcu Case:rcu Contact:rcu Contract:rcud Order:rcud Pricebook2:r Product2:r Solution:r'],
  [['Marketing User'], 'Account:rcud Asset:rcud Campaign:rcud Case:rcu Contact:rcud Contract:rcud Lead:rcud Opportunity:rcud Order:rcud Pricebook2:r Product2:r Solution:rc'],
  [['Silver Partner User'], 'Account:ru Asset:r Campaign:r Contact:r Lead:rcu Product2:r Solution:r'],
  [['Solution Manager'], 'Account:rcud Asset:rcud Campaign:r Case:rcu Contact:rcud Contract:rcud Lead:rcud Opportunity:rcud Order:rcud Pricebook2:r Product2:r Solution:rcud'],
  [['Cross Org Data Proxy User', 'Standard Platform User'], 'Account:rcud Contact:rcud'],
  [['Contract Manager', 'Standard User'], 'Account:rcud Asset:rcud Campaign:r Case:rcu Contact:rcud Contract:rcud Lead:rcud Opportunity:rcud Order:rcud Pricebook2:r Product2:r Solution:rc'],
  [['System Administrator'], 'Account:rcudvm Asset:rcudvm Campaign:rcudvm Case:rcudvm Contact:rcudvm Contract:rcudvm Lead:rcudvm Opportunity:rcudvm Order:rcudvm Pricebook2:rcudvm Product2:rcudvm Solution:rcudvm'],
  // The conformance org has no Read Only profile: it reads what the Standard User reads, as the access check takes it (stdlib/src/builtin-profiles.ts).
  [['Read Only'], 'Account:r Asset:r Campaign:r Case:r Contact:r Contract:r Lead:r Opportunity:r Order:r Pricebook2:r Product2:r Solution:r'],
];

/** The rows of the profile's permission set, without their Ids; none for a profile that lists none. */
export function builtInObjectPermissions(profile: string, parentId: string): Row[] {
  const listed = GRANTS.find(([names]) => names.includes(profile))?.[1];
  return (listed?.split(' ') ?? []).map((entry) => {
    const [object, ops] = entry.split(':') as [string, string];
    return {
      ParentId: parentId,
      SobjectType: object,
      PermissionsCreate: ops.includes('c'),
      PermissionsRead: ops.includes('r'),
      PermissionsEdit: ops.includes('u'),
      PermissionsDelete: ops.includes('d'),
      PermissionsViewAllRecords: ops.includes('v'),
      PermissionsModifyAllRecords: ops.includes('m'),
    };
  });
}
