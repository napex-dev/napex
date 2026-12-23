// The limits whose value the org counts from its data and traffic (DailyApiRequests, PermissionSets, ContentPublicationLimit):
// the value is never negative and never above the limit; the number itself differs between orgs and runs.
for (String name : new List<String>{ 'DailyApiRequests', 'PermissionSets', 'ContentPublicationLimit' }) {
    OrgLimit l = OrgLimits.getMap().get(name);
    System.debug(name + ' limit=' + l.getLimit());
    System.debug(name + ' value>=0 ' + (l.getValue() >= 0));
    System.debug(name + ' value<=limit ' + (l.getValue() <= l.getLimit()));
}
