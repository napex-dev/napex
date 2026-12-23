// Observations are reported through Assert.fail so the recording carries them in the method's message.
@IsTest
private class Tst_SoslReturningClauses {
    static List<Contact> seed() {
        Account acc = new Account(Name = 'Sosl Acc');
        insert acc;
        List<Contact> cs = new List<Contact>{
            new Contact(FirstName = 'Cara', LastName = 'Zeta', Email = 'z@example.com', AccountId = acc.Id),
            new Contact(FirstName = 'Abe', LastName = 'Alpha', Email = 'a@example.com'),
            new Contact(FirstName = 'Bea', LastName = 'Mid', Email = 'm@example.com', AccountId = acc.Id)
        };
        insert cs;
        List<Id> ids = new List<Id>();
        for (Contact c : cs) ids.add(c.Id);
        Test.setFixedSearchResults(ids);
        return cs;
    }

    static String names(List<SObject> rows) {
        List<String> out = new List<String>();
        for (SObject r : rows) {
            Contact c = (Contact) r;
            out.add(c.LastName + (c.Account == null ? '' : '@' + c.Account.Name));
        }
        return String.join(out, ',');
    }

    @IsTest
    static void orderByAndLimit() {
        seed();
        String term = 'zzz*';
        List<Contact> r = (List<Contact>) [FIND :term IN ALL FIELDS RETURNING Contact(Id, Name, LastName, Email, Account.Name ORDER BY Name LIMIT 2)][0];
        Assert.fail('order+limit ' + names(r));
    }

    @IsTest
    static void whereClause() {
        seed();
        List<List<SObject>> r = [FIND 'zzz' IN ALL FIELDS RETURNING Contact(LastName, Account.Name WHERE AccountId != null ORDER BY LastName DESC)];
        Assert.fail('where ' + names(r[0]));
    }

    @IsTest
    static void offsetAndLimitVariable() {
        seed();
        Integer lim = 1;
        List<List<SObject>> r = [FIND 'zzz' IN ALL FIELDS RETURNING Contact(LastName, Account.Name ORDER BY LastName LIMIT :lim OFFSET 1)];
        Assert.fail('offset ' + names(r[0]));
    }

    static final Integer MAX_RESULTS = 2;

    @IsTest
    static void limitStaticConstant() {
        seed();
        String term = 'zzz*';
        List<List<SObject>> r = [FIND :term IN ALL FIELDS RETURNING Contact(Id, LastName, Account.Name ORDER BY LastName LIMIT :MAX_RESULTS)];
        Assert.fail('constant ' + names(r[0]));
    }

    @IsTest
    static void usingListView() {
        seed();
        try {
            List<List<SObject>> r = Search.query('FIND \'zzz\' IN ALL FIELDS RETURNING Contact(LastName, Account.Name USING ListView = Recent)');
            Assert.fail('using ' + names(r[0]));
        } catch (AssertException e) {
            throw e;
        } catch (Exception e) {
            Assert.fail('using ' + e.getTypeName() + ' ' + e.getMessage());
        }
    }
}
