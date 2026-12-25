// The record types of a user of a profile the source does not state (Standard Platform User), and of a System Administrator: one who assigns a permission set that grants a record type (before and after first looking), and another one who holds none of the running user's sets.
// Observations are reported through Assert.fail.
@IsTest
private class Tst_GrantedRecordType {
    static User mk(String alias, String profileName) {
        Profile p = [SELECT Id FROM Profile WHERE Name = :profileName];
        User u = new User(LastName = 'Grt', Alias = alias, Email = alias + '@example.com', Username = alias + '.grt@example.com.sbx', ProfileId = p.Id, TimeZoneSidKey = 'Europe/Copenhagen', LocaleSidKey = 'da_DK', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = 'en_US');
        System.runAs(new User(Id = UserInfo.getUserId())) { insert u; }
        return u;
    }

    static void grant(Id userId) {
        System.runAs(new User(Id = UserInfo.getUserId())) {
            insert new PermissionSetAssignment(AssigneeId = userId, PermissionSetId = [SELECT Id FROM PermissionSet WHERE Name = 'Sb_RecordTypeGrant'].Id);
        }
    }

    static String typesOf(Schema.SObjectType type) {
        List<String> out = new List<String>();
        for (Schema.RecordTypeInfo i : type.getDescribe().getRecordTypeInfos()) out.add(i.getDeveloperName() + ' available ' + i.isAvailable() + ' default ' + i.isDefaultRecordTypeMapping());
        out.sort();
        return String.join(out, ' | ');
    }

    static String insertBare() {
        try {
            Sb_RtBare__c r = new Sb_RtBare__c();
            insert r;
            return 'inserted ' + [SELECT RecordType.DeveloperName FROM Sb_RtBare__c WHERE Id = :r.Id].RecordType?.DeveloperName;
        } catch (Exception e) { return e.getTypeName() + ' ' + e.getMessage(); }
    }

    static String observe() {
        return typesOf(Sb_RtBare__c.SObjectType) + ' | ' + insertBare();
    }

    @IsTest static void platformUser() {
        User u = mk('grta', 'Standard Platform User');
        String s;
        System.runAs(u) { s = typesOf(Sb_RtDef__c.SObjectType) + ' | ' + typesOf(Sb_RtStrict__c.SObjectType); }
        Assert.fail(s);
    }

    @IsTest static void platformUserWithSet() {
        User u = mk('grtb', 'Standard Platform User');
        grant(u.Id);
        String s;
        System.runAs(u) { s = observe(); }
        Assert.fail(s);
    }

    @IsTest static void administratorAssigns() {
        String before = typesOf(Sb_RtBare__c.SObjectType);
        grant(UserInfo.getUserId());
        Assert.fail(before + ' || ' + observe());
    }

    @IsTest static void administratorAssignsFirst() {
        grant(UserInfo.getUserId());
        Assert.fail(observe());
    }

    @IsTest static void anotherAdministrator() {
        User u = mk('grtc', 'System Administrator');
        String s;
        System.runAs(u) { s = typesOf(Sb_RtVal__c.SObjectType); }
        Assert.fail(typesOf(Sb_RtVal__c.SObjectType) + ' || ' + s);
    }
}
