// Observations are reported through Assert.fail so the recording carries them in the method's message.
// The UserType a user saved without one gets from the licence of its profile.
@IsTest
private class Tst_UserTypes {
    static String typeOf(String alias, String profileName) {
        Profile p = [SELECT Id FROM Profile WHERE Name = :profileName];
        User u = new User(LastName = 'Sbtype' + alias, Alias = alias, Email = alias + '@example.com', Username = alias + '.type@example.com.sbx', ProfileId = p.Id, TimeZoneSidKey = 'Europe/Copenhagen', LocaleSidKey = 'da_DK', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = 'en_US');
        insert u;
        User r = [SELECT UserType, IsActive FROM User WHERE Id = :u.Id];
        return profileName + ' -> ' + r.UserType + ' active ' + r.IsActive;
    }

    @IsTest
    static void byLicence() {
        List<String> out = new List<String>();
        for (String name : new List<String>{ 'Standard User', 'Standard Platform User', 'Chatter Free User', 'Chatter External User', 'Minimum Access - API Only Integrations', 'Identity User' }) {
            try { out.add(typeOf('sbt' + out.size(), name)); }
            catch (Exception e) { out.add(name + ' -> ' + e.getTypeName() + ' ' + e.getMessage()); }
        }
        Assert.fail(String.join(out, ' | '));
    }
}
