// A Minimum Access user with no permission set, saving Case, Account and Contact in user mode (the DML Lib user-mode cases: upsert, undelete, merge).
// Observations are reported through Assert.fail so the recording carries them in the method's message.
@IsTest
private class Tst_MinimumAccessStandard {
    static User minimum(String alias) {
        Profile p = [SELECT Id FROM Profile WHERE Name = 'Minimum Access - Salesforce'];
        User u = new User(LastName = 'Min', Alias = alias, Email = alias + '@example.com', Username = alias + '.min@example.com.sbx', ProfileId = p.Id, TimeZoneSidKey = 'Europe/Copenhagen', LocaleSidKey = 'da_DK', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = 'en_US');
        System.runAs(new User(Id = UserInfo.getUserId())) { insert u; }
        return u;
    }

    static String brief(Exception e) { return e.getTypeName() + ' ' + e.getMessage().replaceAll('[a-zA-Z0-9]{15,18}', '<id>'); }

    @IsTest
    static void cases() {
        Case c1 = new Case(Subject = 'one', Status = 'New', Origin = 'Web');
        Case c2 = new Case(Subject = 'two', Status = 'New', Origin = 'Web');
        insert c1;
        Case gone = new Case(Subject = 'gone', Status = 'New', Origin = 'Web');
        insert gone;
        delete gone;
        User u = minimum('shm1');
        List<String> out = new List<String>();
        System.runAs(u) {
            try { upsert as user new List<Case>{ c1, c2 }; out.add('1 upsert ok'); } catch (Exception e) { out.add('1 upsert ' + brief(e)); }
            try { insert as user new Case(Subject = 'x', Status = 'New', Origin = 'Web'); out.add('2 insert ok'); } catch (Exception e) { out.add('2 insert ' + brief(e)); }
            try { update as user new Case(Id = c1.Id, Subject = 'changed'); out.add('3 update ok'); } catch (Exception e) { out.add('3 update ' + brief(e)); }
            try { delete as user new Case(Id = c1.Id); out.add('4 delete ok'); } catch (Exception e) { out.add('4 delete ' + brief(e)); }
            try { undelete as user new Case(Id = gone.Id); out.add('5 undelete ok'); } catch (Exception e) { out.add('5 undelete ' + brief(e)); }
            try { Database.undelete(new List<Id>{ gone.Id }, true, AccessLevel.USER_MODE); out.add('6 database undelete ok'); } catch (Exception e) { out.add('6 database undelete ' + brief(e)); }
            try { out.add('7 query ' + [SELECT COUNT() FROM Case WITH USER_MODE]); } catch (Exception e) { out.add('7 query ' + brief(e)); }
            out.add('8 describe ' + Case.SObjectType.getDescribe().isAccessible() + ' ' + Case.SObjectType.getDescribe().isCreateable() + ' subject ' + Case.Subject.getDescribe().isAccessible() + ' ' + Case.Subject.getDescribe().isUpdateable());
        }
        Assert.fail(String.join(out, ' | '));
    }

    @IsTest
    static void accounts() {
        Account a1 = new Account(Name = 'one');
        Account a2 = new Account(Name = 'two');
        insert new List<Account>{ a1, a2 };
        User u = minimum('shm2');
        List<String> out = new List<String>();
        System.runAs(u) {
            try { Database.merge(a1, a2, true); out.add('1 merge ok'); } catch (Exception e) { out.add('1 merge ' + brief(e)); }
            try { merge a1 a2; out.add('2 merge statement ok'); } catch (Exception e) { out.add('2 merge statement ' + brief(e)); }
            try { upsert as user new Account(Id = a1.Id, Name = 'x'); out.add('3 upsert ok'); } catch (Exception e) { out.add('3 upsert ' + brief(e)); }
            try { update as user new Account(Id = a1.Id, Name = 'x'); out.add('4 update ok'); } catch (Exception e) { out.add('4 update ' + brief(e)); }
            try { insert as user new Account(Name = 'new'); out.add('5 insert ok'); } catch (Exception e) { out.add('5 insert ' + brief(e)); }
            try { out.add('6 query ' + [SELECT COUNT() FROM Account WITH USER_MODE]); } catch (Exception e) { out.add('6 query ' + brief(e)); }
            out.add('7 describe ' + Account.SObjectType.getDescribe().isAccessible() + ' ' + Account.SObjectType.getDescribe().isCreateable() + ' name ' + Account.Name.getDescribe().isAccessible() + ' phone ' + Account.Phone.getDescribe().isAccessible());
        }
        Assert.fail(String.join(out, ' | '));
    }
}
