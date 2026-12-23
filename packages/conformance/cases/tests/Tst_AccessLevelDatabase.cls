@IsTest
private class Tst_AccessLevelDatabase {
    @IsTest
    static void systemModeDml() {
        Account a = new Account(Name = 'sys');
        Database.SaveResult s = Database.insert(a, false, AccessLevel.SYSTEM_MODE);
        System.assert(s.isSuccess());
        a.Name = 'sys2';
        Database.DmlOptions o = new Database.DmlOptions();
        o.optAllOrNone = false;
        System.assert(Database.update(a, o, AccessLevel.SYSTEM_MODE).isSuccess());
        System.assert(Database.upsert(a, false, AccessLevel.SYSTEM_MODE).isSuccess());
        System.assertEquals(3, Limits.getDmlStatements());
        System.assert(Database.delete(a.Id, false, AccessLevel.SYSTEM_MODE).isSuccess());
        System.assertEquals(0, [SELECT COUNT() FROM Account]);
    }

    @IsTest
    static void userModeDml() {
        List<Account> accs = new List<Account>{ new Account(Name = 'u1'), new Account(Name = 'u2') };
        List<Database.SaveResult> res = Database.insert(accs, true, AccessLevel.USER_MODE);
        System.assertEquals(2, res.size());
        System.assertEquals(1, Limits.getDmlStatements());
        System.assertEquals(2, Limits.getDmlRows());
        List<Database.UpsertResult> up = Database.upsert(accs, true, AccessLevel.USER_MODE);
        System.assertEquals(2, up.size());
        System.assertEquals(2, [SELECT COUNT() FROM Account]);
        List<Database.DeleteResult> del = Database.delete(new List<Id>{ accs[0].Id, accs[1].Id }, true, AccessLevel.USER_MODE);
        System.assertEquals(2, del.size());
        System.assertEquals(0, [SELECT COUNT() FROM Account]);
    }

    @IsTest
    static void locatorsInTest() {
        insert new Account(Name = 'loc');
        Database.QueryLocator a = Database.getQueryLocator('SELECT Name FROM Account', AccessLevel.SYSTEM_MODE);
        System.assertEquals('SELECT Name FROM Account', a.getQuery());
        Database.QueryLocator b = Database.getQueryLocatorWithBinds('SELECT Name FROM Account WHERE Name = :n', new Map<String, Object>{ 'n' => 'loc' }, AccessLevel.SYSTEM_MODE);
        System.assertEquals('SELECT Name FROM Account WHERE Name = :n', b.getQuery());
        System.assertEquals(1, Database.query('SELECT Id FROM Account', AccessLevel.SYSTEM_MODE).size());
    }
}
