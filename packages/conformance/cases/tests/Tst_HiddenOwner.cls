// The owner of a record a queue can own, read by a test that cannot see users and queues from before it.
// Observations are reported through Assert.fail so the recording carries them in the method's message.
@IsTest
private class Tst_HiddenOwner {
    static List<String> out = new List<String>();
    static final List<String> FIELDS = new List<String>{ 'Id', 'Name', 'Type', 'FirstName', 'LastName', 'Title', 'Phone', 'Email', 'Alias', 'Username', 'NameOrAlias', 'IsActive', 'ProfileId', 'UserRoleId', 'RecordTypeId' };

    static String shown(String field, Object v) {
        if (v == null) return 'null';
        return field.endsWith('Id') || (v instanceof String && field != 'Type') ? 'set' : String.valueOf(v);
    }

    static String parentOf(SObject r, String relationship) {
        SObject p = r.getSObject(relationship);
        if (p == null) return 'no parent';
        List<String> parts = new List<String>();
        for (String f : p.getPopulatedFieldsAsMap().keySet()) parts.add(f + '=' + shown(f, p.get(f)));
        parts.sort();
        return String.join(parts, ',');
    }

    static void read(String label, String query) {
        try {
            for (SObject r : Database.query(query)) out.add(label + ' ' + r.get('Name') + ': ' + parentOf(r, 'Owner'));
        } catch (Exception e) {
            out.add(label + ' ' + e.getTypeName() + ': ' + e.getMessage());
        }
    }

    static void count(String cond) {
        out.add(cond + ' -> ' + Database.countQuery('SELECT COUNT() FROM Sb_Wf__c WHERE ' + cond));
    }

    static void ordered(String query) {
        List<String> names = new List<String>();
        for (SObject r : Database.query(query)) names.add((String) r.get('Name'));
        out.add(query.substringAfter('ORDER BY ') + ' -> ' + String.join(names, ','));
    }

    static void grouped(String query) {
        try {
            for (SObject r : Database.query(query)) {
                Map<String, Object> m = r.getPopulatedFieldsAsMap();
                List<String> parts = new List<String>();
                for (String key : m.keySet()) {
                    Object v = m.get(key);
                    parts.add(key + '=' + (v == UserInfo.getName() ? 'me' : String.valueOf(v)));
                }
                parts.sort();
                out.add(String.join(parts, ','));
            }
        } catch (Exception e) {
            out.add(e.getTypeName() + ': ' + e.getMessage());
        }
    }

    static void done() {
        Assert.fail(String.join(out, ' | '));
    }

    static User newUser() {
        Id profile = [SELECT Id FROM Profile WHERE Name = 'System Administrator'].Id;
        User u = new User(FirstName = 'Nina', LastName = 'Sbo', Alias = 'sbown', Title = 'Chief', Phone = '555', Email = 'sbo@example.com', Username = 'hidden.owner@example.com.sbx', ProfileId = profile, TimeZoneSidKey = 'Europe/Copenhagen', LocaleSidKey = 'da_DK', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = 'en_US');
        System.runAs(new User(Id = UserInfo.getUserId())) {
            insert u;
        }
        return u;
    }

    static void seedOwners() {
        User u = newUser();
        Id queue = [SELECT Id FROM Group WHERE DeveloperName = 'Sb_Wf_Queue'].Id;
        Group made = new Group(Name = 'Sbo Made Queue', DeveloperName = 'Sbo_Made_Queue', Type = 'Queue');
        System.runAs(new User(Id = UserInfo.getUserId())) {
            insert made;
            insert new QueueSobject(QueueId = made.Id, SobjectType = 'Sb_Wf__c');
        }
        Sb_Wf__c mine = new Sb_Wf__c(Name = 'a mine');
        insert mine;
        insert new List<Sb_Wf__c>{
            new Sb_Wf__c(Name = 'b new', OwnerId = u.Id, Parent__c = mine.Id),
            new Sb_Wf__c(Name = 'd queue', OwnerId = queue),
            new Sb_Wf__c(Name = 'e made', OwnerId = made.Id, Parent__c = mine.Id)
        };
    }

    @IsTest static void everyField() {
        seedOwners();
        for (String f : FIELDS) read(f, 'SELECT Name, Owner.' + f + ' FROM Sb_Wf__c ORDER BY Name');
        done();
    }

