// A Minimum Access user with the permission set Sb_ObjOnly: Sb_Parent__c, Tier__c editable, Score__c read only, no other field.
// Observations are reported through Assert.fail so the recording carries them in the method's message.
@IsTest
private class Tst_FieldAccess {
    static User limited(String alias) {
        Profile p = [SELECT Id FROM Profile WHERE Name = 'Minimum Access - Salesforce'];
        User u = new User(LastName = 'Limited', Alias = alias, Email = alias + '@example.com', Username = alias + '.fa@example.com.sbx', ProfileId = p.Id, TimeZoneSidKey = 'Europe/Copenhagen', LocaleSidKey = 'da_DK', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = 'en_US');
        // Setup and data DML in one test are separate transactions only inside runAs.
        System.runAs(new User(Id = UserInfo.getUserId())) {
            insert u;
            insert new PermissionSetAssignment(AssigneeId = u.Id, PermissionSetId = [SELECT Id FROM PermissionSet WHERE Name = 'Sb_ObjOnly'].Id);
        }
        return u;
    }

    static String run(String label, System.Callable c) {
        try { return label + ' ' + c.call('x', null); } catch (Exception e) { return label + ' ' + e.getTypeName() + ' ' + e.getMessage(); }
    }

    @IsTest
    static void queries() {
        insert new Sb_Parent__c(Name = 'row', Tier__c = 't', Score__c = 3, Active__c = true);
        User u = limited('sbfa1');
        List<String> out = new List<String>();
        System.runAs(u) {
            try { out.add('1 plain granted ' + [SELECT Name, Tier__c, Score__c FROM Sb_Parent__c].size()); } catch (Exception e) { out.add('1 plain granted ' + e.getTypeName() + ' ' + e.getMessage()); }
            try { out.add('2 plain hidden field ' + [SELECT Name, Active__c FROM Sb_Parent__c].size()); } catch (Exception e) { out.add('2 plain hidden field ' + e.getTypeName() + ' ' + e.getMessage()); }
            try { out.add('3 user mode granted ' + [SELECT Name, Tier__c, Score__c FROM Sb_Parent__c WITH USER_MODE].size()); } catch (Exception e) { out.add('3 user mode granted ' + e.getTypeName() + ' ' + e.getMessage()); }
            try { out.add('4 user mode hidden select ' + [SELECT Name, Active__c FROM Sb_Parent__c WITH USER_MODE].size()); } catch (Exception e) { out.add('4 user mode hidden select ' + e.getTypeName() + ' ' + e.getMessage()); }
            try { out.add('5 user mode hidden where ' + [SELECT Name FROM Sb_Parent__c WHERE Active__c = true WITH USER_MODE].size()); } catch (Exception e) { out.add('5 user mode hidden where ' + e.getTypeName() + ' ' + e.getMessage()); }
            try { out.add('6 user mode hidden order ' + [SELECT Name FROM Sb_Parent__c WITH USER_MODE ORDER BY Active__c].size()); } catch (Exception e) { out.add('6 user mode hidden order ' + e.getTypeName() + ' ' + e.getMessage()); }
            try { out.add('7 enforced granted ' + Database.query('SELECT Name, Tier__c FROM Sb_Parent__c WITH SECURITY_ENFORCED').size()); } catch (Exception e) { out.add('7 enforced granted ' + e.getTypeName() + ' ' + e.getMessage()); }
            try { out.add('8 dynamic user mode hidden ' + Database.query('SELECT Name, Active__c FROM Sb_Parent__c', AccessLevel.USER_MODE).size()); } catch (Exception e) { out.add('8 dynamic user mode hidden ' + e.getTypeName() + ' ' + e.getMessage()); }
            try { out.add('9 dynamic user mode granted ' + Database.query('SELECT Name, Tier__c FROM Sb_Parent__c', AccessLevel.USER_MODE).size()); } catch (Exception e) { out.add('9 dynamic user mode granted ' + e.getTypeName() + ' ' + e.getMessage()); }
            try { out.add('10 count user mode ' + [SELECT COUNT() FROM Sb_Parent__c WITH USER_MODE]); } catch (Exception e) { out.add('10 count user mode ' + e.getTypeName() + ' ' + e.getMessage()); }
            try { out.add('11 other object user mode ' + [SELECT COUNT() FROM Sb_Child__c WITH USER_MODE]); } catch (Exception e) { out.add('11 other object user mode ' + e.getTypeName() + ' ' + e.getMessage()); }
            try { out.add('12 other object plain ' + [SELECT COUNT() FROM Sb_Child__c]); } catch (Exception e) { out.add('12 other object plain ' + e.getTypeName() + ' ' + e.getMessage()); }
            out.add('13 describe parent ' + Sb_Parent__c.SObjectType.getDescribe().isAccessible() + ' ' + Sb_Parent__c.SObjectType.getDescribe().isCreateable() + ' ' + Sb_Parent__c.SObjectType.getDescribe().isUpdateable() + ' ' + Sb_Parent__c.SObjectType.getDescribe().isDeletable());
            out.add('14 describe fields tier ' + Sb_Parent__c.Tier__c.getDescribe().isAccessible() + ' ' + Sb_Parent__c.Tier__c.getDescribe().isCreateable() + ' ' + Sb_Parent__c.Tier__c.getDescribe().isUpdateable() + ' score ' + Sb_Parent__c.Score__c.getDescribe().isAccessible() + ' ' + Sb_Parent__c.Score__c.getDescribe().isCreateable() + ' ' + Sb_Parent__c.Score__c.getDescribe().isUpdateable() + ' active ' + Sb_Parent__c.Active__c.getDescribe().isAccessible() + ' ' + Sb_Parent__c.Active__c.getDescribe().isUpdateable());
            out.add('15 describe other ' + Sb_Child__c.SObjectType.getDescribe().isAccessible());
        }
        Assert.fail(String.join(out, ' | '));
    }

