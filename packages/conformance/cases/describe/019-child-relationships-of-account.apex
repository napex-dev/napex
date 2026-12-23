// The full list depends on the org's features (a change event, a finance object), so the case reads the relationships a standard org always has.
Map<String, Schema.ChildRelationship> byName = new Map<String, Schema.ChildRelationship>();
Integer unnamed = 0;
for (Schema.ChildRelationship child : Account.SObjectType.getDescribe().getChildRelationships()) {
    if (child.getRelationshipName() == null) unnamed++; else byName.put(child.getRelationshipName(), child);
}
System.debug('named > 50 ' + (byName.size() > 50));
System.debug('unnamed > 0 ' + (unnamed > 0));
for (String name : new List<String>{ 'Contacts', 'Opportunities', 'Orders', 'Cases', 'Notes', 'Attachments', 'ChildAccounts' }) {
    Schema.ChildRelationship child = byName.get(name);
    System.debug(name + ' ' + (child == null ? 'none' : child.getChildSObject() + '.' + child.getField() + ' cascade ' + child.isCascadeDelete() + ' restricted ' + child.isRestrictedDelete() + ' deprecated ' + child.isDeprecatedAndHidden()));
}
System.debug('Contacts child label ' + byName.get('Contacts').getChildSObject().getDescribe().getLabel());
System.debug('Contacts field label ' + byName.get('Contacts').getField().getDescribe().getLabel());
System.debug('same size twice ' + (Account.SObjectType.getDescribe().getChildRelationships().size() == Account.SObjectType.getDescribe().getChildRelationships().size()));
