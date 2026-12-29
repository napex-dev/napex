// What a save does with a record whose owner was deactivated after it got the record.
// Observations are reported through Assert.fail so the recording carries them in the method's message.
@IsTest
private class Tst_InactiveOwner {
    static List<String> out = new List<String>();
    static User owner;
    static User other;

    static User newUser(String key, Boolean active) {
        Id profile = [SELECT Id FROM Profile WHERE Name = 'System Administrator'].Id;
        User u = new User(LastName = 'Sbi ' + key, Alias = 'sbi' + key, Email = 'sbi@example.com', Username = 'inactive.owner.' + key + '@example.com.sbx', ProfileId = profile, TimeZoneSidKey = 'Europe/Copenhagen', LocaleSidKey = 'da_DK', EmailEncodingKey = 'UTF-8', LanguageLocaleKey = 'en_US', IsActive = active);
        System.runAs(new User(Id = UserInfo.getUserId())) {
            insert u;
        }
        return u;
    }

    static void seed() {
        owner = newUser('a', true);
        other = newUser('b', false);
    }

    static void deactivate() {
        System.runAs(new User(Id = UserInfo.getUserId())) {
            owner.IsActive = false;
            update owner;
        }
    }

    static String masked(String text) {
        for (User u : new List<User>{ owner, other }) text = text.replace(u.Id, '<' + u.Alias + '>').replace(String.valueOf(u.Id).left(15), '<' + u.Alias + '>');
        return text.replaceAll('01I[a-zA-Z0-9]{12}', '<entity Id>');
    }

    static void save(String label, String verb, SObject record) {
        try {
            if (verb == 'insert') insert record;
            else if (verb == 'update') update record;
            else if (verb == 'upsert') Database.upsert(record);
            else if (verb == 'delete') delete record;
            else undelete record;
            out.add(label + ' ok');
        } catch (DmlException e) {
            out.add(label + ' ' + e.getDmlStatusCode(0) + ' ' + e.getDmlFieldNames(0) + ' ' + masked(e.getDmlMessage(0)));
        }
    }

    static String ownerOf(Id id) {
        SObject r = Database.query('SELECT OwnerId FROM ' + id.getSObjectType() + ' WHERE Id = :id ALL ROWS');
        Id held = (Id) r.get('OwnerId');
        return held == owner.Id ? '<sbia>' : held == other.Id ? '<sbib>' : held == UserInfo.getUserId() ? 'me' : 'another';
    }

    static SObject changed(SObject record, String field, String value) {
        SObject r = record.getSObjectType().newSObject(record.Id);
        r.put(field, value);
        return r;
    }

    static SObject owned(SObject record, String field, Id to) {
        SObject r = changed(record, field, 'new owner');
        r.put('OwnerId', to);
        return r;
    }

    static void forms(List<SObject> records, String field) {
        for (SObject r : records) r.put('OwnerId', owner.Id);
        insert records;
        deactivate();
        save('plain', 'update', changed(records[0], field, 'plain'));
        save('bare', 'update', records[0].getSObjectType().newSObject(records[0].Id));
        save('upsert', 'upsert', changed(records[0], field, 'upsert'));
        save('same', 'update', owned(records[1], field, owner.Id));
        SObject queried = Database.query('SELECT Id, OwnerId FROM ' + records[2].Id.getSObjectType() + ' WHERE Id = \'' + records[2].Id + '\'');
        queried.put(field, 'queried');
        save('queried', 'update', queried);
        save('other', 'update', owned(records[3], field, other.Id));
        save('me', 'update', owned(records[4], field, UserInfo.getUserId()));
        save('back', 'update', owned(records[4], field, owner.Id));
        out.add('owners ' + ownerOf(records[0].Id) + ' ' + ownerOf(records[3].Id) + ' ' + ownerOf(records[4].Id));
        save('delete', 'delete', records[5].getSObjectType().newSObject(records[5].Id));
        save('undelete', 'undelete', records[5].getSObjectType().newSObject(records[5].Id));
        out.add('owner ' + ownerOf(records[5].Id));
    }

    static List<SObject> six(SObject model) {
        List<SObject> records = new List<SObject>();
        for (Integer i = 0; i < 6; i++) records.add(model.clone(false, true));
        return records;
    }

    static void done() {
        Assert.fail(String.join(out, ' | '));
    }

    static SObject held(SObject record) {
        record.put('OwnerId', owner.Id);
        insert record;
        deactivate();
        return record;
    }

    @IsTest
    static void customObject() {
        seed();
        forms(six(new Sb_Parent__c(Name = 'p')), 'Name');
        done();
    }

    @IsTest
    static void account() {
        seed();
        forms(six(new Account(Name = 'a')), 'Description');
        done();
    }

    @IsTest
    static void contact() {
        seed();
        forms(six(new Contact(LastName = 'c')), 'Description');
        done();
    }

    @IsTest
    static void opportunity() {
        seed();
        forms(six(new Opportunity(Name = 'o', StageName = 'Prospecting', CloseDate = Date.newInstance(2030, 1, 1))), 'Description');
        done();
    }

    @IsTest
    static void supportCase() {
        seed();
        forms(six(new Case(Subject = 'k')), 'Description');
        done();
    }