    @IsTest
    static void saves() {
        User u = limited('sbfa2');
        List<String> out = new List<String>();
        System.runAs(u) {
            try { insert as user new Sb_Parent__c(Name = 'a', Tier__c = 't'); out.add('1 insert as user granted ok'); } catch (Exception e) { out.add('1 insert as user granted ' + e.getTypeName() + ' ' + e.getMessage()); }
            try { insert as user new Sb_Parent__c(Name = 'b', Active__c = true); out.add('2 insert as user hidden ok'); } catch (Exception e) { out.add('2 insert as user hidden ' + e.getTypeName() + ' ' + e.getMessage()); }
            try { insert as user new Sb_Parent__c(Name = 'c', Score__c = 1); out.add('3 insert as user read only ok'); } catch (Exception e) { out.add('3 insert as user read only ' + e.getTypeName() + ' ' + e.getMessage()); }
            try { insert new Sb_Parent__c(Name = 'd', Active__c = true); out.add('4 plain insert hidden ok'); } catch (Exception e) { out.add('4 plain insert hidden ' + e.getTypeName() + ' ' + e.getMessage()); }
            Database.SaveResult sr = Database.insert(new Sb_Parent__c(Name = 'e', Active__c = true), false, AccessLevel.USER_MODE);
            out.add('5 database partial ' + sr.isSuccess() + (sr.isSuccess() ? '' : ' ' + sr.getErrors()[0].getStatusCode() + ' ' + sr.getErrors()[0].getFields() + ' ' + sr.getErrors()[0].getMessage()));
            Sb_Parent__c own = [SELECT Id FROM Sb_Parent__c WHERE Name = 'a' LIMIT 1];
            own.Score__c = 9;
            try { update as user own; out.add('6 update as user read only ok'); } catch (Exception e) { out.add('6 update as user read only ' + e.getTypeName() + ' ' + e.getMessage()); }
            try { delete as user own; out.add('7 delete as user ok'); } catch (Exception e) { out.add('7 delete as user ' + e.getTypeName() + ' ' + e.getMessage()); }
            try { delete own; out.add('8 plain delete ok'); } catch (Exception e) { out.add('8 plain delete ' + e.getTypeName() + ' ' + e.getMessage()); }
            try { insert as user new Sb_Child__c(); out.add('9 other object ok'); } catch (Exception e) { out.add('9 other object ' + e.getTypeName() + ' ' + e.getMessage()); }
        }
        Assert.fail(String.join(out, ' | '));
    }

