@IsTest
private class Tst_S88Lookups {
    private static String broken(Id good) {
        String s = good;
        return s.substring(0, 15) + (s.substring(15) == 'AAA' ? 'AAB' : 'AAA');
    }

    private static String put(SObject row, String field, String value) {
        try { row.put(field, value); } catch (Exception e) { return 'put ' + Sb_S88.thrown(e); }
        return Sb_S88.inserted(row);
    }

    private static Id none(String prefix) {
        return Id.valueOf(prefix + '000000000001');
    }

    @IsTest static void badChecksum() {
        Account a = new Account(Name = 'Sbs88');
        insert a;
        Sb_Wf__c w = new Sb_Wf__c(Name = 'Sbs88');
        insert w;
        List<String> out = new List<String>();
        out.add('contact account ' + put(new Contact(LastName = 'Sbs88'), 'AccountId', broken(a.Id)));
        out.add('account parent ' + put(new Account(Name = 'Sbs88'), 'ParentId', broken(a.Id)));
        out.add('custom ' + put(new Sb_Wf__c(Name = 'Sbs88'), 'Parent__c', broken(w.Id)));
        out.add('task what ' + put(new Task(Subject = 'Sbs88'), 'WhatId', broken(a.Id)));
        out.add('owner ' + put(new Account(Name = 'Sbs88'), 'OwnerId', broken(UserInfo.getUserId())));
        out.add('unknown campaign ' + put(new Opportunity(Name = 'Sbs88', StageName = 'Prospecting', CloseDate = Date.today()), 'CampaignId', broken(none('701'))));
        System.assertEquals('', String.join(out, '\n'));
    }

    @IsTest static void nothingThere() {
        List<String> out = new List<String>();
        out.add('account owner group ' + put(new Account(Name = 'Sbs88'), 'OwnerId', none('00G')));
        out.add('custom owner group ' + put(new Sb_Wf__c(Name = 'Sbs88'), 'OwnerId', none('00G')));
        out.add('case owner group ' + put(new Case(), 'OwnerId', none('00G')));
        out.add('lead owner group ' + put(new Lead(LastName = 'Sbs88', Company = 'Sbs88'), 'OwnerId', none('00G')));
        out.add('case owner user ' + put(new Case(), 'OwnerId', none('005')));
        out.add('task owner group ' + put(new Task(Subject = 'Sbs88'), 'OwnerId', none('00G')));
        out.add('account owner org ' + put(new Account(Name = 'Sbs88'), 'OwnerId', none('00D')));
        out.add('opportunity campaign ' + put(new Opportunity(Name = 'Sbs88', StageName = 'Prospecting', CloseDate = Date.today()), 'CampaignId', none('701')));
        out.add('opportunity pricebook ' + put(new Opportunity(Name = 'Sbs88', StageName = 'Prospecting', CloseDate = Date.today()), 'Pricebook2Id', none('01s')));
        out.add('case parent ' + put(new Case(), 'ParentId', none('500')));
        out.add('contact reports to ' + put(new Contact(LastName = 'Sbs88'), 'ReportsToId', none('003')));
        out.add('task who ' + put(new Task(Subject = 'Sbs88'), 'WhoId', none('00Q')));
        out.add('task what case ' + put(new Task(Subject = 'Sbs88'), 'WhatId', none('500')));
        System.assertEquals('', String.join(out, '\n'));
    }

    @IsTest static void deletedTargets() {
        Campaign c = new Campaign(Name = 'Sbs88');
        insert c;
        Case parent = new Case();
        insert parent;
        Sb_Wf__c w = new Sb_Wf__c(Name = 'Sbs88');
        insert w;
        delete new List<SObject>{ c, parent, w };
        List<String> out = new List<String>();
        out.add('campaign ' + put(new Opportunity(Name = 'Sbs88', StageName = 'Prospecting', CloseDate = Date.today()), 'CampaignId', c.Id));
        out.add('case ' + put(new Case(), 'ParentId', parent.Id));
        out.add('custom ' + put(new Sb_Wf__c(Name = 'Sbs88'), 'Parent__c', w.Id));
        System.assertEquals('', String.join(out, '\n'));
    }

