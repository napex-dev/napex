// UserLicense is a setup object whose rows the org has: the profile's license by name.
System.debug('licenses ' + ([SELECT COUNT() FROM UserLicense] > 0));
for (UserLicense l : [SELECT Name, LicenseDefinitionKey, Status FROM UserLicense WHERE Name = 'Salesforce']) {
    System.debug(l.Name + ' | ' + l.LicenseDefinitionKey + ' | ' + l.Status);
}
Profile p = [SELECT Name, UserLicenseId, UserLicense.Name, UserLicense.LicenseDefinitionKey FROM Profile WHERE Name = 'System Administrator'];
System.debug(p.UserLicense.Name + ' | ' + p.UserLicense.LicenseDefinitionKey + ' | ' + (p.UserLicenseId != null));
System.debug('running user ' + [SELECT Profile.UserLicense.Name FROM User WHERE Id = :UserInfo.getUserId()].Profile.UserLicense.Name);
System.debug('where ' + [SELECT COUNT() FROM User WHERE Profile.UserLicense.Name = 'Salesforce' AND Id = :UserInfo.getUserId()]);
System.debug('none ' + [SELECT COUNT() FROM User WHERE Profile.UserLicense.Name = 'No Such License']);
List<User> integrationUsers = [SELECT Id FROM User WHERE Profile.UserLicense.Name = 'Salesforce Integration' AND IsActive = TRUE LIMIT 1];
System.debug('integration users ' + integrationUsers.size());
try {
    Id missing = [SELECT Id FROM User WHERE Profile.UserLicense.Name = 'No Such License' AND IsActive = TRUE LIMIT 1].Id;
} catch (Exception e) {
    System.debug(e.getTypeName() + ': ' + e.getMessage());
}
System.debug('selects ' + [SELECT UserLicense.Name, UserLicense.MasterLabel FROM Profile WHERE Name = 'System Administrator'].UserLicense.MasterLabel);
