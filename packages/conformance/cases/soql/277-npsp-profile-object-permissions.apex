// The object permissions the org's own profiles list in their permission sets: which standard-user profiles read no Account, and what some profiles grant.
for (PermissionSet ps : [SELECT Profile.Name FROM PermissionSet WHERE IsOwnedByProfile = true AND Profile.UserType = 'Standard' AND Profile.Name != 'Sb_Custom' AND Id NOT IN (SELECT ParentId FROM ObjectPermissions WHERE SobjectType = 'Account' AND PermissionsRead = true) ORDER BY Profile.Name]) {
    System.debug('no account read: ' + ps.Profile.Name);
}
List<String> names = new List<String>{ 'System Administrator', 'Standard User', 'Contract Manager', 'Marketing User', 'Solution Manager', 'Standard Platform User' };
for (ObjectPermissions p : [SELECT Parent.Profile.Name, SobjectType, PermissionsRead, PermissionsCreate, PermissionsEdit, PermissionsDelete, PermissionsViewAllRecords, PermissionsModifyAllRecords FROM ObjectPermissions WHERE Parent.IsOwnedByProfile = true AND Parent.Profile.Name IN :names AND SobjectType IN ('Account', 'Contact', 'Lead', 'Case', 'Campaign') ORDER BY Parent.Profile.Name, SobjectType]) {
    System.debug(p.Parent.Profile.Name + ' ' + p.SobjectType + ' ' + p.PermissionsRead + ' ' + p.PermissionsCreate + ' ' + p.PermissionsEdit + ' ' + p.PermissionsDelete + ' ' + p.PermissionsViewAllRecords + ' ' + p.PermissionsModifyAllRecords);
}