    @IsTest
    static void saveErrors() {
        User u = limited('sbfa5');
        List<String> out = new List<String>();
        System.runAs(u) {
            try { insert new Sb_Parent__c(Name = 'b', Active__c = true); } catch (DmlException e) {
                out.add('1 [' + e.getMessage() + '] num ' + e.getNumDml() + ' code ' + e.getDmlStatusCode(0) + ' fields ' + e.getDmlFieldNames(0) + ' msg [' + e.getDmlMessage(0) + '] index ' + e.getDmlIndex(0));
            }
            try { Database.insert(new List<Sb_Parent__c>{ new Sb_Parent__c(Name = 'ok'), new Sb_Parent__c(Name = 'b', Active__c = true, Score__c = 1) }, true); } catch (DmlException e) {
                out.add('2 [' + e.getMessage() + '] num ' + e.getNumDml());
            }
            List<Database.SaveResult> srs = Database.insert(new List<Sb_Parent__c>{ new Sb_Parent__c(Name = 'ok'), new Sb_Parent__c(Name = 'b', Active__c = true, Score__c = 1), new Sb_Parent__c(Name = 'ok2') }, false);
            for (Database.SaveResult sr : srs) out.add('3 ' + sr.isSuccess() + ' ' + (sr.getId() != null) + ' ' + (sr.isSuccess() ? '' : '[' + sr.getErrors()[0].getMessage() + '] ' + sr.getErrors()[0].getStatusCode() + ' ' + sr.getErrors()[0].getFields()));
            out.add('4 stored ' + [SELECT COUNT() FROM Sb_Parent__c]);
            List<Sb_Parent__c> upd = new List<Sb_Parent__c>{ new Sb_Parent__c(Name = 'u1'), new Sb_Parent__c(Name = 'u2') };
            insert upd;
            upd[1].Active__c = false;
            Database.SaveResult[] us = Database.update(upd, false);
            for (Database.SaveResult sr : us) out.add('5 ' + sr.isSuccess() + (sr.isSuccess() ? '' : ' [' + sr.getErrors()[0].getMessage() + '] ' + sr.getErrors()[0].getFields()));
            try { Database.DeleteResult dr = Database.delete(upd[0], false); out.add('6 delete partial ' + dr.isSuccess() + (dr.isSuccess() ? '' : ' [' + dr.getErrors()[0].getMessage() + '] ' + dr.getErrors()[0].getStatusCode())); } catch (Exception e) { out.add('6 ' + e.getTypeName() + ' ' + e.getMessage()); }
        }
        Assert.fail(String.join(out, ' | '));
    }

