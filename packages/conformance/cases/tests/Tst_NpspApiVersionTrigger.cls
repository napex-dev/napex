// The access a trigger of API 66 runs its own statements with, inside runAs of a user with no access (triggers Sb_Api66Trg).
// Observations are reported through Assert.fail so the recording carries them in the method's message.
@IsTest
private class Tst_NpspApiVersionTrigger {
    @IsTest
    static void noAccessAt66() {
        insert new Sb_Parent__c(Name = 'sb seeded', State__c = 'Open');
        insert new Sb_Private__c(Name = 'sb hidden');
        Profile p = [SELECT Id FROM Profile WHERE Name = 'Minimum Access - Salesforce'];
        User u = new User(LastName = 'ApiTrg', Alias = 'sbapit', Email = 'sbapit@example.com', Username = 'sbapit.api@example.com.sbx', ProfileId = p.Id, TimeZoneSidKey = 'GMT', LocaleSidKey = 'en_US', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = 'en_US');
        System.runAs(new User(Id = UserInfo.getUserId())) { insert u; }
        String out;
        System.runAs(u) {
            Database.SaveResult r = Database.insert(new Sb_Parent__c(Name = 'sb api trigger'), false, AccessLevel.SYSTEM_MODE);
            out = r.isSuccess() ? 'saved' : r.getErrors()[0].getMessage();
        }
        Assert.fail(out);
    }
}
