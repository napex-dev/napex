// The Read Only profile, which orgs made since Spring '21 do not have: what a query of it, of its permission set and of its object permissions gives.
System.debug('count ' + [SELECT COUNT() FROM Profile WHERE Name = 'Read Only']);
System.debug('file name count ' + [SELECT COUNT() FROM Profile WHERE Name = 'ReadOnly']);
System.debug('list ' + [SELECT Id FROM Profile WHERE Name = 'Read Only']);
try {
    Profile p = [SELECT Id FROM Profile WHERE Name = 'Read Only'];
    System.debug('found ' + (p != null));
} catch (Exception e) {
    System.debug(e.getTypeName() + ' ' + e.getMessage());
}
System.debug('permission sets ' + [SELECT COUNT() FROM PermissionSet WHERE Profile.Name = 'Read Only']);
System.debug('object permissions ' + [SELECT COUNT() FROM ObjectPermissions WHERE Parent.Profile.Name = 'Read Only']);
System.debug('minimum access ' + [SELECT COUNT() FROM Profile WHERE Name = 'Minimum Access - Salesforce']);
