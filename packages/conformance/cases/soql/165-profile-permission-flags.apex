// The profiles that hold the administrator permissions: EDA finds the System Administrator profile by them.
for (Profile p : [SELECT Name FROM Profile WHERE UserType = 'Standard' AND PermissionsCustomizeApplication = true ORDER BY CreatedDate ASC LIMIT 5]) System.debug('customize ' + p.Name);
for (Profile p : [SELECT Name FROM Profile WHERE PermissionsModifyAllData = true ORDER BY Name]) System.debug('modify all ' + p.Name);
Profile admin = [SELECT Name, PermissionsCustomizeApplication, PermissionsModifyAllData FROM Profile WHERE Name = 'System Administrator'];
System.debug(admin.PermissionsCustomizeApplication + ' ' + admin.PermissionsModifyAllData);
