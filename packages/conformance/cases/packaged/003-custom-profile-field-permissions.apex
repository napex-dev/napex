// variant: packaged
// The rows of custom profiles deployed from source after the install: one that names no license, one of the Salesforce license and one of Customer Community.
for (String profile : new List<String>{'Sb_NoLicense', 'Sb_Licensed', 'Sb_Community'}) {
    System.debug(profile + ' ' + [SELECT Profile.UserLicense.Name FROM PermissionSet WHERE Profile.Name = :profile AND IsOwnedByProfile = true].size());
    Map<String, String> found = new Map<String, String>();
    for (FieldPermissions p : [SELECT Field, PermissionsRead, PermissionsEdit FROM FieldPermissions WHERE Field IN ('Contact.npe01__Private__c', 'npe03__Recurring_Donation__c.npe03__Total__c') AND Parent.Profile.Name = :profile AND Parent.IsOwnedByProfile = true]) {
        found.put(p.Field, p.PermissionsRead + ' ' + p.PermissionsEdit);
    }
    System.debug(profile + ' ' + found.get('Contact.npe01__Private__c') + ' | ' + found.get('npe03__Recurring_Donation__c.npe03__Total__c'));
}
