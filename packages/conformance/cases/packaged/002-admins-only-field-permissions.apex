// variant: packaged-admins
// The FieldPermissions rows an install for admins only leaves each profile on the fields of the base packages of NPSP: plain, formula, roll-up, master-detail, checkbox and custom setting fields.
List<String> fields = new List<String>{
    'npe03__Recurring_Donation__c.npe03__Installment_Period__c',
    'npe03__Recurring_Donation__c.npe03__Total__c',
    'npe01__OppPayment__c.npe01__Opportunity__c',
    'Contact.npe01__Private__c',
    'Opportunity.npe01__Payments_Made__c',
    'npe01__Contacts_And_Orgs_Settings__c.npe01__DISABLE_IndividualAccounts_trigger__c'
};
List<String> profiles = new List<String>{'System Administrator', 'Standard User', 'Minimum Access - Salesforce'};
Map<String, String> found = new Map<String, String>();
for (FieldPermissions p : [SELECT Field, SobjectType, PermissionsRead, PermissionsEdit, Parent.Profile.Name, Parent.IsOwnedByProfile FROM FieldPermissions WHERE Field IN :fields AND Parent.Profile.Name IN :profiles AND Parent.IsOwnedByProfile = true]) {
    found.put(p.Field + ' ' + p.Parent.Profile.Name, p.SobjectType + ' ' + p.PermissionsRead + ' ' + p.PermissionsEdit);
}
Integer profileSets = [SELECT COUNT() FROM PermissionSet WHERE IsOwnedByProfile = true];
for (String field : fields) {
    for (String profile : profiles) System.debug(field + ' | ' + profile + ' | ' + found.get(field + ' ' + profile));
    Integer rows = [SELECT COUNT() FROM FieldPermissions WHERE Field = :field AND Parent.IsOwnedByProfile = true];
    System.debug(field + ' every profile ' + (rows == profileSets) + ' no profile ' + (rows == 0));
}
for (String profile : new List<String>{'Contract Manager', 'Marketing User', 'Solution Manager', 'Standard Platform User', 'Identity User', 'Minimum Access - API Only Integrations', 'Chatter Free User', 'Chatter External User', 'Customer Community User', 'Customer Community Plus User', 'Partner Community User', 'Authenticated Website', 'Work.com Only User', 'Force.com - Free User'}) {
    System.debug(profile + ' ' + [SELECT COUNT() FROM FieldPermissions WHERE Field = 'Contact.npe01__Private__c' AND Parent.Profile.Name = :profile AND Parent.IsOwnedByProfile = true]);
}
for (String profile : new List<String>{'System Administrator', 'Analytics Cloud Integration User', 'Standard User', 'Minimum Access - Salesforce'}) {
    Map<String, String> objects = new Map<String, String>();
    for (ObjectPermissions o : [SELECT SobjectType, PermissionsRead, PermissionsCreate, PermissionsEdit, PermissionsDelete, PermissionsViewAllRecords, PermissionsModifyAllRecords FROM ObjectPermissions WHERE SobjectType IN ('npe03__Recurring_Donation__c', 'npe01__OppPayment__c', 'npe01__Contacts_And_Orgs_Settings__c') AND Parent.Profile.Name = :profile AND Parent.IsOwnedByProfile = true]) {
        objects.put(o.SobjectType, o.PermissionsRead + ' ' + o.PermissionsCreate + ' ' + o.PermissionsEdit + ' ' + o.PermissionsDelete + ' ' + o.PermissionsViewAllRecords + ' ' + o.PermissionsModifyAllRecords);
    }
    for (String name : new List<String>{'npe03__Recurring_Donation__c', 'npe01__OppPayment__c', 'npe01__Contacts_And_Orgs_Settings__c'}) System.debug(profile + ' | ' + name + ' | ' + objects.get(name));
}
