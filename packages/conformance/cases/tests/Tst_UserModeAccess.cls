// Observations are reported through Assert.fail so the recording carries them in the method's message.
@IsTest
private class Tst_UserModeAccess {
    static User minimumAccessUser(String alias) {
        Profile p = [SELECT Id FROM Profile WHERE Name = 'Minimum Access - Salesforce'];
        User u = new User(LastName = 'NoAccess', Alias = alias, Email = alias + '@example.com', Username = alias + '.access@example.com.sbx', ProfileId = p.Id, TimeZoneSidKey = 'Europe/Copenhagen', LocaleSidKey = 'da_DK', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = 'en_US');
        insert u;
        return u;
    }

    @IsTest
    static void noObjectAccess() {
        insert new Sb_Parent__c(Name = 'visible-to-admin');
        User u = minimumAccessUser('sbna1');
        List<String> out = new List<String>();
        System.runAs(u) {
            try { out.add('1 user mode ' + [SELECT COUNT() FROM Sb_Parent__c WITH USER_MODE]); } catch (Exception e) { out.add('1 user mode ' + e.getTypeName() + ' ' + e.getMessage()); }
            try { out.add('2 plain ' + [SELECT COUNT() FROM Sb_Parent__c]); } catch (Exception e) { out.add('2 plain ' + e.getTypeName() + ' ' + e.getMessage()); }
            try { out.add('3 system mode ' + [SELECT Name FROM Sb_Parent__c WITH SYSTEM_MODE].size()); } catch (Exception e) { out.add('3 system mode ' + e.getTypeName() + ' ' + e.getMessage()); }
            try { insert as user new Sb_Parent__c(Name = 'x'); out.add('4 insert as user ok'); } catch (Exception e) { out.add('4 insert as user ' + e.getTypeName() + ' ' + e.getMessage()); }
            try { Database.insert(new Sb_Parent__c(Name = 'y'), AccessLevel.USER_MODE); out.add('5 database user mode ok'); } catch (Exception e) { out.add('5 database user mode ' + e.getTypeName() + ' ' + e.getMessage()); }
            out.add('6 describe accessible ' + Schema.SObjectType.Sb_Parent__c.isAccessible() + ' createable ' + Schema.SObjectType.Sb_Parent__c.isCreateable() + ' field ' + Schema.SObjectType.Sb_Parent__c.fields.Tier__c.isAccessible());
            try { insert new Sb_Parent__c(Name = 'z'); out.add('7 system mode insert ok'); } catch (Exception e) { out.add('7 system mode insert ' + e.getTypeName() + ' ' + e.getMessage()); }
            try { out.add('8 database query user mode ' + Database.query('SELECT Id FROM Sb_Parent__c', AccessLevel.USER_MODE).size()); } catch (Exception e) { out.add('8 database query user mode ' + e.getTypeName() + ' ' + e.getMessage()); }
        }
        Assert.fail(String.join(out, ' | '));
    }

    @IsTest
    static void stripInaccessible() {
        insert new Sb_Parent__c(Name = 'strip', Tier__c = 'n');
        User u = minimumAccessUser('sbna2');
        List<String> out = new List<String>();
        List<Sb_Parent__c> rows = [SELECT Name, Tier__c FROM Sb_Parent__c];
        System.runAs(u) {
            try {
                SObjectAccessDecision d = Security.stripInaccessible(AccessType.READABLE, rows);
                out.add('strip removed ' + d.getRemovedFields() + ' records ' + d.getRecords().size());
            } catch (Exception e) {
                out.add('strip ' + e.getTypeName() + ' ' + e.getMessage());
            }
        }
        Assert.fail(String.join(out, ' | '));
    }
}
