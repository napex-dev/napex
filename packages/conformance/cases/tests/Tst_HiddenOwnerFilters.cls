// Conditions, orders and Apex reads of an owner that tests/Tst_HiddenOwner finds hidden.
// Observations are reported through Assert.fail so the recording carries them in the method's message.
@IsTest
private class Tst_HiddenOwnerFilters {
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

    static void matched(String cond) {
        try {
            List<String> names = new List<String>();
            for (SObject r : Database.query('SELECT Name FROM Sb_Wf__c WHERE ' + cond + ' ORDER BY Name')) names.add((String) r.get('Name'));
            out.add(cond + ' -> ' + String.join(names, ','));
        } catch (Exception e) {
            out.add(cond + ' ' + e.getTypeName() + ': ' + e.getMessage());
        }
    }

    @IsTest static void conditions() {
        seedOwners();
        Id me = UserInfo.getUserId();
        matched('Owner.IsActive != true');
        matched('NOT Owner.IsActive = true');
        matched('NOT Owner.Name = null');
        matched('NOT Owner.Name = \'x\'');
        matched('Owner.Name != \'x\'');
        matched('Owner.Name = \'x\' OR Name = \'a mine\'');
        matched('Name = \'a mine\' OR Name = \'b new\' OR Owner.IsActive = true');
        matched('Name = \'a mine\' AND (Owner.IsActive = true OR OwnerId != null)');
        matched('Owner.Name IN (\'x\', null)');
        matched('Owner.Name NOT IN (\'x\')');
        matched('Owner.Name LIKE \'%\'');
        matched('NOT Owner.Name LIKE \'x%\'');
        matched('Owner.Id = \'' + me + '\'');
        matched('OwnerId = \'' + me + '\'');
        matched('Owner.FirstName = null');
        matched('Parent__r.Owner.Name = null');
        matched('Parent__r.Owner.Name != null');
        matched('Parent__r.OwnerId != null');
        done();
    }

    @IsTest static void negations() {
        seedOwners();
        matched('NOT Owner.Name != null');
        matched('NOT Owner.Name != \'x\'');
        matched('NOT Owner.Name IN (\'x\')');
        matched('NOT Owner.Name NOT IN (\'x\')');
        matched('NOT Owner.IsActive = false');
        matched('NOT Owner.IsActive != true');
        matched('NOT (Owner.Name = \'x\' OR Name = \'b new\')');
        matched('NOT (Owner.Name != null AND Name = \'a mine\')');
        matched('NOT (NOT Owner.Name != null)');
        matched('NOT (NOT Owner.Name = \'x\')');
        matched('NOT Owner.Type = \'Queue\'');
        matched('Owner.Type != \'Queue\'');
        done();
    }

    @IsTest static void elsewhere() {
        seedOwners();
        Sb_Wf__c other = new Sb_Wf__c(Name = 'c other');
        insert other;
        matched('Parent__r.Owner.IsActive = true');
        matched('Parent__r.Owner.IsActive = false');
        matched('Parent__r.Owner.LastName = \'x\' OR Name = \'a mine\'');
        for (Sb_Wf__c p : [SELECT Name, (SELECT Name FROM Children__r WHERE Owner.IsActive = true ORDER BY Name) FROM Sb_Wf__c WHERE Name = 'a mine']) {
            for (SObject r : p.getSObjects('Children__r')) out.add('child ' + r.get('Name'));
        }
        Sb_Wf__c mine = [SELECT Id FROM Sb_Wf__c WHERE Name = 'a mine'];
        update new Sb_Wf__c(Id = mine.Id, Parent__c = null);
        update new Sb_Wf__c(Id = [SELECT Id FROM Sb_Wf__c WHERE Name = 'b new'].Id, Parent__c = other.Id);
        update new Sb_Wf__c(Id = [SELECT Id FROM Sb_Wf__c WHERE Name = 'e made'].Id, Parent__c = [SELECT Id FROM Sb_Wf__c WHERE Name = 'b new'].Id);
        matched('Parent__r.Owner.Name = null');
        matched('Parent__r.Owner.Name != null');
        done();
    }