    @IsTest static void together() {
        seedOwners();
        read('all', 'SELECT Name, Owner.Name, Owner.IsActive, Owner.Type FROM Sb_Wf__c ORDER BY Name');
        read('id and username', 'SELECT Name, Owner.Id, Owner.Username FROM Sb_Wf__c ORDER BY Name');
        for (Sb_Wf__c r : [SELECT Name, OwnerId, Owner.Name FROM Sb_Wf__c ORDER BY Name]) out.add(r.Name + ' OwnerId=' + (r.OwnerId == null ? 'null' : 'set') + ' Owner=' + (r.Owner == null ? 'null' : 'held'));
        for (Sb_Wf__c r : [SELECT Name, Parent__r.Name, Parent__r.Owner.Name, Parent__r.Owner.IsActive, Parent__r.Owner.Type FROM Sb_Wf__c WHERE Parent__c != null ORDER BY Name]) {
            out.add('through parent ' + r.Name + ': ' + parentOf(r.getSObject('Parent__r'), 'Owner'));
        }
        done();
    }

    @IsTest static void typeofOwner() {
        seedOwners();
        read('typeof user', 'SELECT Name, TYPEOF Owner WHEN User THEN Name, Username, IsActive ELSE Name END FROM Sb_Wf__c ORDER BY Name');
        read('typeof group', 'SELECT Name, TYPEOF Owner WHEN Group THEN Name, Type ELSE Name, Type END FROM Sb_Wf__c ORDER BY Name');
        read('else fields', 'SELECT Name, TYPEOF Owner WHEN Group THEN Name ELSE Id, IsActive END FROM Sb_Wf__c ORDER BY Name');
        done();
    }

    @IsTest static void filtered() {
        seedOwners();
        count('Owner.IsActive = true');
        count('Owner.IsActive = false');
        count('Owner.Name = null');
        count('Owner.Name != null');
        count('Owner.Username = null');
        count('Owner.LastName = \'Sbo\'');
        count('Owner.LastName != \'Sbo\'');
        count('Owner.ProfileId = null');
        count('Owner.Type = \'User\'');
        count('Owner.Type = \'Queue\'');
        count('Owner.Id = null');
        count('OwnerId = null');
        out.add('mine by name ' + Database.countQuery('SELECT COUNT() FROM Sb_Wf__c WHERE Owner.Name = \'' + String.escapeSingleQuotes(UserInfo.getName()) + '\''));
        done();
    }

    @IsTest static void sorted() {
        seedOwners();
        ordered('SELECT Name FROM Sb_Wf__c ORDER BY Owner.Name, Name');
        ordered('SELECT Name FROM Sb_Wf__c ORDER BY Owner.Name DESC, Name');
        ordered('SELECT Name FROM Sb_Wf__c ORDER BY Owner.IsActive, Name');
        ordered('SELECT Name FROM Sb_Wf__c ORDER BY Owner.Type, Name');
        ordered('SELECT Name FROM Sb_Wf__c ORDER BY Owner.LastName NULLS LAST, Name');
        done();
    }

    @IsTest static void groups() {
        seedOwners();
        grouped('SELECT Owner.Name n, COUNT(Id) c FROM Sb_Wf__c GROUP BY Owner.Name ORDER BY Owner.Name');
        grouped('SELECT Owner.IsActive a, COUNT(Id) c FROM Sb_Wf__c GROUP BY Owner.IsActive ORDER BY Owner.IsActive');
        grouped('SELECT Owner.Type t, COUNT(Id) c FROM Sb_Wf__c GROUP BY Owner.Type ORDER BY Owner.Type');
        grouped('SELECT COUNT(Owner.Name) c, COUNT_DISTINCT(Owner.Name) d, MIN(Owner.LastName) l FROM Sb_Wf__c');
        done();
    }

