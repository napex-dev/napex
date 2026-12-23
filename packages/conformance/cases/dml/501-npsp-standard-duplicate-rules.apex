// The standard duplicate rules of a new org (Account, Contact, Lead) on an Apex save: what a second record like a stored one meets.
List<String> out = new List<String>();
Database.DMLOptions allow = new Database.DMLOptions();
allow.DuplicateRuleHeader.allowSave = true;
List<List<SObject>> pairs = new List<List<SObject>>{
    new List<SObject>{ new Account(Name = 'Sbstd Quillon'), new Account(Name = 'Sbstd Quillon') },
    new List<SObject>{ new Account(Name = 'Sbstd Varrow', BillingStreet = '12 Elm Street', BillingCity = 'Tacoma', BillingPostalCode = '98402', Phone = '2535550188'), new Account(Name = 'Sbstd Varrow', BillingStreet = '12 Elm Street', BillingCity = 'Tacoma', BillingPostalCode = '98402', Phone = '2535550188') },
    new List<SObject>{ new Contact(LastName = 'Sbstdmorrin'), new Contact(LastName = 'Sbstdmorrin') },
    new List<SObject>{ new Contact(FirstName = 'Ysolde', LastName = 'Sbstdkettering'), new Contact(FirstName = 'Ysolde', LastName = 'Sbstdkettering') },
    new List<SObject>{ new Contact(LastName = 'Sbstdpemberly', Email = 'sbstd.pemberly@example.com'), new Contact(LastName = 'Sbstdpemberly', Email = 'sbstd.pemberly@example.com') },
    new List<SObject>{ new Contact(FirstName = 'Orsolya', LastName = 'Sbstdvance', Email = 'sbstd.vance@example.com'), new Contact(FirstName = 'Orsolya', LastName = 'Sbstdvance', Email = 'sbstd.vance@example.com') },
    new List<SObject>{ new Contact(FirstName = 'Benedek', LastName = 'Sbstdashby', Email = 'sbstd.ashby@example.com'), new Contact(FirstName = 'Benedek', LastName = 'Sbstdashby', Email = 'sbstd.other@example.com') },
    new List<SObject>{ new Lead(LastName = 'Sbstdholloway', Company = 'Sbstd Ferrin'), new Lead(LastName = 'Sbstdholloway', Company = 'Sbstd Ferrin') },
    new List<SObject>{ new Lead(FirstName = 'Ilona', LastName = 'Sbstdmarsh', Company = 'Sbstd Orlin', Email = 'sbstd.marsh@example.com'), new Lead(FirstName = 'Ilona', LastName = 'Sbstdmarsh', Company = 'Sbstd Orlin', Email = 'sbstd.marsh@example.com') }
};
Integer n = 0;
for (List<SObject> pair : pairs) {
    n++;
    Database.SaveResult first = Database.insert(pair[0], allow);
    Database.SaveResult second = Database.insert(pair[1], false);
    String line = n + ' ' + pair[0].getSObjectType() + ' first ' + first.isSuccess() + ' second ' + second.isSuccess();
    if (!second.isSuccess()) {
        Database.Error e = second.getErrors()[0];
        line += ' ' + e.getStatusCode() + ' | ' + e.getMessage() + ' | ' + e.getFields();
        if (e instanceof Database.DuplicateError) {
            Datacloud.DuplicateResult dr = ((Database.DuplicateError) e).getDuplicateResult();
            line += ' | rule ' + dr.getDuplicateRule() + ' allowSave ' + dr.isAllowSave();
            for (Datacloud.MatchResult mr : dr.getMatchResults()) line += ' | match ' + mr.getRule() + ' size ' + mr.getSize();
        }
    }
    out.add(line);
}
List<Database.SaveResult> same = Database.insert(new List<Contact>{
    new Contact(FirstName = 'Zelmira', LastName = 'Sbstdquint', Email = 'sbstd.quint@example.com'),
    new Contact(FirstName = 'Zelmira', LastName = 'Sbstdquint', Email = 'sbstd.quint@example.com')
}, false);
out.add('same call ' + same[0].isSuccess() + ' ' + same[1].isSuccess());
for (String s : out) System.debug(s);