    @IsTest static void apexReads() {
        seedOwners();
        for (Sb_Wf__c r : [SELECT Name, Owner.Name, Owner.IsActive, Owner.Type, Owner.Username FROM Sb_Wf__c ORDER BY Name]) {
            String line = r.Name + ' held=' + (r.Owner != null) + ' populated=' + r.getPopulatedFieldsAsMap().containsKey('Owner');
            try {
                line += ' active=' + r.Owner.IsActive + ' name=' + (r.Owner.Name == null ? 'null' : 'set') + ' type=' + r.Owner.Type;
            } catch (Exception e) {
                line += ' ' + e.getTypeName() + ': ' + e.getMessage();
            }
            out.add(line);
        }
        Sb_Wf__c mine = [SELECT Name, Owner.Name, Owner.IsActive FROM Sb_Wf__c WHERE Name = 'a mine'];
        out.add(JSON.serialize(mine).contains('"Owner":') ? JSON.serialize(mine).substringAfter('"Owner":').substring(0, 4) : 'no Owner key');
        done();
    }

    @IsTest static void ordersAndGroups() {
        seedOwners();
        for (Sb_Wf__c r : [SELECT Name, Owner.Name FROM Sb_Wf__c ORDER BY Owner.Name, Name]) out.add(r.Name + (r.Owner == null ? ' hidden' : ' held'));
        grouped('SELECT Owner.Name n, COUNT(Id) c FROM Sb_Wf__c WHERE Owner.IsActive = true GROUP BY Owner.Name ORDER BY Owner.Name');
        grouped('SELECT Owner.LastName n, COUNT(Id) c FROM Sb_Wf__c GROUP BY Owner.LastName ORDER BY Owner.LastName');
        grouped('SELECT COUNT(Owner.LastName) c, COUNT(Owner.ProfileId) p, MAX(Owner.LastName) m FROM Sb_Wf__c');
        done();
    }

    @IsTest static void subqueryAndOtherOwners() {
        seedOwners();
        Account a = new Account(Name = 'sbo');
        insert a;
        insert new Contact(LastName = 'sbo', AccountId = a.Id);
        for (Sb_Wf__c p : [SELECT Name, (SELECT Name, Owner.Name FROM Children__r ORDER BY Name) FROM Sb_Wf__c WHERE Name = 'a mine']) {
            for (SObject r : p.getSObjects('Children__r')) out.add('child ' + r.get('Name') + ': ' + parentOf(r, 'Owner'));
        }
        out.add('contact ' + [SELECT COUNT() FROM Contact WHERE Owner.IsActive = true] + ' account ' + [SELECT COUNT() FROM Account WHERE Owner.Name != null] + ' created by ' + [SELECT COUNT() FROM Sb_Wf__c WHERE CreatedBy.IsActive = true]);
        Group g = [SELECT Name, Type FROM Group WHERE DeveloperName = 'Sb_Wf_Queue'];
        User me = [SELECT IsActive, Name FROM User WHERE Id = :UserInfo.getUserId()];
        out.add('direct ' + (g.Name == null ? 'null' : 'set') + ' ' + g.Type + ' ' + me.IsActive);
        done();
    }

    @IsTest static void updatedInTest() {
        System.runAs(new User(Id = UserInfo.getUserId())) {
            update new User(Id = UserInfo.getUserId(), Title = 'Sbo');
        }
        insert new Sb_Wf__c(Name = 'a mine');
        read('updated', 'SELECT Name, Owner.Name FROM Sb_Wf__c');
        done();
    }

