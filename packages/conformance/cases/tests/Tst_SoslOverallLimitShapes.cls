// How the overall LIMIT after the last RETURNING clause cuts the results (follows tests/Tst_SoslOverallLimit). Observations are reported through Assert.fail.
@IsTest
private class Tst_SoslOverallLimitShapes {
    static String show(List<List<SObject>> r) {
        List<String> parts = new List<String>();
        for (List<SObject> l : r) {
            List<String> names = new List<String>();
            for (SObject s : l) names.add(s instanceof Contact ? ((Contact) s).LastName : ((Account) s).Name);
            parts.add(String.join(names, ','));
        }
        return String.join(parts, ' / ');
    }

    @IsTest
    static void fewerRowsThanTheShare() {
        List<Account> accs = new List<Account>{ new Account(Name = 'A1'), new Account(Name = 'A2'), new Account(Name = 'A3'), new Account(Name = 'A4') };
        insert accs;
        Contact c = new Contact(LastName = 'C1');
        insert c;
        List<Id> ids = new List<Id>{ c.Id };
        for (Account a : accs) ids.add(a.Id);
        Test.setFixedSearchResults(ids);
        List<String> out = new List<String>();
        out.add('1 ' + show([FIND 'zzz' IN ALL FIELDS RETURNING Contact(LastName ORDER BY LastName), Account(Name ORDER BY Name) LIMIT 4]));
        out.add('2 ' + show([FIND 'zzz' IN ALL FIELDS RETURNING Contact(LastName ORDER BY LastName), Account(Name ORDER BY Name) LIMIT 3]));
        out.add('3 ' + show([FIND 'zzz' IN ALL FIELDS RETURNING Account(Name ORDER BY Name), Contact(LastName ORDER BY LastName) LIMIT 4]));
        out.add('4 ' + show([FIND 'zzz' IN ALL FIELDS RETURNING Contact(LastName ORDER BY LastName), Lead(LastName), Account(Name ORDER BY Name) LIMIT 5]));
        Assert.fail(String.join(out, '\n'));
    }

    @IsTest
    static void shapes() {
        List<Account> accs = new List<Account>{ new Account(Name = 'A1'), new Account(Name = 'A2'), new Account(Name = 'A3') };
        insert accs;
        List<Contact> cs = new List<Contact>{ new Contact(LastName = 'C3'), new Contact(LastName = 'C1'), new Contact(LastName = 'C2') };
        insert cs;
        List<Id> ids = new List<Id>();
        for (Account a : accs) ids.add(a.Id);
        for (Contact c : cs) ids.add(c.Id);
        Test.setFixedSearchResults(ids);
        List<String> out = new List<String>();
        out.add('1 ' + show([FIND 'zzz' IN ALL FIELDS RETURNING Contact(LastName ORDER BY LastName), Account(Name ORDER BY Name) LIMIT 2]));
        out.add('2 ' + show([FIND 'zzz' IN ALL FIELDS RETURNING Contact(LastName ORDER BY LastName), Account(Name ORDER BY Name) LIMIT 4]));
        out.add('3 ' + show([FIND 'zzz' IN ALL FIELDS RETURNING Contact(LastName ORDER BY LastName) LIMIT 2]));
        out.add('4 ' + show([FIND 'zzz' IN ALL FIELDS RETURNING Contact(LastName ORDER BY LastName LIMIT 1), Account(Name ORDER BY Name) LIMIT 3]));
        out.add('5 ' + show([FIND 'zzz' IN ALL FIELDS RETURNING Account(Name ORDER BY Name), Contact(LastName ORDER BY LastName) LIMIT 1]));
        out.add('6 ' + show([FIND 'zzz' IN ALL FIELDS RETURNING Contact(LastName ORDER BY LastName), Account(Name ORDER BY Name) LIMIT 100]));
        out.add('7 ' + show([FIND 'zzz' IN ALL FIELDS RETURNING Contact(LastName ORDER BY LastName), Account(Name ORDER BY Name) LIMIT 5]));
        Integer lim = 2;
        out.add('8 ' + show([FIND 'zzz' IN ALL FIELDS RETURNING Contact(LastName ORDER BY LastName), Account(Name ORDER BY Name) LIMIT :lim]));
        Assert.fail(String.join(out, '\n'));
    }
}
