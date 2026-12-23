@IsTest
private class Tst_DmlAccess {
    @IsTest
    static void insertAndUpdateAsSystem() {
        Account a = new Account(Name = 'as system');
        insert as system a;
        System.assert(a.Id != null);
        a.Name = 'as system 2';
        update as system a;
        System.assertEquals('as system 2', [SELECT Name FROM Account WHERE Id = :a.Id].Name);
        System.assertEquals(2, Limits.getDmlStatements());
        delete as system a;
        System.assertEquals(0, [SELECT COUNT() FROM Account]);
    }

    @IsTest
    static void asUser() {
        Account b = new Account(Name = 'as user');
        insert as user b;
        b.Name = 'as user 2';
        update as user b;
        upsert as user b;
        System.assertEquals('as user 2', [SELECT Name FROM Account WHERE Id = :b.Id].Name);
        System.assertEquals(3, Limits.getDmlStatements());
        delete as user b;
        System.assertEquals(0, [SELECT COUNT() FROM Account]);
    }

    @IsTest
    static void listAsSystem() {
        insert as system new List<Account>{ new Account(Name = 'x'), new Account(Name = 'y') };
        System.assertEquals(2, Limits.getDmlRows());
    }

    @IsTest
    static void failureAsSystem() {
        insert as system new Contact();
    }

    @IsTest
    static void failureAsUser() {
        insert as user new Contact();
    }
}
