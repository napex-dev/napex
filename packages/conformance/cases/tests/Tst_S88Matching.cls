@IsTest
private class Tst_S88Matching {
    private static String found(Contact probe) {
        Integer size = 0;
        for (Datacloud.DuplicateResult d : Datacloud.FindDuplicates.findDuplicates(new List<Contact>{ probe })[0].getDuplicateResults()) {
            for (Datacloud.MatchResult m : d.getMatchResults()) size += m.getSize();
        }
        return String.valueOf(size);
    }

    private static Contact person(String first, String last) {
        return new Contact(FirstName = first, LastName = last);
    }

    @IsTest static void pairs() {
        Account curators = new Account(Name = 'Quorvane Sbs88');
        Account placed = new Account(Name = 'Trelmont Sbs88');
        Account mailed = new Account(Name = 'Varnholt Sbs88');
        insert new List<Account>{ curators, placed, mailed };
        Database.DMLOptions allow = new Database.DMLOptions();
        allow.DuplicateRuleHeader.allowSave = true;
        List<Contact> stored = new List<Contact>{
            person('Astrid', 'Sbsalfa'), person('Birger', 'Sbsbravo'), person('Cecilie', 'Sbscharlie'), person('Ejnar', 'Sbsecho'),
            person('Frida', 'Sbsfoxtrot')
        };
        stored[0].MailingStreet = '12 Harbour Street'; stored[0].MailingCity = 'Odense'; stored[0].MailingPostalCode = '5000';
        stored[1].Title = 'Curator'; stored[1].AccountId = curators.Id;
        stored[2].AccountId = placed.Id;
        stored[3].MobilePhone = '303-555-0147';
        stored[4].Email = 'frida.one@example.com'; stored[4].AccountId = mailed.Id;
        Database.insert(stored, allow);
        List<String> out = new List<String>();
        Contact p = person('Astrid', 'Sbsalfa'); p.MailingStreet = '12 Harbour Street'; p.MailingCity = 'Odense'; p.MailingPostalCode = '5000';
        out.add('street and city ' + found(p));
        p = person('Birger', 'Sbsbravo'); p.Title = 'Curator'; p.AccountId = curators.Id;
        out.add('title and account ' + found(p));
        p = person('Cecilie', 'Sbscharlie'); p.AccountId = placed.Id;
        out.add('account only ' + found(p));
        p = person('Ejnar', 'Sbsecho'); p.MobilePhone = '303-555-0147';
        out.add('same mobile ' + found(p));
        p = person('Frida', 'Sbsfoxtrot'); p.Email = 'frida.two@example.org'; p.AccountId = mailed.Id;
        out.add('same company other email ' + found(p));
        System.assertEquals('', String.join(out, '\n'));
    }
}
