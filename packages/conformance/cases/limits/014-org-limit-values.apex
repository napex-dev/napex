// Values an org keeps changing or that depend on its data are left out.
Set<String> skip = new Set<String>{ 'DailyApiRequests', 'PermissionSets', 'ContentPublicationLimit' };
for (OrgLimit l : OrgLimits.getAll()) {
    if (!skip.contains(l.getName())) System.debug(l.getName() + ' value=' + l.getValue());
}
Map<String, OrgLimit> m = OrgLimits.getMap();
System.debug('single=' + m.get('SingleEmail').getValue() + ' of ' + m.get('SingleEmail').getLimit());
