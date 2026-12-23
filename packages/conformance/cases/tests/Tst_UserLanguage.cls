@IsTest
private class Tst_UserLanguage {
    @IsTest
    static void runningUser() {
        Assert.areEqual('en_US', UserInfo.getLanguage());
    }

    @IsTest
    static void runAsUser() {
        Profile p = [SELECT Id FROM Profile WHERE Name = 'System Administrator'];
        User u = new User(LastName = 'Lang', Alias = 'lang', Email = 'lang@example.com', Username = 'lang' + UserInfo.getOrganizationId() + '@example.com',
            TimeZoneSidKey = 'Europe/Copenhagen', LocaleSidKey = 'da_DK', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = 'fr', ProfileId = p.Id);
        insert u;
        System.runAs(u) {
            Assert.areEqual('fr', UserInfo.getLanguage());
        }
        Assert.areEqual('en_US', UserInfo.getLanguage());
    }
}
