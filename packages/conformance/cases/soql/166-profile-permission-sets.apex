// Every profile has a permission set of its own, and a user is assigned the one of their profile: EDA asks the permission sets of the running user for the administrator permission.
List<PermissionSetAssignment> mine = [SELECT PermissionSet.IsOwnedByProfile, PermissionSet.Profile.Name, PermissionSet.PermissionsCustomizeApplication, PermissionSet.PermissionsModifyAllData, PermissionSet.Type, PermissionSet.IsCustom FROM PermissionSetAssignment WHERE AssigneeId = :UserInfo.getUserId() AND PermissionSet.IsOwnedByProfile = true];
System.debug('mine ' + mine.size());
for (PermissionSetAssignment a : mine) System.debug(a.PermissionSet.Profile.Name + ' customize ' + a.PermissionSet.PermissionsCustomizeApplication + ' modify ' + a.PermissionSet.PermissionsModifyAllData + ' type ' + a.PermissionSet.Type + ' custom ' + a.PermissionSet.IsCustom);
System.debug('owned by profile ' + (([SELECT COUNT() FROM PermissionSet WHERE IsOwnedByProfile = true]) > 30));
System.debug('with customize ' + [SELECT Profile.Name FROM PermissionSet WHERE IsOwnedByProfile = true AND PermissionsCustomizeApplication = true ORDER BY Profile.Name].size());
Set<Id> ids = new Set<Id>();
for (PermissionSetAssignment a : [SELECT PermissionSetId FROM PermissionSetAssignment WHERE AssigneeId = :UserInfo.getUserId()]) ids.add(a.PermissionSetId);
System.debug('customize among mine ' + [SELECT COUNT() FROM PermissionSet WHERE Id IN :ids AND PermissionsCustomizeApplication = true]);
