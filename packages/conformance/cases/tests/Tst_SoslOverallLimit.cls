// Observations are reported through Assert.fail so the recording carries them in the method's message.
@IsTest
private class Tst_SoslOverallLimit {
    @IsTest
    static void orderByNullsAndOverallLimit() {
        Account acc = new Account(Name = 'Sosl Acc');
        insert acc;
        List<Contact> cs = new List<Contact>{
            new Contact(FirstName = 'Cara', LastName = 'Zeta', AccountId = acc.Id),
            new Contact(FirstName = 'Abe', LastName = 'Alpha'),
            new Contact(FirstName = 'Bea', LastName = 'Mid', AccountId = acc.Id)
        };
        insert cs;
        List<Id> ids = new List<Id>();
        for (Contact c : cs) ids.add(c.Id);
        Test.setFixedSearchResults(ids);
        List<List<SObject>> r = [FIND 'zzz' IN ALL FIELDS RETURNING Contact(LastName, Account.Name ORDER BY Account.Name NULLS FIRST, LastName), Account(Name) LIMIT 2];
        List<String> names = new List<String>();
        for (SObject s : r[0]) names.add(((Contact) s).LastName);
        Assert.fail('overall limit ' + String.join(names, ',') + ' accounts ' + r[1].size());
    }
}
