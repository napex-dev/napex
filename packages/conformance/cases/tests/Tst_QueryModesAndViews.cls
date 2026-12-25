// WITH SYSTEM_MODE on a semi-join, the counts a SOSL search adds, and the activity lists of another user's records, for a Minimum Access user with Sb_Conformance_Standard.
// Observations are reported through Assert.fail so the recording carries them in the method's message.
@IsTest
private with sharing class Tst_QueryModesAndViews {
    static User mk(String alias) {
        Profile p = [SELECT Id FROM Profile WHERE Name = 'Minimum Access - Salesforce'];
        User u = new User(LastName = 'Qm' + alias, Alias = alias, Email = alias + '@example.com', Username = alias + '.qm@example.com.sbx', ProfileId = p.Id, TimeZoneSidKey = 'Europe/Copenhagen', LocaleSidKey = 'da_DK', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = 'en_US');
        System.runAs(new User(Id = UserInfo.getUserId())) {
            insert u;
        }
        return u;
    }

    static void tried(List<String> out, String label, String soql) {
        try {
            out.add(label + ' ' + Database.countQuery(soql));
        } catch (Exception e) {
            out.add(label + ' ' + e.getTypeName() + ' ' + e.getMessage());
        }
    }

    @IsTest
    static void semiJoinInSystemMode() {
        Account a = new Account(Name = 'Qm acc');
        insert a;
        insert new Contact(LastName = 'Qm con', AccountId = a.Id);
        User u = mk('qmsj');
        List<String> out = new List<String>();
        System.runAs(u) {
            try { out.add('1 system plain ' + [SELECT COUNT() FROM Account WHERE Name = 'Qm acc' WITH SYSTEM_MODE]); } catch (Exception e) { out.add('1 ' + e.getTypeName() + ' ' + e.getMessage()); }
            try { out.add('2 system semi-join ' + [SELECT Id FROM Account WHERE Id IN (SELECT AccountId FROM Contact) WITH SYSTEM_MODE].size()); } catch (Exception e) { out.add('2 ' + e.getTypeName() + ' ' + e.getMessage()); }
            try { out.add('3 user semi-join ' + [SELECT Id FROM Account WHERE Id IN (SELECT AccountId FROM Contact) WITH USER_MODE].size()); } catch (Exception e) { out.add('3 ' + e.getTypeName() + ' ' + e.getMessage()); }
            try { out.add('4 plain semi-join ' + [SELECT Id FROM Account WHERE Id IN (SELECT AccountId FROM Contact)].size()); } catch (Exception e) { out.add('4 ' + e.getTypeName() + ' ' + e.getMessage()); }
            try { out.add('5 database system semi-join ' + Database.query('SELECT Id FROM Account WHERE Id IN (SELECT AccountId FROM Contact)', AccessLevel.SYSTEM_MODE).size()); } catch (Exception e) { out.add('5 ' + e.getTypeName() + ' ' + e.getMessage()); }
            try { out.add('6 database user semi-join ' + Database.query('SELECT Id FROM Account WHERE Id IN (SELECT AccountId FROM Contact)', AccessLevel.USER_MODE).size()); } catch (Exception e) { out.add('6 ' + e.getTypeName() + ' ' + e.getMessage()); }
            try { out.add('7 system child ' + [SELECT Id, (SELECT Id FROM Contacts) FROM Account WHERE Name = 'Qm acc' WITH SYSTEM_MODE][0].Contacts.size()); } catch (Exception e) { out.add('7 ' + e.getTypeName() + ' ' + e.getMessage()); }
        }
        Assert.fail(String.join(out, ' | '));
    }

    @IsTest
    static void semiJoinCounts() {
        Account a = new Account(Name = 'Qm count');
        insert a;
        insert new List<Contact>{ new Contact(LastName = 'Qm 1', AccountId = a.Id), new Contact(LastName = 'Qm 2', AccountId = a.Id) };
        Integer q = Limits.getQueries();
        Integer r = Limits.getQueryRows();
        Integer s = Limits.getSoslQueries();
        List<Account> found = [SELECT Id FROM Account WHERE Id IN (SELECT AccountId FROM Contact WHERE LastName LIKE 'Qm%')];
        Assert.fail(counted('semi-join found ' + found.size(), q, r, s));
    }

    static String counted(String label, Integer q, Integer r, Integer s) {
        return label + ' queries ' + (Limits.getQueries() - q) + ' rows ' + (Limits.getQueryRows() - r) + ' sosl ' + (Limits.getSoslQueries() - s);
    }

    @IsTest
    static void searchCounts() {
        Account a = new Account(Name = 'Qm sosl');
        insert a;
        Contact c = new Contact(LastName = 'Qm sosl', AccountId = a.Id);
        insert c;
        Test.setFixedSearchResults(new List<Id>{ a.Id, c.Id });
        List<String> out = new List<String>();
        Integer q = Limits.getQueries();
        Integer r = Limits.getQueryRows();
        Integer s = Limits.getSoslQueries();
        List<List<SObject>> found = [FIND 'x' IN ALL FIELDS RETURNING Account(Id), Contact(Id)];
        out.add(counted('two clauses found ' + found[0].size() + ' ' + found[1].size(), q, r, s));
        q = Limits.getQueries();
        r = Limits.getQueryRows();
        s = Limits.getSoslQueries();
        Search.query('FIND \'x\' IN ALL FIELDS RETURNING Account(Id, Name)');
        out.add(counted('dynamic', q, r, s));
        Assert.fail(String.join(out, ' | '));
    }

    @IsTest
    static void activityListsOfAnotherUser() {
        Account a = new Account(Name = 'Qm act');
        insert a;
        User u = mk('qmal');
        System.runAs(new User(Id = UserInfo.getUserId())) {
            insert new PermissionSetAssignment(AssigneeId = u.Id, PermissionSetId = [SELECT Id FROM PermissionSet WHERE Name = 'Sb_Conformance_Standard'].Id);
        }
        insert new Task(Subject = 'open of admin', WhatId = a.Id, Status = 'Not Started');
        insert new Task(Subject = 'closed of admin', WhatId = a.Id, Status = 'Completed');
        insert new Event(Subject = 'event of admin', WhatId = a.Id, StartDateTime = DateTime.now().addDays(10), DurationInMinutes = 30);
        insert new Event(Subject = 'private event of admin', WhatId = a.Id, IsPrivate = false, StartDateTime = DateTime.now().addDays(11), DurationInMinutes = 30);
        insert new Task(Subject = 'open of user', WhatId = a.Id, Status = 'Not Started', OwnerId = u.Id);
        List<String> out = new List<String>();
        System.runAs(u) {
            try { out.add('1 tasks ' + [SELECT COUNT() FROM Task WHERE WhatId = :a.Id WITH SYSTEM_MODE] + ' events ' + [SELECT COUNT() FROM Event WHERE WhatId = :a.Id WITH SYSTEM_MODE]); } catch (Exception e) { out.add('1 ' + e.getTypeName() + ' ' + e.getMessage()); }
            try {
                Account got = [SELECT (SELECT Subject FROM OpenActivities ORDER BY ActivityDate ASC, LastModifiedDate DESC LIMIT 500), (SELECT Subject FROM ActivityHistories ORDER BY ActivityDate DESC, LastModifiedDate DESC LIMIT 500) FROM Account WHERE Id = :a.Id WITH SYSTEM_MODE];
                List<String> names = new List<String>();
                for (OpenActivity o : got.OpenActivities) names.add(o.Subject);
                for (ActivityHistory h : got.ActivityHistories) names.add(h.Subject);
                out.add('2 lists ' + names);
            } catch (Exception e) { out.add('2 ' + e.getTypeName() + ' ' + e.getMessage()); }
        }
        Assert.fail(String.join(out, ' | '));
    }
}
