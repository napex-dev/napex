// A lookup field declared on Activity gives its parent a child relationship; it names the child, and the child's describe must be readable.
for (Schema.ChildRelationship child : Account.SObjectType.getDescribe().getChildRelationships()) {
    if (child.getRelationshipName() == null || !child.getRelationshipName().startsWith('Sb_Act')) continue;
    System.debug('rel ' + child.getRelationshipName());
    System.debug('child ' + child.getChildSObject());
    System.debug('field ' + child.getField());
    System.debug('cascade ' + child.isCascadeDelete());
    Schema.DescribeSObjectResult d = child.getChildSObject().getDescribe();
    System.debug('name ' + d.getName());
    System.debug('label ' + d.getLabel());
    System.debug('queryable ' + d.isQueryable());
    System.debug('prefix ' + d.getKeyPrefix());
    System.debug('custom ' + d.isCustom());
    Map<String, Schema.SObjectField> fs = d.fields.getMap();
    System.debug('has Id ' + fs.containsKey('id'));
    System.debug('has Sb_Account__c ' + fs.containsKey('sb_account__c'));
    System.debug('Sb_Account__c type ' + fs.get('sb_account__c').getDescribe().getType());
    System.debug('Sb_Account__c refs ' + fs.get('sb_account__c').getDescribe().getReferenceTo());
}
