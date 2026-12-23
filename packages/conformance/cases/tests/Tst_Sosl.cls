@IsTest
private class Tst_Sosl {
    @IsTest
    static void emptyWithoutFixedResults() {
        Account a = new Account(Name = 'Sosl Findme');
        insert a;
        List<List<SObject>> r = [FIND 'Findme' IN ALL FIELDS RETURNING Account(Id, Name)];
        System.assertEquals(1, r.size());
        System.assertEquals(0, r[0].size());
    }

    @IsTest
    static void fixedResultsReturned() {
        Account a = new Account(Name = 'Sosl Fixed');
        insert a;
        Account b = new Account(Name = 'Sosl Other');
        insert b;
        Test.setFixedSearchResults(new List<Id>{ a.Id });
        List<List<SObject>> r = [FIND 'zzz' IN ALL FIELDS RETURNING Account(Id, Name)];
        System.assertEquals(1, r[0].size());
        System.assertEquals(a.Id, r[0][0].Id);
        System.assertEquals('Sosl Fixed', ((Account) r[0][0]).Name);
    }

    @IsTest
    static void fixedResultsFilteredByObject() {
        Account a = new Account(Name = 'Sosl A');
        insert a;
        Contact c = new Contact(LastName = 'Sosl C');
        insert c;
        Test.setFixedSearchResults(new List<Id>{ a.Id, c.Id });
        List<List<SObject>> r = [FIND 'zzz' RETURNING Account(Id), Contact(Id)];
        System.assertEquals(2, r.size());
        System.assertEquals(1, r[0].size());
        System.assertEquals(1, r[1].size());
        System.assertEquals(c.Id, r[1][0].Id);
    }

    @IsTest
    static void searchQueryMethod() {
        Account a = new Account(Name = 'Sosl M');
        insert a;
        Test.setFixedSearchResults(new List<Id>{ a.Id });
        List<List<SObject>> r = Search.query('FIND \'zzz\' RETURNING Account(Id)');
        System.assertEquals(1, r[0].size());
    }

    @IsTest
    static void emptyFixedList() {
        Account a = new Account(Name = 'Sosl E');
        insert a;
        Test.setFixedSearchResults(new List<Id>());
        List<List<SObject>> r = [FIND 'Sosl' RETURNING Account(Id)];
        System.assertEquals(0, r[0].size());
    }

    @IsTest
    static void nullList() {
        Test.setFixedSearchResults(null);
        List<List<SObject>> r = [FIND 'x' RETURNING Account(Id)];
        System.assertEquals(0, r[0].size());
    }

    @IsTest
    static void unknownIdsIgnored() {
        Test.setFixedSearchResults(new List<Id>{ '001000000000001AAA' });
        List<List<SObject>> r = [FIND 'x' RETURNING Account(Id)];
        System.assertEquals(0, r[0].size());
    }

    @IsTest
    static void laterCallReplaces() {
        Account a = new Account(Name = 'Sosl R1');
        insert a;
        Account b = new Account(Name = 'Sosl R2');
        insert b;
        Test.setFixedSearchResults(new List<Id>{ a.Id });
        Test.setFixedSearchResults(new List<Id>{ b.Id });
        List<List<SObject>> r = [FIND 'x' RETURNING Account(Id)];
        System.assertEquals(b.Id, r[0][0].Id);
    }
}
