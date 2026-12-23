// Observations are reported through Assert.fail so the recording carries them in the method's message.
@IsTest
private class Tst_SoslToLabel {
    static void seed() {
        Account a = new Account(Name = 'Label Co', Industry = 'Banking');
        Account b = new Account(Name = 'Plain Co');
        insert new List<Account>{ a, b };
        Test.setFixedSearchResults(new List<Id>{ a.Id, b.Id });
    }

    static String show(List<SObject> rows) {
        List<String> out = new List<String>();
        for (SObject r : rows) {
            Account a = (Account) r;
            out.add(a.Name + '/' + a.Industry);
        }
        return String.join(out, ',');
    }

    @IsTest
    static void inlineToLabel() {
        seed();
        List<List<SObject>> r = [FIND 'zzz' IN ALL FIELDS RETURNING Account(Name, toLabel(Industry) ORDER BY Name)];
        Assert.fail('inline ' + show(r[0]));
    }

    @IsTest
    static void stringToLabel() {
        seed();
        List<List<SObject>> r = Search.query('FIND \'zzz\' IN ALL FIELDS RETURNING Account(Name, toLabel(Industry) ORDER BY Name)');
        Assert.fail('string ' + show(r[0]));
    }

    @IsTest
    static void toLabelOnly() {
        seed();
        List<List<SObject>> r = [FIND 'zzz' IN ALL FIELDS RETURNING Account(toLabel(Industry) WHERE Name = 'Label Co')];
        Assert.fail('only ' + ((Account) r[0][0]).Industry);
    }
}