    @IsTest
    static void systemMode() {
        insert new Sb_Parent__c(Name = 'row', Tier__c = 't', Score__c = 3, Active__c = true);
        User u = limited('sbfa4');
        List<String> out = new List<String>();
        System.runAs(u) {
            try { out.add('1 query system mode hidden ' + [SELECT Name, Active__c FROM Sb_Parent__c WITH SYSTEM_MODE].size()); } catch (Exception e) { out.add('1 query system mode hidden ' + e.getTypeName() + ' ' + e.getMessage()); }
            try { out.add('2 other object system mode ' + [SELECT COUNT() FROM Sb_Child__c WITH SYSTEM_MODE]); } catch (Exception e) { out.add('2 other object system mode ' + e.getTypeName() + ' ' + e.getMessage()); }
            try { insert as system new Sb_Parent__c(Name = 'x', Active__c = true); out.add('3 insert as system hidden ok'); } catch (Exception e) { out.add('3 insert as system hidden ' + e.getTypeName() + ' ' + e.getMessage()); }
            try { Database.insert(new Sb_Parent__c(Name = 'y', Active__c = true), AccessLevel.SYSTEM_MODE); out.add('4 database system mode hidden ok'); } catch (Exception e) { out.add('4 database system mode hidden ' + e.getTypeName() + ' ' + e.getMessage()); }
            try { insert as system new Sb_Child__c(); out.add('5 insert as system other object ok'); } catch (Exception e) { out.add('5 insert as system other object ' + e.getTypeName() + ' ' + e.getMessage()); }
            try { delete as system [SELECT Id FROM Sb_Parent__c WHERE Name = 'x' LIMIT 1]; out.add('6 delete as system ok'); } catch (Exception e) { out.add('6 delete as system ' + e.getTypeName() + ' ' + e.getMessage()); }
            try { out.add('7 dynamic plain other object ' + Database.query('SELECT Id FROM Sb_Child__c').size()); } catch (Exception e) { out.add('7 dynamic plain other object ' + e.getTypeName() + ' ' + e.getMessage()); }
            try { out.add('8 dynamic plain hidden ' + Database.query('SELECT Active__c FROM Sb_Parent__c').size()); } catch (Exception e) { out.add('8 dynamic plain hidden ' + e.getTypeName() + ' ' + e.getMessage()); }
            try { out.add('9 child subquery other object ' + [SELECT Id, (SELECT Id FROM Children__r) FROM Sb_Parent__c].size()); } catch (Exception e) { out.add('9 child subquery other object ' + e.getTypeName() + ' ' + e.getMessage()); }
            try { out.add('10 relationship field other object ' + [SELECT Id, Parent__r.Name FROM Sb_Child__c].size()); } catch (Exception e) { out.add('10 relationship ' + e.getTypeName() + ' ' + e.getMessage()); }
            try { Sb_Parent__c p = [SELECT Id, Tier__c FROM Sb_Parent__c LIMIT 1]; p.Tier__c = 'z'; update p; out.add('11 plain update granted ok'); } catch (Exception e) { out.add('11 plain update granted ' + e.getTypeName() + ' ' + e.getMessage()); }
            try { Database.delete([SELECT Id FROM Sb_Parent__c LIMIT 1], true, AccessLevel.USER_MODE); out.add('12 database delete user mode ok'); } catch (Exception e) { out.add('12 database delete user mode ' + e.getTypeName() + ' ' + e.getMessage()); }
        }
        Assert.fail(String.join(out, ' | '));
    }

    @IsTest
    static void stripInaccessible() {
        insert new Sb_Parent__c(Name = 'strip', Tier__c = 't', Score__c = 2, Active__c = true);
        User u = limited('sbfa3');
        List<String> out = new List<String>();
        List<Sb_Parent__c> rows = [SELECT Name, Tier__c, Score__c, Active__c FROM Sb_Parent__c];
        System.runAs(u) {
            for (AccessType t : new List<AccessType>{ AccessType.READABLE, AccessType.CREATABLE, AccessType.UPDATABLE, AccessType.UPSERTABLE }) {
                try {
                    SObjectAccessDecision d = Security.stripInaccessible(t, rows);
                    Sb_Parent__c r = (Sb_Parent__c) d.getRecords()[0];
                    out.add(t + ' removed ' + d.getRemovedFields() + ' modified ' + d.getModifiedIndexes() + ' tier ' + r.Tier__c + ' score ' + r.Score__c + ' name ' + r.Name);
                } catch (Exception e) { out.add(t + ' ' + e.getTypeName() + ' ' + e.getMessage()); }
            }
            try {
                SObjectAccessDecision d = Security.stripInaccessible(AccessType.READABLE, rows, false);
                out.add('not enforced ' + d.getRemovedFields() + ' ' + d.getRecords().size());
            } catch (Exception e) { out.add('not enforced ' + e.getTypeName() + ' ' + e.getMessage()); }
            try { Security.stripInaccessible(AccessType.READABLE, new List<Sb_Child__c>{ new Sb_Child__c() }); out.add('other object ok'); } catch (Exception e) { out.add('other object ' + e.getTypeName() + ' ' + e.getMessage()); }
        }
        Assert.fail(String.join(out, ' | '));
    }
}
