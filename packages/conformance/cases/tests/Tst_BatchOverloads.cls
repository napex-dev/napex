@IsTest
private class Tst_BatchOverloads {
    // Which of a batch's two execute overloads, (BatchableContext, List<Account>) and (BatchableContext, List<SObject>), the platform runs.
    @IsTest
    static void platformPicksOne() {
        insert new List<Account>{ new Account(Name = 'bo1'), new Account(Name = 'bo2') };
        Test.startTest();
        Database.executeBatch(new Tst_BatchBoth());
        Test.stopTest();
        List<String> ran = new List<String>();
        for (Account a : [SELECT Name FROM Account WHERE Name LIKE 'ran %' ORDER BY Name]) { ran.add(a.Name); }
        System.assertEquals('shown by the failure', String.join(ran, ','));
    }
}
