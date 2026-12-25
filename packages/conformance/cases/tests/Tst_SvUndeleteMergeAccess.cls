// Undelete and merge in user mode by a user who may not read, or may only read. Observations are reported through Assert.fail.
@IsTest
private class Tst_SvUndeleteMergeAccess {
    static User reader() {
        User u;
        System.runAs(new User(Id = UserInfo.getUserId())) {
            Profile p = [SELECT Id FROM Profile WHERE Name = 'Minimum Access - Salesforce'];
            u = new User(LastName = 'SvReader', Alias = 'sbsvr', Email = 'sbsvr@example.com', Username = 'sbsvr.access@example.com.sbx', ProfileId = p.Id, TimeZoneSidKey = 'Europe/Copenhagen', LocaleSidKey = 'da_DK', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = 'en_US');
            insert u;
            insert new PermissionSetAssignment(AssigneeId = u.Id, PermissionSetId = [SELECT Id FROM PermissionSet WHERE Name = 'Sb_ObjOnly'].Id);
        }
        return u;
    }

    static List<SObject> deleted() {
        List<SObject> rows = new List<SObject>{ new Contact(LastName = 'Sbum one'), new Account(Name = 'Sbum acc'), new Contact(LastName = 'Sbum two') };
        for (SObject r : rows) insert r;
        for (SObject r : rows) delete r;
        return rows;
    }

    static String say(Database.UndeleteResult r) {
        return r.isSuccess() ? 'ok' : r.getErrors()[0].getStatusCode() + ' ' + r.getErrors()[0].getMessage() + ' ' + r.getErrors()[0].getFields();
    }

    static String live() {
        return 'live ' + [SELECT COUNT() FROM Contact] + ' ' + [SELECT COUNT() FROM Account];
    }

    @IsTest
    static void undeletePartial() {
        User u = reader();
        List<SObject> rows = deleted();
        List<String> out = new List<String>();
        System.runAs(u) {
            try {
                for (Database.UndeleteResult r : Database.undelete(rows, false, AccessLevel.USER_MODE)) out.add(say(r));
            } catch (Exception e) { out.add(e.getTypeName() + ' ' + e.getMessage()); }
        }
        Assert.fail(String.join(out, ' | ') + ' | ' + live());
    }

    @IsTest
    static void undeleteAllOrNone() {
        User u = reader();
        List<SObject> rows = deleted();
        List<String> out = new List<String>();
        System.runAs(u) {
            try { Database.undelete(rows, true, AccessLevel.USER_MODE); out.add('ok'); } catch (Exception e) { out.add(e.getTypeName() + ' ' + e.getMessage()); }
            try { Database.undelete(new List<SObject>{ rows[1], rows[0] }, true, AccessLevel.USER_MODE); out.add('ok'); } catch (Exception e) { out.add(e.getTypeName() + ' ' + e.getMessage()); }
        }
        Assert.fail(String.join(out, ' | ') + ' | ' + live());
    }

    @IsTest
    static void undeleteStatement() {
        User u = reader();
        List<SObject> rows = deleted();
        List<String> out = new List<String>();
        System.runAs(u) {
            try { undelete as user rows; out.add('ok'); } catch (Exception e) { out.add(e.getTypeName() + ' ' + e.getMessage()); }
            try { undelete as user rows[1]; out.add('ok'); } catch (Exception e) { out.add(e.getTypeName() + ' ' + e.getMessage()); }
        }
        Assert.fail(String.join(out, ' | ') + ' | ' + live());
    }

    @IsTest
    static void mergeByAReader() {
        User u = reader();
        Account master = new Account(Name = 'Sbum master');
        Account dup = new Account(Name = 'Sbum dup');
        insert new List<Account>{ master, dup };
        List<String> out = new List<String>();
        System.runAs(u) {
            try {
                Database.MergeResult r = Database.merge(master, dup.Id, false, AccessLevel.USER_MODE);
                out.add('result ' + r.isSuccess() + (r.isSuccess() ? '' : ' ' + r.getErrors()[0].getStatusCode() + ' ' + r.getErrors()[0].getMessage()));
            } catch (Exception e) { out.add(e.getTypeName() + ' ' + e.getMessage()); }
            try { merge as user master dup; out.add('statement ok'); } catch (Exception e) { out.add(e.getTypeName() + ' ' + e.getMessage()); }
        }
        Assert.fail(String.join(out, ' | ') + ' | accounts ' + [SELECT COUNT() FROM Account WHERE Name LIKE 'Sbum%']);
    }
}
