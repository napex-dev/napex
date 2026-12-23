@IsTest
private class Tst_UserLocale {
    @IsTest
    static void runningUser() {
        Assert.areEqual('en_US', UserInfo.getLocale());
    }

    @IsTest
    static void runAsUser() {
        Profile p = [SELECT Id FROM Profile WHERE Name = 'System Administrator'];
        User u = new User(LastName = 'Loc', Alias = 'loc', Email = 'loc@example.com', Username = 'loc' + UserInfo.getOrganizationId() + '@example.com',
            TimeZoneSidKey = 'Europe/Copenhagen', LocaleSidKey = 'da_DK', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = 'en_US', ProfileId = p.Id);
        insert u;
        System.runAs(u) {
            Assert.areEqual('da_DK', UserInfo.getLocale());
        }
        Assert.areEqual('en_US', UserInfo.getLocale());
    }
}