    @IsTest static void otherQueries() {
        seedOwners();
        Sb_Wf__c mine = [SELECT Id FROM Sb_Wf__c WHERE Name = 'a mine'];
        insert new Sb_Wf__c(Name = 'f mine child', Parent__c = mine.Id);
        matched('(NOT Owner.Name = \'x\') AND Owner.IsActive = true');
        matched('(NOT Owner.Name = \'x\') AND Name != \'b new\'');
        for (Sb_Wf__c p : [SELECT Name, (SELECT Name, Owner.Name FROM Children__r ORDER BY Name) FROM Sb_Wf__c WHERE Id = :mine.Id]) {
            for (SObject r : p.getSObjects('Children__r')) out.add('child ' + r.get('Name') + ': ' + parentOf(r, 'Owner'));
        }
        for (Sb_Wf__c p : [SELECT Name, (SELECT Name FROM Children__r WHERE Owner.IsActive = true ORDER BY Name) FROM Sb_Wf__c WHERE Id = :mine.Id]) {
            for (SObject r : p.getSObjects('Children__r')) out.add('filtered child ' + r.get('Name'));
        }
        Account a = new Account(Name = 'sbo');
        insert a;
        insert new Case(Subject = 'sbo', AccountId = a.Id);
        out.add('semi join ' + [SELECT COUNT() FROM Account WHERE Id IN (SELECT AccountId FROM Case WHERE Owner.IsActive = true)]);
        out.add('anti join ' + [SELECT COUNT() FROM Account WHERE Id NOT IN (SELECT AccountId FROM Case WHERE Owner.IsActive = true)]);
        Iterator<SObject> it = Database.getQueryLocator('SELECT Name, Owner.Name FROM Sb_Wf__c WHERE Name = \'a mine\'').iterator();
        SObject row = it.next();
        out.add('locator ' + parentOf(row, 'Owner'));
        Test.setFixedSearchResults(new List<Id>{ [SELECT Id FROM Case WHERE Subject = 'sbo'].Id });
        List<List<SObject>> found = [FIND 'sbo' IN ALL FIELDS RETURNING Case(Subject, Owner.Name)];
        for (SObject r : found[0]) out.add('search ' + parentOf(r, 'Owner'));
        done();
    }

    @IsTest static void updatedQueue() {
        Id queue = [SELECT Id FROM Group WHERE DeveloperName = 'Sb_Wf_Queue'].Id;
        System.runAs(new User(Id = UserInfo.getUserId())) {
            update new Group(Id = queue, Email = 'sbo@example.com');
        }
        insert new Sb_Wf__c(Name = 'd queue', OwnerId = queue);
        read('updated queue', 'SELECT Name, Owner.Name FROM Sb_Wf__c');
        done();
    }

    @IsTest static void missingParents() {
        seedOwners();
        insert new Task(Subject = 'sbo lone');
        matched('Parent__r.Name = null');
        matched('Parent__r.Name = \'x\' OR Name = \'a mine\'');
        matched('NOT Parent__r.Owner.Name = \'x\'');
        matched('(Parent__r.Owner.Name = \'x\' OR Name != null) AND Parent__c = null');
        out.add('lone what ' + [SELECT COUNT() FROM Task WHERE What.Name = null] + ' who ' + [SELECT COUNT() FROM Task WHERE Who.Name = null] + ' or ' + [SELECT COUNT() FROM Task WHERE What.Name = 'x' OR Subject = 'sbo lone']);
        done();
    }

    @IsTest static void shares() {
        User u = newUser();
        insert new List<Sb_Private__c>{ new Sb_Private__c(Name = 'a mine'), new Sb_Private__c(Name = 'b new', OwnerId = u.Id) };
        for (Sb_Private__Share s : [SELECT Parent.Name, UserOrGroup.Name, UserOrGroup.IsActive FROM Sb_Private__Share ORDER BY Parent.Name]) out.add(s.Parent.Name + ': ' + parentOf(s, 'UserOrGroup'));
        out.add('active ' + [SELECT COUNT() FROM Sb_Private__Share WHERE UserOrGroup.IsActive = true]);
        done();
    }
}
