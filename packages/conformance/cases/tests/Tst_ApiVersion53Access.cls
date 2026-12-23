// A test class of API 53 with no sharing declaration: what its own statements, and the classes it calls, may read and write inside runAs (cases tests/Tst_ApiVersionAccess).
// Observations are reported through Assert.fail so the recording carries them in the method's message.
@IsTest
private class Tst_ApiVersion53Access {
    @IsTest
    static void ownStatements() {
        Sb_Parent__c parent = new Sb_Parent__c(Name = 'seeded', State__c = 'Open');
        insert parent;
        insert new Sb_Private__c(Name = 'hidden');
        Profile p = [SELECT Id FROM Profile WHERE Name = 'Minimum Access - Salesforce'];
        User u = new User(LastName = 'Api', Alias = 'sbapi7', Email = 'sbapi7@example.com', Username = 'sbapi7.api@example.com.sbx', ProfileId = p.Id, TimeZoneSidKey = 'GMT', LocaleSidKey = 'en_US', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = 'en_US');
        System.runAs(new User(Id = UserInfo.getUserId())) { insert u; }
        List<String> out = new List<String>();
        System.runAs(u) {
            try { out.add('1 query ' + [SELECT State__c FROM Sb_Parent__c WHERE Id = :parent.Id].size()); } catch (Exception e) { out.add('1 ' + e.getTypeName()); }
            try { insert new Sb_Parent__c(Name = 'made'); out.add('2 insert ok'); } catch (Exception e) { out.add('2 ' + e.getTypeName()); }
            try { out.add('3 records ' + [SELECT COUNT() FROM Sb_Private__c]); } catch (Exception e) { out.add('3 ' + e.getTypeName()); }
            try { out.add('4 called: ' + Sb_Api53.sharing()); } catch (Exception e) { out.add('4 ' + e.getTypeName()); }
            try { out.add('5 user mode ' + [SELECT State__c FROM Sb_Parent__c WITH USER_MODE].size()); } catch (Exception e) { out.add('5 ' + e.getTypeName()); }
        }
        Assert.fail(String.join(out, ' | '));
    }
}