    @IsTest static void numbers() {
        List<String> out = new List<String>();
        List<String> given = new List<String>{ '1.005', '1.015', '-1.005', '1.0049', '12.345678' };
        List<Account> rows = new List<Account>();
        for (String g : given) rows.add(new Account(Name = 'Sbs88 number ' + g, Sb_Num__c = Decimal.valueOf(g), AnnualRevenue = Decimal.valueOf(g) + 1.5));
        insert rows;
        out.addAll(Sb_S88.seen);
        for (Integer i = 0; i < rows.size(); i++) out.add(given[i] + ' in memory ' + rows[i].Sb_Num__c + ' ' + rows[i].AnnualRevenue);
        for (Account a : [SELECT Sb_Num__c, AnnualRevenue FROM Account WHERE Name LIKE 'Sbs88 number%' ORDER BY Name]) out.add('read ' + a.Sb_Num__c + ' ' + a.AnnualRevenue);
        out.add('sum ' + [SELECT SUM(Sb_Num__c) total FROM Account WHERE Name LIKE 'Sbs88 number%'][0].get('total'));
        out.add('where exact ' + [SELECT COUNT() FROM Account WHERE Sb_Num__c = 1.005] + ' rounded ' + [SELECT COUNT() FROM Account WHERE Sb_Num__c = 1.01]);
        Opportunity o = new Opportunity(Name = 'Sbs88', StageName = 'Prospecting', CloseDate = Date.today(), Amount = 2.675);
        insert o;
        out.add('amount ' + [SELECT Amount, ExpectedRevenue, Probability FROM Opportunity WHERE Id = :o.Id].Amount);
        Account big = new Account(Name = 'Sbs88 big');
        big.Sb_Num__c = 999999.995;
        out.add('rounds past the digits ' + Sb_S88.inserted(big));
        out.add('negative past the digits ' + Sb_S88.inserted(new Account(Name = 'Sbs88', Sb_Num__c = -1000000)));
        out.add('whole past the digits ' + Sb_S88.inserted(new Account(Name = 'Sbs88', Sb_Num__c = 1234567.5)));
        out.add('most digits ' + Sb_S88.inserted(new Account(Name = 'Sbs88', Sb_Num__c = 999999.994)));
        out.add('currency past the digits ' + Sb_S88.inserted(new Account(Name = 'Sbs88', AnnualRevenue = 1234567890123456789.0)));
        Account had = new Account(Name = 'Sbs88', Sb_Num__c = 1);
        insert had;
        had.Sb_Num__c = 2000000;
        out.add('update past the digits ' + Sb_S88.updated(had));
        System.assertEquals('', String.join(out, '\n'));
    }

    @IsTest static void names() {
        List<String> out = new List<String>();
        Set<String> contactFields = Contact.SObjectType.getDescribe().fields.getMap().keySet();
        out.add('middle ' + contactFields.contains('middlename') + ' suffix ' + contactFields.contains('suffix'));
        List<Contact> contacts = new List<Contact>{
            new Contact(Salutation = 'Dr.', FirstName = 'Ada', LastName = 'Sbs88'),
            new Contact(Salutation = 'Ms.', LastName = 'Sbs88'),
            new Contact(FirstName = ' Ada ', LastName = 'Sbs88')
        };
        insert contacts;
        for (Contact c : [SELECT Name, Salutation, FirstName FROM Contact WHERE Id IN :contacts ORDER BY Id]) out.add('contact "' + c.Name + '" ' + c.Salutation + ' "' + c.FirstName + '"');
        out.add('filtered ' + [SELECT COUNT() FROM Contact WHERE Name = 'Dr. Ada Sbs88'] + ' ' + [SELECT COUNT() FROM Contact WHERE Name = 'Ada Sbs88']);
        Lead l = new Lead(Salutation = 'Prof.', FirstName = 'Bo', LastName = 'Sbs88', Company = 'Sbs88');
        insert l;
        out.add('lead "' + [SELECT Name FROM Lead WHERE Id = :l.Id].Name + '"');
        Account a = new Account(Name = 'Sbs88');
        insert a;
        Case k = new Case(ContactId = contacts[0].Id);
        insert k;
        out.add('through a lookup "' + [SELECT Contact.Name FROM Case WHERE Id = :k.Id].Contact.Name + '"');
        System.assertEquals('', String.join(out, '\n'));
    }

    @IsTest static void blanks() {
        Sb_Wf__c w = new Sb_Wf__c(Name = 'Sbs88', Tags__c = '   ');
        insert w;
        Sb_Wf__c e = new Sb_Wf__c(Name = 'Sbs88', Tags__c = '');
        insert e;
        Task t = new Task(Subject = '   ');
        insert t;
        Task u = new Task(Subject = '');
        insert u;
        List<String> out = new List<String>();
        for (Sb_Wf__c r : [SELECT Tags__c FROM Sb_Wf__c WHERE Id IN :new List<Id>{ w.Id, e.Id } ORDER BY Id]) out.add('multi ' + (r.Tags__c == null ? 'null' : '"' + r.Tags__c + '"'));
        for (Task r : [SELECT Subject FROM Task WHERE Id IN :new List<Id>{ t.Id, u.Id } ORDER BY Id]) out.add('combobox ' + (r.Subject == null ? 'null' : '"' + r.Subject + '"'));
        out.add('null count ' + [SELECT COUNT() FROM Task WHERE Subject = null AND Id IN :new List<Id>{ t.Id, u.Id }]);
        System.assertEquals('', String.join(out, '\n'));
    }
}
