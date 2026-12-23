// Whether $RecordType.Name in a field's default value follows the running user's language: Sb_ValOne is `Kind One`, translated to Spanish as `Tipo Uno`.
// Observations are reported through Assert.fail so the recording carries them in the method's message.
@IsTest
private class Tst_RecordTypeDefaultLanguage {
    static String insertedAs(String alias, String language) {
        Profile p = [SELECT Id FROM Profile WHERE Name = 'System Administrator'];
        User u = new User(LastName = 'Rt' + alias, Alias = alias, Email = alias + '@example.com', Username = alias + '.rt@example.com.sbx', ProfileId = p.Id, TimeZoneSidKey = 'Europe/Copenhagen', LocaleSidKey = 'en_US', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = language);
        System.runAs(new User(Id = UserInfo.getUserId())) {
            insert u;
            insert new PermissionSetAssignment(AssigneeId = u.Id, PermissionSetId = [SELECT Id FROM PermissionSet WHERE Name = 'Sb_RecordTypeDefaults'].Id);
        }
        String out;
        System.runAs(u) {
            Schema.RecordTypeInfo info = Sb_RtVal__c.SObjectType.getDescribe().getRecordTypeInfosByDeveloperName().get('Sb_ValOne');
            Sb_RtVal__c r = new Sb_RtVal__c(Name = alias, RecordTypeId = info.getRecordTypeId());
            insert r;
            r = [SELECT Kind__c, RtName__c, RtDev__c FROM Sb_RtVal__c WHERE Id = :r.Id];
            out = 'kind ' + r.Kind__c + ', name ' + r.RtName__c + ', developer name ' + r.RtDev__c;
        }
        return out;
    }

    @IsTest static void english() {
        Assert.fail(insertedAs('rten', 'en_US'));
    }

    @IsTest static void spanish() {
        Assert.fail(insertedAs('rtes', 'es'));
    }
}