    @IsTest
    static void task() {
        seed();
        forms(six(new Task(Subject = 't')), 'Description');
        done();
    }

    @IsTest
    static void event() {
        seed();
        forms(six(new Event(Subject = 'e', ActivityDateTime = Datetime.newInstance(2030, 1, 1, 12, 0, 0), DurationInMinutes = 30)), 'Description');
        done();
    }

    @IsTest
    static void lead() {
        seed();
        forms(six(new Lead(LastName = 'l', Company = 'c')), 'Description');
        done();
    }

    @IsTest
    static void campaign() {
        seed();
        forms(six(new Campaign(Name = 'm')), 'Description');
        done();
    }

    @IsTest
    static void contract() {
        seed();
        Account a = new Account(Name = 'a');
        insert a;
        forms(six(new Contract(AccountId = a.Id)), 'Description');
        done();
    }

    @IsTest
    static void order() {
        seed();
        Account a = new Account(Name = 'a');
        insert a;
        forms(six(new Order(AccountId = a.Id, Status = 'Draft', EffectiveDate = Date.newInstance(2030, 1, 1))), 'Description');
        done();
    }

    @IsTest
    static void newRecords() {
        seed();
        Account a = new Account(Name = 'a');
        insert a;
        List<SObject> records = new List<SObject>{ new Sb_Parent__c(Name = 'p'), new Account(Name = 'b'), new Contact(LastName = 'c'), new Opportunity(Name = 'o', StageName = 'Prospecting', CloseDate = Date.newInstance(2030, 1, 1)), new Case(Subject = 'k'), new Task(Subject = 't'), new Event(Subject = 'e', ActivityDateTime = Datetime.newInstance(2030, 1, 1, 12, 0, 0), DurationInMinutes = 30), new Lead(LastName = 'l', Company = 'c'), new Campaign(Name = 'm'), new Contract(AccountId = a.Id), new Order(AccountId = a.Id, Status = 'Draft', EffectiveDate = Date.newInstance(2030, 1, 1)) };
        for (SObject r : records) {
            r.put('OwnerId', other.Id);
            save(String.valueOf(r.getSObjectType()), 'insert', r);
        }
        done();
    }

    static void rollups(Id parent) {
        Sb_Parent__c p = [SELECT Children__c, Total__c FROM Sb_Parent__c WHERE Id = :parent];
        out.add('rollups ' + p.Children__c + ' ' + p.Total__c);
    }

    @IsTest
    static void detailsOfCustomObject() {
        seed();
        SObject p = held(new Sb_Parent__c(Name = 'p'));
        Sb_Child__c kid = new Sb_Child__c(Parent__c = p.Id, Amount__c = 5);
        save('detail insert', 'insert', kid);
        rollups(p.Id);
        save('detail update', 'update', new Sb_Child__c(Id = kid.Id, Amount__c = 7));
        rollups(p.Id);
        save('detail delete', 'delete', new Sb_Child__c(Id = kid.Id));
        rollups(p.Id);
        save('detail undelete', 'undelete', new Sb_Child__c(Id = kid.Id));
        rollups(p.Id);
        save('task', 'insert', new Task(Subject = 't', WhatId = p.Id));
        done();
    }

    @IsTest
    static void childrenOfAccount() {
        seed();
        Id a = held(new Account(Name = 'a')).Id;
        save('contact', 'insert', new Contact(LastName = 'c', AccountId = a));
        save('opportunity', 'insert', new Opportunity(Name = 'o', StageName = 'Prospecting', CloseDate = Date.newInstance(2030, 1, 1), AccountId = a));
        save('case', 'insert', new Case(Subject = 'k', AccountId = a));
        save('task', 'insert', new Task(Subject = 't', WhatId = a));
        save('child account', 'insert', new Account(Name = 'b', ParentId = a));
        out.add('owner ' + ownerOf(a));
        done();
    }

    @IsTest
    static void childrenOfContact() {
        seed();
        Id c = held(new Contact(LastName = 'c')).Id;
        save('case', 'insert', new Case(Subject = 'k', ContactId = c));
        save('task', 'insert', new Task(Subject = 't', WhoId = c));
        save('report', 'insert', new Contact(LastName = 'r', ReportsToId = c));
        done();
    }

    @IsTest
    static void childrenOfOpportunity() {
        seed();
        Contact c = new Contact(LastName = 'c');
        insert c;
        Id o = held(new Opportunity(Name = 'o', StageName = 'Prospecting', CloseDate = Date.newInstance(2030, 1, 1))).Id;
        save('role', 'insert', new OpportunityContactRole(OpportunityId = o, ContactId = c.Id));
        save('detail', 'insert', new Sb_OppKid__c(Opportunity__c = o));
        save('task', 'insert', new Task(Subject = 't', WhatId = o));
        done();
    }

    @IsTest
    static void childrenOfCase() {
        seed();
        Id k = held(new Case(Subject = 'k')).Id;
        save('comment', 'insert', new CaseComment(ParentId = k, CommentBody = 'b'));
        save('task', 'insert', new Task(Subject = 't', WhatId = k));
        save('child case', 'insert', new Case(Subject = 'j', ParentId = k));
        done();
    }
}
