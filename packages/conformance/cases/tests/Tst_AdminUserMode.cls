// A System Administrator user with no permission set (the conformance user has Sb_Conformance, so it is not used), in user mode: queries, DML and Security.stripInaccessible
// on a custom object and custom field the profile has no explicit permission for (Sb_Flow__c, Note__c) and on standard objects (Account, Contact).
// Observations are reported through Assert.fail so the recording carries them in the method's message.
@IsTest
private class Tst_AdminUserMode {
    static User admin(String alias) {
        Profile p = [SELECT Id FROM Profile WHERE Name = 'System Administrator'];
        User u = new User(LastName = 'Adm', Alias = alias, Email = alias + '@example.com', Username = alias + '.adm@example.com.sbx', ProfileId = p.Id, TimeZoneSidKey = 'Europe/Copenhagen', LocaleSidKey = 'da_DK', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = 'en_US');
        System.runAs(new User(Id = UserInfo.getUserId())) { insert u; }
        return u;
    }

    static String brief(Exception e) { return e.getTypeName() + ' ' + e.getMessage().replaceAll('[a-zA-Z0-9]{15,18}', '<id>'); }

    @IsTest
    static void customObject() {
        Sb_Flow__c seeded = new Sb_Flow__c(Name = 'seed', Note__c = 'n');
        insert seeded;
        User u = admin('sad1');
        List<String> out = new List<String>();
        System.runAs(u) {
            out.add('0 sets ' + [SELECT COUNT() FROM PermissionSetAssignment WHERE AssigneeId = :u.Id AND PermissionSet.IsOwnedByProfile = false]);
            try { out.add('1 query ' + [SELECT Id, Name FROM Sb_Flow__c WITH USER_MODE].size()); } catch (Exception e) { out.add('1 query ' + brief(e)); }
            try { out.add('2 query field ' + [SELECT Id, Note__c FROM Sb_Flow__c WITH USER_MODE].size()); } catch (Exception e) { out.add('2 query field ' + brief(e)); }
            try { out.add('3 database query ' + Database.query('SELECT Id, Note__c FROM Sb_Flow__c', AccessLevel.USER_MODE).size()); } catch (Exception e) { out.add('3 database query ' + brief(e)); }
            try { out.add('4 system mode ' + [SELECT Id, Note__c FROM Sb_Flow__c WITH SYSTEM_MODE].size()); } catch (Exception e) { out.add('4 system mode ' + brief(e)); }
            try { insert as user new Sb_Flow__c(Name = 'a', Note__c = 'x'); out.add('5 insert ok'); } catch (Exception e) { out.add('5 insert ' + brief(e)); }
            try { insert as user new Sb_Flow__c(Name = 'b'); out.add('6 insert name only ok'); } catch (Exception e) { out.add('6 insert name only ' + brief(e)); }
            try { update as user new Sb_Flow__c(Id = seeded.Id, Note__c = 'y'); out.add('7 update ok'); } catch (Exception e) { out.add('7 update ' + brief(e)); }
            try { delete as user new Sb_Flow__c(Id = seeded.Id); out.add('8 delete ok'); } catch (Exception e) { out.add('8 delete ' + brief(e)); }
            try {
                SObjectAccessDecision d = Security.stripInaccessible(AccessType.READABLE, new List<Sb_Flow__c>{ seeded });
                out.add('9 strip readable ' + d.getRecords().size() + ' removed ' + d.getRemovedFields());
            } catch (Exception e) { out.add('9 strip readable ' + brief(e)); }
            try {
                SObjectAccessDecision d = Security.stripInaccessible(AccessType.CREATABLE, new List<Sb_Flow__c>{ new Sb_Flow__c(Name = 'c', Note__c = 'z') });
                out.add('10 strip creatable ' + d.getRecords().size() + ' removed ' + d.getRemovedFields());
            } catch (Exception e) { out.add('10 strip creatable ' + brief(e)); }
            try { out.add('12 plain query ' + [SELECT Id, Note__c FROM Sb_Flow__c].size()); } catch (Exception e) { out.add('12 plain query ' + brief(e)); }
            try { insert new Sb_Flow__c(Name = 'd', Note__c = 'x'); out.add('13 plain insert ok'); } catch (Exception e) { out.add('13 plain insert ' + brief(e)); }
            out.add('11 describe ' + Sb_Flow__c.SObjectType.getDescribe().isAccessible() + ' ' + Sb_Flow__c.SObjectType.getDescribe().isCreateable() + ' note ' + Sb_Flow__c.Note__c.getDescribe().isAccessible() + ' ' + Sb_Flow__c.Note__c.getDescribe().isUpdateable());
        }
        Assert.fail(String.join(out, ' | '));
    }

    @IsTest
    static void standardObject() {
        Account a = new Account(Name = 'one', Phone = '555', Industry = 'Banking');
        insert a;
        User u = admin('sad2');
        List<String> out = new List<String>();
        System.runAs(u) {
            try { out.add('1 query ' + [SELECT Id, Name, Phone, Industry FROM Account WITH USER_MODE].size()); } catch (Exception e) { out.add('1 query ' + brief(e)); }
            try { out.add('2 database query ' + Database.query('SELECT Id, Name, Phone FROM Account', AccessLevel.USER_MODE).size()); } catch (Exception e) { out.add('2 database query ' + brief(e)); }
            try { insert as user new Account(Name = 'new', Phone = '1', Industry = 'Banking'); out.add('3 insert ok'); } catch (Exception e) { out.add('3 insert ' + brief(e)); }
            try { update as user new Account(Id = a.Id, Phone = '2'); out.add('4 update ok'); } catch (Exception e) { out.add('4 update ' + brief(e)); }
            try { delete as user new Account(Id = a.Id); out.add('5 delete ok'); } catch (Exception e) { out.add('5 delete ' + brief(e)); }
            try { insert as user new Contact(LastName = 'c'); out.add('6 contact insert ok'); } catch (Exception e) { out.add('6 contact insert ' + brief(e)); }
            try { out.add('7 contact query ' + [SELECT Id, LastName, Email FROM Contact WITH USER_MODE].size()); } catch (Exception e) { out.add('7 contact query ' + brief(e)); }
            try {
                SObjectAccessDecision d = Security.stripInaccessible(AccessType.READABLE, new List<Account>{ new Account(Name = 'q', Phone = '3', Industry = 'Banking') });
                out.add('8 strip readable ' + d.getRecords().size() + ' removed ' + d.getRemovedFields());
            } catch (Exception e) { out.add('8 strip readable ' + brief(e)); }
            try {
                SObjectAccessDecision d = Security.stripInaccessible(AccessType.UPDATABLE, new List<Account>{ new Account(Id = a.Id, Phone = '3', Industry = 'Banking') });
                out.add('9 strip updatable ' + d.getRecords().size() + ' removed ' + d.getRemovedFields());
            } catch (Exception e) { out.add('9 strip updatable ' + brief(e)); }
            out.add('10 describe ' + Account.SObjectType.getDescribe().isAccessible() + ' ' + Account.SObjectType.getDescribe().isCreateable() + ' phone ' + Account.Phone.getDescribe().isAccessible() + ' industry ' + Account.Industry.getDescribe().isUpdateable());
        }
        Assert.fail(String.join(out, ' | '));
    }
}
