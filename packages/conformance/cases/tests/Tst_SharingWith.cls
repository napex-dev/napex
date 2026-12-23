// A test class declared with sharing: what its own queries see in runAs, and the standard objects Account, Contact and Task, whose defaults are the org's (docs/explanation/design/access.md).
// Observations are reported through Assert.fail so the recording carries them in the method's message.
@IsTest
private with sharing class Tst_SharingWith {
    static List<UserRole> roles() {
        UserRole top = new UserRole(Name = 'ShwTop');
        UserRole low;
        System.runAs(new User(Id = UserInfo.getUserId())) {
            insert top;
            low = new UserRole(Name = 'ShwLow', ParentRoleId = top.Id);
            insert low;
        }
        return new List<UserRole>{ top, low };
    }

    static User mk(String alias, Id roleId) {
        Profile p = [SELECT Id FROM Profile WHERE Name = 'Minimum Access - Salesforce'];
        User u = new User(LastName = 'Shw' + alias, Alias = alias, Email = alias + '@example.com', Username = alias + '.shw@example.com.sbx', ProfileId = p.Id, UserRoleId = roleId, TimeZoneSidKey = 'Europe/Copenhagen', LocaleSidKey = 'da_DK', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = 'en_US');
        System.runAs(new User(Id = UserInfo.getUserId())) {
            insert u;
            insert new PermissionSetAssignment(AssigneeId = u.Id, PermissionSetId = [SELECT Id FROM PermissionSet WHERE Name = 'Sb_Sharing'].Id);
        }
        return u;
    }

    @IsTest
    static void declaredTestClass() {
        List<UserRole> r = roles();
        User a = mk('shw1', r[1].Id);
        insert new Sb_Private__c(Name = 'adm');
        List<String> out = new List<String>();
        System.runAs(a) {
            insert new Sb_Private__c(Name = 'own');
            out.add('1 test class plain ' + [SELECT COUNT() FROM Sb_Private__c] + ' user mode ' + [SELECT COUNT() FROM Sb_Private__c WITH USER_MODE] + ' system mode ' + [SELECT COUNT() FROM Sb_Private__c WITH SYSTEM_MODE]);
            out.add('2 with ' + Sb_ShWith.count() + ' without ' + Sb_ShWithout.count() + ' inherit ' + Sb_ShInherit.count() + ' none ' + Sb_ShNone.count());
        }
        Assert.fail(String.join(out, ' | '));
    }

    @IsTest
    static void caseAndContact() {
        List<UserRole> r = roles();
        User a = mk('shw5', r[1].Id);
        User top = mk('shw6', r[0].Id);
        Contact loose = new Contact(LastName = 'loose');
        Account acc = new Account(Name = 'acc');
        insert acc;
        Contact tied = new Contact(LastName = 'tied', AccountId = acc.Id);
        Case c = new Case(Subject = 'case', Status = 'New', Origin = 'Web');
        insert new List<SObject>{ loose, tied, c };
        Case gone = new Case(Subject = 'gone', Status = 'New', Origin = 'Web');
        insert gone;
        delete gone;
        List<String> out = new List<String>();
        System.runAs(a) {
            out.add('1 a loose contact in with ' + Sb_ShRestore.count('Contact') + ' in without ' + Sb_ShRestoreWithout.count('Contact') + ' tied/loose update in with ' + Sb_ShRestore.change(tied.Id, 'FirstName', 'x') + ' / ' + Sb_ShRestore.change(loose.Id, 'FirstName', 'x') + ' | in without ' + Sb_ShRestoreWithout.change(loose.Id, 'FirstName', 'x'));
            out.add('2 a case in with ' + Sb_ShRestore.count('Case') + ' update ' + Sb_ShRestore.change(c.Id, 'Subject', 'x') + ' user mode ' + Sb_ShRestore.changeUser(c.Id, 'Subject', 'y'));
            out.add('3 a undelete foreign case in with ' + Sb_ShRestore.restore(gone.Id) + ' | in without ' + Sb_ShRestoreWithout.restore(gone.Id));
            out.add('4 a account in with ' + Sb_ShRestore.count('Account') + ' contacts user mode ' + Sb_ShRestore.countUser('Contact'));
        }
        System.runAs(top) {
            out.add('5 top (no hierarchy above admin) contacts in with ' + Sb_ShRestore.count('Contact') + ' cases ' + Sb_ShRestore.count('Case'));
        }
        Assert.fail(String.join(out, ' | '));
    }

    @IsTest
    static void standardObjects() {
        List<UserRole> r = roles();
        User top = mk('shw2', r[0].Id);
        User low = mk('shw3', r[1].Id);
        User none = mk('shw4', null);
        Account acc = new Account(Name = 'acc');
        insert acc;
        Contact con = new Contact(LastName = 'con', AccountId = acc.Id);
        insert con;
        Task plain = new Task(Subject = 'plain');
        insert plain;
        Task onAccount = new Task(Subject = 'onAccount', WhatId = acc.Id);
        insert onAccount;
        Task onContact = new Task(Subject = 'onContact', WhoId = con.Id);
        insert onContact;
        Task lows;
        Account lowAcc;
        System.runAs(low) {
            lows = new Task(Subject = 'lows');
            insert lows;
            lowAcc = new Account(Name = 'lowAcc');
            insert lowAcc;
        }
        List<String> out = new List<String>();
        for (User u : new List<User>{ low, top, none }) {
            System.runAs(u) {
                List<String> tasks = new List<String>();
                for (Task t : [SELECT Subject FROM Task ORDER BY Subject]) tasks.add(t.Subject);
                out.add(u.Alias + ' tasks ' + tasks + ' accounts ' + [SELECT COUNT() FROM Account] + ' contacts ' + [SELECT COUNT() FROM Contact]);
                try { update new Account(Id = acc.Id, Name = 'changed'); out.add(u.Alias + ' update account ok'); } catch (Exception e) { out.add(u.Alias + ' update account ' + e.getMessage()); }
            }
        }
        Assert.fail(String.join(out, ' | '));
    }
}
