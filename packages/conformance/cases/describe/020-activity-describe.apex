// A child relationship may name a child that the global describe lacks (the Activity pseudo-object); its describe is still readable.
Map<String, Schema.SObjectType> g = Schema.getGlobalDescribe();
System.debug('global has activity ' + g.containsKey('activity'));
List<String> found = new List<String>();
for (Schema.ChildRelationship child : Account.SObjectType.getDescribe().getChildRelationships()) {
    if (child.getRelationshipName() == null) continue;
    Schema.SObjectType ct = child.getChildSObject();
    if (!g.containsKey(String.valueOf(ct).toLowerCase())) found.add(child.getRelationshipName() + ' -> ' + ct);
}
found.sort();
for (String s : found) System.debug('not in global ' + s);
for (Schema.ChildRelationship child : Account.SObjectType.getDescribe().getChildRelationships()) {
    if (child.getRelationshipName() == 'ActivityHistories' || child.getRelationshipName() == 'OpenActivities') {
        Schema.DescribeSObjectResult d = child.getChildSObject().getDescribe();
        System.debug(child.getRelationshipName() + ' name ' + d.getName());
        System.debug(child.getRelationshipName() + ' label ' + d.getLabel());
        System.debug(child.getRelationshipName() + ' queryable ' + d.isQueryable());
        System.debug(child.getRelationshipName() + ' deprecated ' + d.isDeprecatedAndHidden());
        System.debug(child.getRelationshipName() + ' custom ' + d.isCustom());
        System.debug(child.getRelationshipName() + ' prefix ' + d.getKeyPrefix());
        System.debug(child.getRelationshipName() + ' field count ' + d.fields.getMap().size());
    }
}
