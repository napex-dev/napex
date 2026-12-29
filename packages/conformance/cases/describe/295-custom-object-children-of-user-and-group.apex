// User and Group list the system fields and the shares of custom objects among their children; a custom setting gives none.
for (Schema.SObjectType parent : new List<Schema.SObjectType>{ User.SObjectType, Group.SObjectType }) {
    List<String> found = new List<String>();
    for (Schema.ChildRelationship c : parent.getDescribe().getChildRelationships()) {
        String child = String.valueOf(c.getChildSObject());
        if (new Set<String>{ 'Sb_Parent__c', 'Sb_Parent__Share', 'Sb_Child__c', 'Sb_Hier__c', 'Sb_List__c', 'Sb_Event__e' }.contains(child)) {
            found.add(child + '.' + c.getField() + ':' + c.getRelationshipName() + ' ' + c.isCascadeDelete());
        }
    }
    found.sort();
    System.debug(parent);
    for (String line : found) { System.debug(line); }
}
