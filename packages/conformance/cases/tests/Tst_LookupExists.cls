// A lookup set to a well-formed Id of a record that does not exist, or that is deleted. Observations are reported through Assert.fail so the recording carries them in the method's message.
@IsTest
private class Tst_LookupExists {
    static String clean(String text, Id shown) {
        return text.replace(String.valueOf(shown), '<id>').replace(String.valueOf(shown).left(15), '<id15>');
    }

    static String tryInsert(String label, SObject rec, Id shown) {
        try { insert rec; return label + ' insert ok'; }
        catch (DmlException e) { return label + ' insert ' + e.getDmlStatusCode(0) + ' ' + e.getDmlFieldNames(0) + ' ' + clean(e.getDmlMessage(0), shown); }
    }

    static Id unknownOf(SObjectType t) {
        return Id.valueOf(t.getDescribe().getKeyPrefix() + '000000000099AAA');
    }

    @IsTest
    static void unknownLookups() {
        Id unknownAccount = unknownOf(Account.SObjectType);
        Id unknownContact = unknownOf(Contact.SObjectType);
        Id unknownParent = unknownOf(Sb_Parent__c.SObjectType);
        List<String> out = new List<String>();
        out.add(tryInsert('contact account', new Contact(LastName = 'c', AccountId = unknownAccount), unknownAccount));
        out.add(tryInsert('contact reports to', new Contact(LastName = 'c', ReportsToId = unknownContact), unknownContact));
        out.add(tryInsert('account parent', new Account(Name = 'a', ParentId = unknownAccount), unknownAccount));
        out.add(tryInsert('opportunity account', new Opportunity(Name = 'o', StageName = 'Prospecting', CloseDate = Date.today(), AccountId = unknownAccount), unknownAccount));
        out.add(tryInsert('task what', new Task(Subject = 't', WhatId = unknownAccount), unknownAccount));
        out.add(tryInsert('task who', new Task(Subject = 't', WhoId = unknownContact), unknownContact));
        out.add(tryInsert('custom lookup', new Sb_Child__c(Parent__c = unknownParent), unknownParent));
        Account real = new Account(Name = 'real');
        insert real;
        Contact c = new Contact(LastName = 'c2', AccountId = real.Id);
        insert c;
        c.AccountId = unknownAccount;
        try { update c; out.add('update ok'); } catch (DmlException e) { out.add('update ' + e.getDmlStatusCode(0) + ' ' + e.getDmlFieldNames(0) + ' ' + clean(e.getDmlMessage(0), unknownAccount)); }
        Database.SaveResult[] srs = Database.insert(new List<Contact>{ new Contact(LastName = 'ok1'), new Contact(LastName = 'bad', AccountId = unknownAccount), new Contact(LastName = 'ok2', AccountId = real.Id) }, false);
        for (Database.SaveResult sr : srs) out.add('partial ' + sr.isSuccess() + (sr.isSuccess() ? '' : ' ' + sr.getErrors()[0].getStatusCode() + ' ' + sr.getErrors()[0].getFields() + ' ' + clean(sr.getErrors()[0].getMessage(), unknownAccount)));
        try { insert new Contact(LastName = 'x', AccountId = unknownAccount); } catch (DmlException e) { out.add('statement message ' + clean(e.getMessage(), unknownAccount)); }
        Assert.fail(String.join(out, ' | '));
    }

    @IsTest
    static void deletedLookup() {
        Account gone = new Account(Name = 'gone');
        insert gone;
        delete gone;
        List<String> out = new List<String>();
        out.add(tryInsert('contact account', new Contact(LastName = 'c', AccountId = gone.Id), gone.Id));
        out.add(tryInsert('task what', new Task(Subject = 't', WhatId = gone.Id), gone.Id));
        Sb_Parent__c p = new Sb_Parent__c(Name = 'p');
        insert p;
        delete p;
        out.add(tryInsert('custom lookup', new Sb_Child__c(Parent__c = p.Id), p.Id));
        Assert.fail(String.join(out, ' | '));
    }
}
