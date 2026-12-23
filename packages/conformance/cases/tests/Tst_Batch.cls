@IsTest
private class Tst_Batch {
    static Integer count(String name) {
        return [SELECT COUNT() FROM Account WHERE Name = :name];
    }

    @IsTest
    static void queryLocator() {
        insert new List<Account>{ new Account(Name = 'in1'), new Account(Name = 'in2'), new Account(Name = 'in3') };
        Test.startTest();
        Id jobId = Database.executeBatch(new Tst_BatchRename());
        System.assertEquals('707', String.valueOf(jobId).left(3));
        System.assertEquals(0, count('out1'), 'not yet');
        Test.stopTest();
        System.assertEquals(3, [SELECT COUNT() FROM Account WHERE Name LIKE 'out%']);
        System.assertEquals(1, count('finished 3 in 1 isBatch true isQueueable false job true'));
    }

    @IsTest
    static void iterableOneScope() {
        Test.startTest();
        Database.executeBatch(new Tst_BatchItems(new List<String>{ 'a', 'b', 'c' }), 5);
        Test.stopTest();
        System.assertEquals(1, count('items a,b,c'));
    }

    @IsTest
    static void iterableTwoScopes() {
        Test.startTest();
        Database.executeBatch(new Tst_BatchItems(new List<String>{ 'a', 'b', 'c' }), 2);
        Test.stopTest();
        System.assertEquals(1, count('items a,b'));
        System.assertEquals(1, count('items c'));
    }

    @IsTest
    static void emptyStart() {
        Test.startTest();
        Database.executeBatch(new Tst_BatchItems(new List<String>()));
        Test.stopTest();
        System.assertEquals(0, [SELECT COUNT() FROM Account]);
    }

    @IsTest
    static void throwsInExecute() {
        Test.startTest();
        Database.executeBatch(new Tst_BatchBoom());
        Test.stopTest();
        System.assertEquals(1, count('boom finished'), 'finish runs after a failed execute');
    }

    @IsTest
    static void badScopeSize() {
        Database.executeBatch(new Tst_BatchItems(new List<String>{ 'a' }), 0);
    }
}