    @IsTest static void standardQueueable() {
        User u = newUser();
        Id queue = [SELECT Id FROM Group WHERE DeveloperName = 'Sb_Wf_Queue'].Id;
        insert new List<Case>{ new Case(Subject = 'a mine'), new Case(Subject = 'b new', OwnerId = u.Id), new Case(Subject = 'd queue', OwnerId = queue) };
        insert new List<Lead>{ new Lead(LastName = 'a mine', Company = 'x'), new Lead(LastName = 'b new', Company = 'x', OwnerId = u.Id) };
        for (Case c : [SELECT Subject, Owner.Name, Owner.IsActive, Owner.Type, Owner.Username FROM Case ORDER BY Subject]) out.add('case ' + c.Subject + ': ' + parentOf(c, 'Owner'));
        for (Lead l : [SELECT LastName, Owner.Name, Owner.IsActive, Owner.Type, Owner.Username FROM Lead ORDER BY LastName]) out.add('lead ' + l.LastName + ': ' + parentOf(l, 'Owner'));
        out.add('case active ' + [SELECT COUNT() FROM Case WHERE Owner.IsActive = true] + ' lead active ' + [SELECT COUNT() FROM Lead WHERE Owner.IsActive = true]);
        done();
    }

    @IsTest static void userOnlyOwners() {
        Account a = new Account(Name = 'sbo');
        insert a;
        Contact c = new Contact(LastName = 'sbo', AccountId = a.Id);
        insert c;
        insert new Opportunity(Name = 'sbo', StageName = 'Prospecting', CloseDate = Date.newInstance(2030, 1, 1), AccountId = a.Id);
        Sb_Wf__c w = new Sb_Wf__c(Name = 'sbo');
        insert w;
        for (Account r : [SELECT Owner.Name, Owner.IsActive FROM Account]) out.add('account: ' + parentOf(r, 'Owner'));
        for (Contact r : [SELECT Owner.Name, Owner.IsActive FROM Contact]) out.add('contact: ' + parentOf(r, 'Owner'));
        for (Opportunity r : [SELECT Owner.Name, Owner.IsActive FROM Opportunity]) out.add('opportunity: ' + parentOf(r, 'Owner'));
        for (Contact r : [SELECT Account.Owner.Name, Account.Owner.IsActive FROM Contact]) out.add('contact account: ' + parentOf(r.getSObject('Account'), 'Owner'));
        for (Sb_Wf__c r : [SELECT CreatedBy.Name, CreatedBy.IsActive, LastModifiedBy.Name FROM Sb_Wf__c]) out.add('created by: ' + parentOf(r, 'CreatedBy') + ' modified by: ' + parentOf(r, 'LastModifiedBy'));
        for (User r : [SELECT Name, IsActive FROM User WHERE Id = :UserInfo.getUserId()]) out.add('own row: ' + (r.Name == null ? 'null' : 'set') + ' ' + r.IsActive);
        done();
    }

    @IsTest static void activities() {
        Account a = new Account(Name = 'sbo');
        insert a;
        Contact c = new Contact(LastName = 'Sbo', AccountId = a.Id);
        insert c;
        Sb_Wf__c w = new Sb_Wf__c(Name = 'sbo');
        insert w;
        insert new List<Task>{ new Task(Subject = 'a account', WhatId = a.Id, WhoId = c.Id), new Task(Subject = 'b custom', WhatId = w.Id) };
        insert new Event(Subject = 'sbo', WhatId = a.Id, DurationInMinutes = 30, ActivityDateTime = Datetime.newInstance(2030, 1, 1, 12, 0, 0));
        for (Task t : [SELECT Subject, What.Name, What.Type, Who.Name, Who.Type, Owner.Name, Owner.IsActive, Owner.Type, CreatedBy.Name FROM Task ORDER BY Subject]) {
            out.add(t.Subject + ' what: ' + parentOf(t, 'What') + ' who: ' + parentOf(t, 'Who') + ' owner: ' + parentOf(t, 'Owner') + ' by: ' + parentOf(t, 'CreatedBy'));
        }
        for (Event e : [SELECT What.Name, Owner.Name, Owner.IsActive FROM Event]) out.add('event what: ' + parentOf(e, 'What') + ' owner: ' + parentOf(e, 'Owner'));
        done();
    }

    @IsTest static void asTheNewUser() {
        User u = newUser();
        insert new Sb_Wf__c(Name = 'a mine');
        System.runAs(u) {
            insert new Sb_Wf__c(Name = 'b own');
            read('run as', 'SELECT Name, Owner.Name, Owner.IsActive FROM Sb_Wf__c ORDER BY Name');
        }
        read('after', 'SELECT Name, Owner.Name, Owner.IsActive FROM Sb_Wf__c ORDER BY Name');
        done();
    }
}
